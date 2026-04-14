import Link from "next/link";

const links = [
  { href: "/", label: "Overview" },
  { href: "/clients", label: "Clients" },
  { href: "/appointments", label: "Appointments" },
  { href: "/payments", label: "Payments" },
  { href: "/campaigns", label: "Campaigns" },
  { href: "/reports", label: "Reports" },
];

export function DashboardNav() {
  return (
    <nav className="flex flex-wrap gap-2">
      {links.map((link) => (
        <Link
          key={link.href}
          className="rounded-md px-3 py-1 text-sm text-zinc-700 hover:bg-zinc-100"
          href={link.href}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
