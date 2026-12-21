import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/features/auth/auth-shell";
import { AuthForm } from "@/features/auth/auth-form";
import { updatePassword } from "@/features/auth/email-actions";
import { getRecoveryIdentity } from "@/features/auth/flow";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Ustaw hasło | Multisport", robots: { index: false, follow: false } };
export default async function PasswordPage() {
  const identity = await getRecoveryIdentity();
  return <AuthShell title="Ustaw nowe hasło" description="Po zapisaniu hasła zalogujesz się ponownie.">
    {identity ? <AuthForm mode="password" action={updatePassword} /> : <><Alert variant="warning"><AlertDescription>Link jest nieprawidłowy, wykorzystany lub wygasł. Poproś o nowy link i otwórz go w tej samej przeglądarce.</AlertDescription></Alert><Link href="/odzyskaj-haslo" className="mt-5 inline-block underline underline-offset-4">Poproś o nowy link</Link></>}
  </AuthShell>;
}
