import Link from "next/link";
import "@fontsource-variable/manrope";
import { Card, CardContent } from "@/components/ui/card";

export function AuthShell({ title, description, children }: {
  title: string; description: string; children: React.ReactNode;
}) {
  return (
    <div className="energy energy-shell px-4 py-8 sm:py-14">
      <a href="#konto" className="sr-only focus:not-sr-only">Przejdź do treści</a>
      <div className="mx-auto w-full max-w-md">
        <Link href="/" className="mb-10 inline-flex items-center gap-3 text-xl font-extrabold tracking-tight">
          <svg width="48" height="38" viewBox="0 0 48 38" fill="none" aria-hidden="true" className="h-8 w-10">
            <path d="M14 3H23L9 29H0L14 3ZM27 3H36L22 29H13L27 3ZM40 3H48L29 37H20L40 3Z" fill="var(--primary)" />
          </svg>
          <span className="flex flex-col"><span className="text-[23px] leading-none font-extrabold tracking-[-0.055em]">MULTISPORT</span><span className="mt-1 text-[9px] leading-none font-semibold tracking-[0.105em]">WEB PAGE CREATOR</span></span>
        </Link>
        <main id="konto" tabIndex={-1}>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">{title}</h1>
          <p className="mt-3 mb-7 text-base leading-relaxed text-muted-foreground">{description}</p>
          <Card><CardContent className="p-6 sm:p-8">{children}</CardContent></Card>
        </main>
        <Link href="/" className="mt-7 inline-block text-sm font-medium underline underline-offset-4">Wróć na stronę główną</Link>
      </div>
    </div>
  );
}
