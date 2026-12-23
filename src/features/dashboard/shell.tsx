import Link from "next/link";
import "@fontsource-variable/manrope";
import { logout } from "@/features/auth/login-actions";
import { Button } from "@/components/ui/button";
import { DashboardNavigation } from "./navigation";

export function DashboardShell({ email, children }: { email?: string; children: React.ReactNode }) {
  return <div className="energy energy-shell px-4 py-6 sm:px-8 sm:py-10">
    <a href="#pulpit" className="sr-only rounded-md bg-card p-3 focus:not-sr-only">Przejdź do treści</a>
    <div className="mx-auto max-w-6xl">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-5 border-b border-border pb-6">
        <Link href="/app" aria-label="Multisport — pulpit klienta" className="inline-flex items-center gap-3 rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <svg width="48" height="38" viewBox="0 0 48 38" fill="none" aria-hidden="true" className="h-8 w-10"><path d="M14 3H23L9 29H0L14 3ZM27 3H36L22 29H13L27 3ZM40 3H48L29 37H20L40 3Z" fill="var(--primary)" /></svg>
          <span className="flex flex-col"><span className="text-[23px] leading-none font-extrabold tracking-[-0.055em]">MULTISPORT</span><span className="mt-1 text-[9px] leading-none font-semibold tracking-[0.105em]">WEB PAGE CREATOR</span></span>
        </Link>
        <div className="flex min-w-0 flex-wrap items-center gap-4">
          <span className="max-w-full break-all text-sm text-muted-foreground">{email}</span>
          <form action={logout}><Button type="submit" variant="outline">Wyloguj się</Button></form>
        </div>
      </header>
      <DashboardNavigation />
      <main id="pulpit" tabIndex={-1} className="mt-8 min-w-0 outline-none">{children}</main>
    </div>
  </div>;
}
