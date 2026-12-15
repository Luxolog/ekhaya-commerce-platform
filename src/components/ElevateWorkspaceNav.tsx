import Link from "next/link";

const workspaces = [
  { name: "Business Profile", href: "/elevate/profile/" },
  { name: "Marketing Studio", href: "/elevate/content/" },
  { name: "Products & Services", href: "/elevate/products/" },
  { name: "Content Calendar", href: "/elevate/calendar/" },
  { name: "Campaigns", href: "/elevate/campaigns/" },
  { name: "Automations", href: "/elevate/automations/" },
  { name: "Customer Contacts", href: "/elevate/contacts/" },
  { name: "Prospect Pipeline", href: "/elevate/prospects/" },
  { name: "Market Intelligence", href: "/elevate/intelligence/" },
  { name: "Website Intelligence", href: "/elevate/website-intelligence/" },
  { name: "Competitor Intelligence", href: "/elevate/competitor-intelligence/" },
  { name: "Analytics", href: "/elevate/analytics/" },
  { name: "Website Tracking", href: "/elevate/tracking/" },
  { name: "Google Integrations", href: "/elevate/integrations/" },
  { name: "Plans & Pricing", href: "/elevate/pricing/" },
];

export default function ElevateWorkspaceNav() {
  return (
    <nav aria-label="Ekhaya Elevate workspaces" style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "20px 0 24px", padding: 10, background: "#EAF3F8", border: "1px solid #DCE6EF", borderRadius: 10 }}>
      {workspaces.map(item => (
        <Link key={item.name} href={item.href} style={{ display: "inline-flex", alignItems: "center", padding: "9px 12px", borderRadius: 7, background: "#fff", color: "#087FAE", textDecoration: "none", fontSize: 12, fontWeight: 800 }}>
          {item.name}
        </Link>
      ))}
    </nav>
  );
}
