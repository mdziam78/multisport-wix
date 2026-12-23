import { requireIdentity } from "@/features/auth/identity";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
export const dynamic = "force-dynamic";
export const metadata = { title: "Kontakty z witryny | Multisport", robots: { index: false, follow: false } };
export default async function ContactsPage() {
  await requireIdentity();
  return <>
    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Kontakty z witryny</h1>
    <p className="mt-3 mb-7 text-muted-foreground">Wiadomości z formularza Twojej strony.</p>
    <Card><CardHeader><CardTitle>Kontakty nie są jeszcze podłączone</CardTitle><CardDescription>Formularz witryny i odczyt wiadomości nie są jeszcze dostępne. Nie można teraz sprawdzić, czy masz wiadomości.</CardDescription></CardHeader></Card>
  </>;
}
