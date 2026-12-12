"use client";

import { Analytics } from "@vercel/analytics/next";

export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const path = new URL(event.url, "https://ekhayatech.co.za").pathname;
        if (path === "/owner" || path.startsWith("/owner/") || path.startsWith("/api/")) {
          return null;
        }
        return event;
      }}
    />
  );
}
