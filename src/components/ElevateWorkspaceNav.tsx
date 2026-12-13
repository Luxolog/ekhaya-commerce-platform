import Link from "next/link";

const workspaces = [
  { name: "Business Profile", href: "/elevate/profile/" },
  { name: "Marketing Studio", href: "/elevate/content/" },
  { name: "Marketing Planner", href: "/elevate/calendar/" },
  { name: "Customers & Leads", href: "/elevate/prospects/" },
  { name: "Business Intelligence", href: "/elevate/intelligence/" },
  { name: "Analytics", href: "/elevate/analytics/" },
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
