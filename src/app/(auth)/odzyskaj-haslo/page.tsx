import type { Metadata } from "next";
import { AuthShell } from "@/features/auth/auth-shell";
import { AuthForm } from "@/features/auth/auth-form";
import { recover } from "@/features/auth/email-actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Odzyskaj hasło | Multisport", robots: { index: false, follow: false } };
export default function RecoverPage() {
  return <AuthShell title="Odzyskaj dostęp" description="Podaj adres swojego konta. Wyślemy Ci link do ustawienia nowego hasła."><AuthForm mode="recover" action={recover} /></AuthShell>;
}
