"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

type EventInput = { event_type: "page_view" | "service_click"; service_key?: string };
const CONSENT_KEY = "ekhaya_analytics_consent";
const VISITOR_KEY = "ekhaya_analytics_visitor";
const SESSION_KEY = "ekhaya_analytics_session";
function uuid(): string | null {
  if (typeof crypto === "undefined" || typeof crypto.getRandomValues !== "function") return null;
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = [...bytes].map(value => value.toString(16).padStart(2, "0")).join("");
  return hex.slice(0, 8) + "-" + hex.slice(8, 12) + "-" + hex.slice(12, 16) + "-" + hex.slice(16, 20) + "-" + hex.slice(20);
}

function serviceFromLink(anchor: HTMLAnchorElement): string {
  const href = (anchor.getAttribute("href") || "").toLowerCase();
  const text = (anchor.textContent || "").toLowerCase();
  if (href.includes("ekhaya-hub") || href.includes("hub.") || text.includes("ekhaya hub")) return "ekhaya_hub";
  if (href.includes("pos") || text.includes("pos")) return "ekhaya_pos";
  if (href.includes("price-checker") || text.includes("price checker")) return "price_checker";
  if (href.includes("elevate") || text.includes("elevate") || href.includes("services") || href.includes("contact") || text.includes("digital solution")) return "digital_solutions";
  return "other";
}

export default function AnalyticsTracker() {
  const pathname = usePathname();
  const [consent, setConsent] = useState<"pending" | "accepted" | "rejected">("pending");

  useEffect(() => {
    const saved = localStorage.getItem(CONSENT_KEY);
    if (saved === "accepted" || saved === "rejected") setConsent(saved);
  }, []);

  useEffect(() => {
    if (consent !== "accepted") return;
    let visitor = localStorage.getItem(VISITOR_KEY);
    if (!visitor) {
      const createdVisitor = uuid();
      if (!createdVisitor) return;
      visitor = createdVisitor;
      localStorage.setItem(VISITOR_KEY, visitor);
    }
    let session = sessionStorage.getItem(SESSION_KEY);
    if (!session) {
      const createdSession = uuid();
      if (!createdSession) return;
      session = createdSession;
      sessionStorage.setItem(SESSION_KEY, session);
    }
    const params = new URLSearchParams(window.location.search);
    const attributionKey = "ekhaya_analytics_attribution";
    const savedAttribution = localStorage.getItem(attributionKey);
    let attribution: { source: string | null; medium: string | null; campaign: string | null; referrer_host: string | null };
    if (savedAttribution) {
      try { attribution = JSON.parse(savedAttribution); }
      catch { attribution = { source: null, medium: null, campaign: null, referrer_host: null }; }
    } else {
      const referrerHost = (() => { try { const host = document.referrer ? new URL(document.referrer).hostname : null; return host && host !== window.location.hostname ? host : null; } catch { return null; } })();
      attribution = { source: params.get("utm_source")?.slice(0, 100) || null, medium: params.get("utm_medium")?.slice(0, 100) || null, campaign: params.get("utm_campaign")?.slice(0, 120) || null, referrer_host: referrerHost };
      localStorage.setItem(attributionKey, JSON.stringify(attribution));
    }
    const send = async (event: EventInput) => {
      try {
        const eventId = uuid();
        if (!eventId) return;
        await fetch("/api/analytics/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          keepalive: true,
          body: JSON.stringify({
            ...event,
            event_id: eventId,
            visitor_id: visitor,
            session_id: session,
            page_path: window.location.pathname,
            ...attribution,
          }),
        });
      } catch { /* Analytics must never interrupt the visitor journey. */ }
    };
    void send({ event_type: "page_view" });
    const click = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest("a");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const href = anchor.getAttribute("href") || "";
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;
      const service = serviceFromLink(anchor);
      if (service !== "other" || /service|contact/i.test(anchor.textContent || "")) {
        void send({ event_type: "service_click", service_key: service });
      }
    };
    document.addEventListener("click", click, true);
    return () => { document.removeEventListener("click", click, true); };
  }, [consent, pathname]);

  if (consent !== "pending") return <button onClick={() => setConsent("pending")} aria-label="Manage analytics preferences" style={{ position: "fixed", zIndex: 9999, right: 14, bottom: 14, border: "1px solid #8AA1B5", background: "#071B31", color: "#fff", borderRadius: 20, padding: "8px 12px", fontSize: 11, cursor: "pointer" }}>Privacy settings</button>;
  return <aside role="dialog" aria-label="Analytics preferences" style={{ position: "fixed", zIndex: 10000, left: 16, right: 16, bottom: 16, maxWidth: 760, margin: "0 auto", padding: 18, borderRadius: 12, background: "#071B31", color: "#fff", boxShadow: "0 12px 40px rgba(0,0,0,.24)", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
    <div style={{ flex: "1 1 300px" }}><strong style={{ display: "block", fontSize: 14 }}>Your privacy matters</strong><span style={{ display: "block", color: "#D3E1EC", fontSize: 12, lineHeight: 1.6, marginTop: 5 }}>Allow anonymous website analytics to help us understand page visits and interest in our services. We do not put your name or email into visitor analytics. You can continue browsing if you decline.</span><a href="/privacy/" style={{ color: "#65C9F0", fontSize: 12 }}>Read our privacy notice</a></div>
    <div style={{ display: "flex", gap: 8 }}><button onClick={() => { localStorage.setItem(CONSENT_KEY, "rejected"); setConsent("rejected"); }} style={{ border: "1px solid #8AA1B5", background: "transparent", color: "#fff", borderRadius: 7, padding: "10px 13px", cursor: "pointer" }}>Decline</button><button onClick={() => { localStorage.setItem(CONSENT_KEY, "accepted"); setConsent("accepted"); }} style={{ border: 0, background: "#079BD3", color: "#fff", borderRadius: 7, padding: "10px 13px", fontWeight: 800, cursor: "pointer" }}>Accept analytics</button></div>
  </aside>;
}
