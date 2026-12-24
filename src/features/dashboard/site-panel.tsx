import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { validatePage } from "@/page-engine/document";
import { siteSummary, dashboardDate } from "./model";
import type { getDashboardSite } from "./server";
import { AppearanceForm } from "./appearance-form";
import { isPowerPalette, powerPalettes, isBalancePalette, balancePalettes, isElitePalette, elitePalettes } from "@/page-engine/appearance.mjs";

export function SitePanel({ data }: { data: Awaited<ReturnType<typeof getDashboardSite>> }) {
  if (data.state === "error") return <Card><CardHeader><CardTitle>Nie udało się odczytać strony</CardTitle><CardDescription>Spróbuj ponownie. Nie zmieniono zapisanych danych.</CardDescription></CardHeader><CardContent><Button asChild variant="outline"><a href="/app">Spróbuj ponownie</a></Button></CardContent></Card>;
  if (data.state === "empty") return <Card><CardHeader><CardTitle>Nie masz jeszcze strony</CardTitle><CardDescription>Twoja strona pojawi się tutaj po jej utworzeniu.</CardDescription></CardHeader><CardContent className="space-y-3"><Button disabled aria-describedby="create-unavailable">Dodaj stronę</Button><p id="create-unavailable" className="text-sm text-muted-foreground">Tworzenie strony nie jest jeszcze dostępne.</p></CardContent></Card>;
  const { owned, publication } = data;
  const summary = siteSummary(owned, publication);
  const page = validatePage(owned.draft.payload);
  const rawAppearance = owned.draft.payload.appearance;
  const current = rawAppearance && !Array.isArray(rawAppearance) && typeof rawAppearance === "object" && typeof rawAppearance.variant === "string" && typeof rawAppearance.color === "string"
    ? { variant: rawAppearance.variant, color: rawAppearance.color } : null;
  const currentPower = current?.variant === "power" && isPowerPalette(current.color) ? powerPalettes[current.color] : null;
  const currentBalance = current?.variant === "balance" && isBalancePalette(current.color) ? balancePalettes[current.color] : null;
  const currentElite = current?.variant === "elite" && isElitePalette(current.color) ? elitePalettes[current.color] : null;
  return <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <Card className="min-w-0">
      <CardHeader><CardTitle className="break-words text-2xl">{summary.name}</CardTitle><CardDescription>{summary.status}</CardDescription></CardHeader>
      <CardContent className="space-y-6">
        <dl className="grid gap-5 text-sm sm:grid-cols-2">
          <div><dt className="text-muted-foreground">Data utworzenia</dt><dd className="mt-1 font-semibold"><time dateTime={owned.site.created_at}>{dashboardDate(owned.site.created_at)}</time></dd></div>
          <div><dt className="text-muted-foreground">Data publikacji</dt><dd className="mt-1 font-semibold">{publication ? <time dateTime={publication.published_at}>{dashboardDate(publication.published_at)}</time> : "Nie opublikowano"}</dd></div>
        </dl>
        <section aria-labelledby="appearance-heading" className="rounded-lg border border-border p-4">
          <h2 id="appearance-heading" className="font-semibold">Wygląd strony</h2>
          <p className="mt-2 text-sm">Zapisany wygląd: {currentPower ? `POWER · ${currentPower.name}` : currentBalance ? `BALANCE · ${currentBalance.name}` : currentElite ? `ELITE · ${currentElite.name}` : current?.variant === "reference" ? "Referencyjny · ENERGY" : "Nieuzupełniony"}</p>
          {validatePage(owned.draft.payload, "draft").ok ? <AppearanceForm revision={owned.draft.revision} current={current} /> : <p className="mt-3 text-sm text-muted-foreground">Ta wersja dokumentu wymaga uzupełnienia przed zapisem wyglądu. Dane pozostają bez zmian.</p>}
        </section>
        <div className="flex flex-wrap gap-3"><Button disabled aria-describedby="edit-unavailable">Edytuj stronę</Button>{page.ok && <Button asChild variant="outline"><Link href="/app/podglad?source=draft">Otwórz podgląd</Link></Button>}</div>
        <p id="edit-unavailable" className="text-sm text-muted-foreground">Edytor strony nie jest jeszcze dostępny.</p>
      </CardContent>
    </Card>
    <div className="min-w-0 space-y-6">
      <Card><CardHeader><CardTitle>Podgląd wersji roboczej</CardTitle><CardDescription>{page.ok ? "Zapisana wersja robocza Twojej strony." : "Uzupełnij dokument, aby zobaczyć podgląd."}</CardDescription></CardHeader><CardContent>
        {page.ok ? <iframe key={owned.draft.revision} title="Podgląd własnej strony" src="/app/miniatura" sandbox="" loading="lazy" tabIndex={-1} className="pointer-events-none h-80 w-full rounded-md border border-border bg-white" /> : <p className="text-sm text-muted-foreground">Nie wyświetlamy przykładowej strony w miejsce Twoich danych.</p>}
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Kod QR</CardTitle><CardDescription>{publication ? "Publiczny adres strony nie jest jeszcze dostępny." : "Kod QR będzie dostępny po publikacji strony pod publicznym adresem."}</CardDescription></CardHeader></Card>
      <Card><CardHeader><CardTitle>Statystyki odwiedzin</CardTitle><CardDescription>Statystyki nie są jeszcze podłączone. Pakiet klienta i pomiar odwiedzin nie są dostępne.</CardDescription></CardHeader></Card>
    </div>
  </div>;
}
