import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Link niedostępny | Multisport", robots: { index: false, follow: false } };
export default async function AuthErrorPage({ searchParams }: { searchParams: Promise<{ powod?: string }> }) {
  const { powod } = await searchParams;
  return <AuthShell title="Nie udało się dokończyć" description="Możesz bezpiecznie spróbować ponownie.">
    <Alert variant="warning"><AlertDescription>{powod === "sesja" ? "Hasło zostało zapisane, ale nie udało się zakończyć sesji. Przejdź do konta i wyloguj się." : "Link jest błędny, wykorzystany lub wygasł. Otwórz najnowszy link w przeglądarce, w której rozpoczęto operację."}</AlertDescription></Alert>
    <nav aria-label="Ponowna próba" className="mt-5 flex flex-col gap-3 text-sm"><Link href="/odzyskaj-haslo" className="underline underline-offset-4">Poproś o nowy link do resetu</Link><Link href="/rejestracja" className="underline underline-offset-4">Wróć do rejestracji</Link><Link href="/logowanie" className="underline underline-offset-4">Przejdź do logowania</Link></nav>
  </AuthShell>;
}
