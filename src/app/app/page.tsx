import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { requireIdentity } from "@/features/auth/identity";
import { logout } from "@/features/auth/login-actions";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Moje konto | Multisport", robots: { index: false, follow: false } };

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ blad?: string }> }) {
  const { user } = await requireIdentity();
  const { blad } = await searchParams;
  return <AuthShell title="Moje konto" description="Jesteś zalogowany w Multisport.">
    <p className="text-sm text-muted-foreground">Potwierdzony adres e-mail</p>
    <p className="mt-2 mb-6 break-all font-semibold">{user.email}</p>
    {blad === "wylogowanie" && <Alert variant="destructive" className="mb-5"><AlertDescription>Wylogowanie nie powiodło się. Spróbuj ponownie.</AlertDescription></Alert>}
    <form action={logout}><Button type="submit" variant="secondary" className="w-full">Wyloguj się</Button></form>
  </AuthShell>;
}
