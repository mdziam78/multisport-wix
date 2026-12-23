import type { Metadata } from "next";
import { requireIdentity } from "@/features/auth/identity";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { getDashboardSite } from "@/features/dashboard/server";
import { SitePanel } from "@/features/dashboard/site-panel";
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Moja strona | Multisport", robots: { index: false, follow: false } };
export default async function MySitePage({ searchParams }: { searchParams: Promise<{ blad?: string }> }) {
  await requireIdentity();
  const { blad } = await searchParams;
  const data = await getDashboardSite();
  return <>
    <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Moja strona</h1>
    <p className="mt-3 mb-7 text-muted-foreground">Twoja strona i jej aktualny stan.</p>
    {blad === "wylogowanie" && <Alert variant="destructive" className="mb-5"><AlertDescription>Wylogowanie nie powiodło się. Spróbuj ponownie.</AlertDescription></Alert>}
    <SitePanel data={data} />
  </>;
}
