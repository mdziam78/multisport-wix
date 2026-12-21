import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/auth-shell";
import { AuthForm } from "@/features/auth/auth-form";
import { register } from "@/features/auth/email-actions";
import { getIdentity } from "@/features/auth/identity";
import { getRecoveryIdentity } from "@/features/auth/flow";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Rejestracja | Multisport", robots: { index: false, follow: false } };
export default async function RegistrationPage() {
  if (await getRecoveryIdentity()) redirect("/ustaw-haslo");
  if (await getIdentity()) redirect("/app");
  return <AuthShell title="Załóż swoje konto" description="Zacznij od adresu e-mail i bezpiecznego hasła. Konto wymaga potwierdzenia e-maila."><AuthForm mode="register" action={register} /></AuthShell>;
}
