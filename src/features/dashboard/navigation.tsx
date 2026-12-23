"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Mail } from "lucide-react";

export function DashboardNavigation() {
  const path = usePathname();
  return <nav aria-label="Pulpit klienta" className="flex flex-wrap gap-2">
    {[
      { href: "/app", name: "Moja strona", icon: Globe },
      { href: "/app/kontakty", name: "Kontakty z witryny", icon: Mail },
    ].map(({ href, name, icon: Icon }) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
      className={`inline-flex min-h-11 items-center gap-2 rounded-md px-4 py-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${path === href ? "bg-primary text-primary-foreground" : "bg-card hover:bg-secondary"}`}>
      <Icon aria-hidden="true" size={18} />{name}
    </Link>)}
  </nav>;
}
