import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/auth-shell";
import { AuthForm } from "@/features/auth/auth-form";
import { login } from "@/features/auth/login-actions";
import { getIdentity } from "@/features/auth/identity";
import { getRecoveryIdentity } from "@/features/auth/flow";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Logowanie | Multisport", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (await getRecoveryIdentity()) redirect("/ustaw-haslo");
  if (await getIdentity()) redirect("/app");
  const { status } = await searchParams;
  return <AuthShell title="Dobrze Cię widzieć" description="Zaloguj się do swojego konta Multisport.">
    {status === "haslo-zmienione" && <Alert variant="success" className="mb-5"><AlertDescription>Hasło zostało zmienione. Zaloguj się nowym hasłem.</AlertDescription></Alert>}
    <AuthForm mode="login" action={login} />
  </AuthShell>;
}
