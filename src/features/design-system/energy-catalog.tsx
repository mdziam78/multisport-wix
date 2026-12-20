"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CircleAlert,
  Dumbbell,
  Eye,
  Info,
  Layers,
  MapPin,
  MoveRight,
  ShieldCheck,
  Trash2,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";

function Section({
  id,
  number,
  title,
  description,
  children,
}: {
  id: string;
  number: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="py-12 md:py-16">
      <div className="mb-8 grid gap-3 md:grid-cols-[1fr_1fr] md:items-end">
        <div className="flex flex-col gap-3">
          <p className="section-number">{number}</p>
          <h2 id={`${id}-title`} className="section-title">
            {title}
          </h2>
        </div>
        <p className="max-w-lg text-sm leading-6 text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

const colors = [
  {
    name: "Primary",
    token: "--primary",
    hex: "#C5F82A",
    use: "Jedna najważniejsza akcja",
  },
  {
    name: "Primary hover",
    token: "--primary-hover",
    hex: "#B2E51D",
    use: "Odpowiedź na interakcję",
  },
  {
    name: "Foreground",
    token: "--foreground",
    hex: "#171717",
    use: "Treść i mocna hierarchia",
  },
  {
    name: "Muted",
    token: "--muted",
    hex: "#737373",
    use: "Bazowy neutralny odcień",
  },
  {
    name: "Background",
    token: "--background",
    hex: "#F8F9F5",
    use: "Spokojna baza interfejsu",
  },
  { name: "Surface", token: "--card", hex: "#FFFFFF", use: "Warstwa treści" },
  {
    name: "Border",
    token: "--border",
    hex: "#E5E7EB",
    use: "Subtelne podziały",
  },
  {
    name: "Success",
    token: "--success",
    hex: "#16A34A",
    use: "Potwierdzenie z ikoną i tekstem",
  },
  {
    name: "Warning",
    token: "--warning",
    hex: "#D97706",
    use: "Uwaga wymagająca namysłu",
  },
  {
    name: "Error",
    token: "--error",
    hex: "#DC2626",
    use: "Błąd z jasną wskazówką",
  },
];

function SampleDialog({
  trigger = "Otwórz przykładowy dialog",
}: {
  trigger?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Eye data-icon="inline-start" />
          {trigger}
          <ArrowUpRight data-icon="inline-end" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mały krok. Dobry początek.</DialogTitle>
          <DialogDescription>
            Przykład dialogu ENERGY. Treść demonstracyjna, bez zapisu i
            wysyłania danych.
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-lg bg-secondary p-5">
          <Dumbbell aria-hidden="true" className="mb-4 size-8" />
          <p className="text-lg font-semibold">Trening dopasowany do Ciebie.</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Jasna informacja, jedna decyzja i pełna kontrola. Dialog zamkniesz
            przyciskiem lub klawiszem Esc.
          </p>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Wróć do katalogu</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>
              Rozumiem
              <Check data-icon="inline-end" />
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DemoForm() {
  const [name, setName] = useState("Aleksandra Nowak");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);
  const [complete, setComplete] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setComplete(false);
    if (name.trim().length < 2) {
      setError(true);
      inputRef.current?.focus();
      return;
    }
    setError(false);
    setLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    setLoading(false);
    setComplete(true);
  }
  return (
    <form
      onSubmit={submit}
      noValidate
      className="flex flex-col gap-6"
      aria-label="Przykładowy formularz trenera"
    >
      <FieldGroup>
        <Field data-invalid={error || undefined}>
          <FieldLabel htmlFor="coach-name">
            Nazwa działalności <span aria-hidden="true">*</span>
          </FieldLabel>
          <Input
            ref={inputRef}
            id="coach-name"
            name="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            aria-invalid={error}
            aria-describedby={error ? "coach-name-error" : "coach-name-help"}
          />
          {error ? (
            <FieldError id="coach-name-error">
              Wpisz co najmniej 2 znaki.
            </FieldError>
          ) : (
            <FieldDescription id="coach-name-help">
              Tak przedstawisz swoją działalność. To dane fikcyjne.
            </FieldDescription>
          )}
        </Field>
        <Field>
          <FieldLabel htmlFor="coach-type">Specjalizacja</FieldLabel>
          <NativeSelect id="coach-type" defaultValue="personal">
            <NativeSelectOption value="personal">
              Trening personalny
            </NativeSelectOption>
            <NativeSelectOption value="strength">
              Trening siłowy
            </NativeSelectOption>
            <NativeSelectOption value="mobility">Mobilność</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="coach-description">
            Kilka słów o Tobie
          </FieldLabel>
          <Textarea
            id="coach-description"
            defaultValue="Pomagam budować siłę i odnaleźć radość z ruchu. Spokojnie, w Twoim tempie."
            aria-describedby="coach-description-help"
          />
          <FieldDescription id="coach-description-help">
            Krótko, konkretnie i własnymi słowami.
          </FieldDescription>
        </Field>
        <Field orientation="horizontal">
          <Checkbox id="coach-demo" defaultChecked />
          <FieldLabel htmlFor="coach-demo" className="min-h-11">
            Rozumiem, że to przykład bez zapisu danych.
          </FieldLabel>
        </Field>
      </FieldGroup>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" disabled={loading} aria-busy={loading}>
          {loading ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <Check data-icon="inline-start" />
          )}
          {loading ? "Sprawdzanie…" : "Sprawdź dane"}
        </Button>
        <span className="text-xs text-muted-foreground">
          Nic nie trafia do bazy.
        </span>
      </div>
      {complete && (
        <Alert variant="success">
          <CheckCircle2 />
          <AlertTitle>Wszystko czytelne.</AlertTitle>
          <AlertDescription>
            Przykład sprawdzony. Żadne dane nie zostały zapisane.
          </AlertDescription>
        </Alert>
      )}
    </form>
  );
}

export function EnergyCatalog() {
  const [motionBusy, setMotionBusy] = useState(false);
  async function previewLoading() {
    setMotionBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setMotionBusy(false);
  }
  return (
    <>
      <a
        href="#catalog-content"
        className="sr-only fixed left-4 top-4 z-40 rounded-md bg-primary px-4 py-3 focus:not-sr-only"
      >
        Przejdź do treści
      </a>
      <header className="sticky top-0 z-30 border-b bg-card/95 backdrop-blur-md">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center justify-between gap-3 px-5 py-3 md:px-10">
          <Link
            href="/"
            className="text-xl font-extrabold tracking-tight"
            aria-label="Multisport — ekran startowy"
          >
            Multisport
          </Link>
          <NavigationMenu aria-label="Nawigacja katalogu">
            <NavigationMenuList className="flex-wrap">
              <NavigationMenuItem>
                <NavigationMenuLink href="#fundamenty">
                  Fundamenty
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink href="#przyciski">
                  Komponenty
                </NavigationMenuLink>
              </NavigationMenuItem>
              <NavigationMenuItem>
                <NavigationMenuLink href="#w-praktyce">
                  W praktyce
                </NavigationMenuLink>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
          <Badge variant="outline" className="hidden sm:inline-flex">
            MULTISPORT UI <span aria-hidden="true">/</span> 01
          </Badge>
        </div>
      </header>

      <main id="catalog-content" className="mx-auto max-w-7xl px-5 md:px-10">
        <section
          className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr] md:items-end md:py-20"
          aria-labelledby="energy-title"
        >
          <div>
            <Badge>
              <Zap data-icon="inline-start" />
              ENERGY · Design System
            </Badge>
            <h1
              id="energy-title"
              className="mt-7 text-[clamp(3.2rem,7vw,6.5rem)] leading-[.99] font-semibold tracking-[-.065em]"
            >
              Mniej tarcia.
              <br />
              Więcej{" "}
              <span className="relative inline-block">
                energii
                <span
                  aria-hidden="true"
                  className="absolute -bottom-2 left-0 -z-0 h-1.5 w-full bg-primary"
                />
                .
              </span>
            </h1>
            <p className="mt-8 max-w-md text-base leading-7 text-muted-foreground">
              Jeden język interfejsu. Wyrazista typografia, spokojna przestrzeń
              i energia dokładnie tam, gdzie jej potrzebujesz.
            </p>
            <Button asChild size="lg" className="mt-7">
              <a href="#fundamenty">
                Poznaj system
                <ArrowDown data-icon="inline-end" />
              </a>
            </Button>
          </div>
          <div className="flex flex-col gap-6 rounded-xl border bg-card p-7 md:p-8">
            <div className="flex items-center justify-between">
              <span className="spec-label">Zasady ENERGY</span>
              <Layers className="size-5" aria-hidden="true" />
            </div>
            <p className="text-3xl leading-tight font-semibold tracking-[-.045em]">
              Sportowy charakter.
              <br />
              Spokojna pewność.
            </p>
            <Separator />
            <ul className="flex flex-col gap-4 text-sm">
              <li className="flex items-center gap-3">
                <Check className="size-4" aria-hidden="true" />
                Jasna hierarchia zamiast nadmiaru
              </li>
              <li className="flex items-center gap-3">
                <Check className="size-4" aria-hidden="true" />
                Jeden akcent, konkretna decyzja
              </li>
              <li className="flex items-center gap-3">
                <Check className="size-4" aria-hidden="true" />
                Dostępność od pierwszego kliknięcia
              </li>
            </ul>
            <p className="text-xs leading-5 text-muted-foreground">
              Katalog do odbioru wizualnego. To system interfejsu Multisport,
              nie szablon strony klienta.
            </p>
          </div>
        </section>

        <Separator />
        <Section
          id="fundamenty"
          number="DS-01 / Kolor"
          title="Energia ma swój akcent."
          description="Limonka prowadzi do działania. Ciepłe tło i białe powierzchnie zostawiają przestrzeń treści. Kolory są wspólnymi tokenami, nie przypadkowymi wyjątkami."
        >
          <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
            {colors.map((color) => (
              <div key={color.token} className="min-w-0">
                <div
                  className="swatch"
                  style={{ background: `var(${color.token})` }}
                />
                <p className="mt-3 text-sm font-bold">{color.name}</p>
                <p className="mt-1 font-mono text-xs text-muted-foreground">
                  {color.hex}
                </p>
                <p className="mt-2 text-xs leading-5 text-muted-foreground">
                  {color.use}
                </p>
              </div>
            ))}
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="specimen">
              <p className="spec-label">Akcent + treść</p>
              <p className="mt-3 rounded-md bg-primary px-4 py-3 text-sm font-semibold">
                Aa — czytelny pierwszy krok
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                #171717 na primary · kontrast 14,37:1
              </p>
            </div>
            <div className="specimen">
              <p className="spec-label">Powierzchnia + treść</p>
              <p className="mt-3 text-2xl font-semibold">
                Przestrzeń dla Ciebie.
              </p>
              <p className="mt-3 text-xs text-muted-foreground">
                #171717 na bieli · kontrast 17,93:1
              </p>
            </div>
            <div className="specimen">
              <p className="spec-label">Świadomy kontrast</p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">
                Bazowy muted #737373 ma 4,48:1 na tle. Tekst pomocniczy używa
                ciemniejszego, pochodnego tokenu spełniającego AA.
              </p>
            </div>
          </div>
        </Section>
        <Separator />
        <Section
          id="typografia"
          number="DS-02 / Typografia"
          title="Mocny głos. Lekkie czytanie."
          description="Manrope: nowoczesna bezszeryfowa rodzina z polskimi znakami. Jeden lokalnie hostowany font zmienny buduje całą hierarchię — bez zewnętrznych żądań w runtime."
        >
          <div className="grid gap-6 md:grid-cols-[1.2fr_1fr]">
            <div className="specimen flex flex-col justify-between gap-8">
              <p className="spec-label">Manrope Variable / 400–800</p>
              <p className="text-7xl font-semibold tracking-[-.06em] md:text-8xl">
                Aa Ąę
              </p>
              <p className="text-sm leading-6 text-muted-foreground">
                Zażółć gęślą jaźń. Ruch daje więcej niż siłę.
              </p>
            </div>
            <div className="flex flex-col justify-between gap-6 py-2">
              <div>
                <p className="spec-label">Nagłówek / 36 px</p>
                <p className="mt-2 text-4xl font-semibold tracking-[-.045em]">
                  Twój następny krok.
                </p>
              </div>
              <div>
                <p className="spec-label">Tytuł / 24 px</p>
                <p className="mt-2 text-2xl font-semibold tracking-tight">
                  Zacznij od dobrego planu.
                </p>
              </div>
              <div>
                <p className="spec-label">Treść / 16 px · interlinia 28 px</p>
                <p className="mt-2 text-base leading-7">
                  Prosty język. Krótkie zdania. Treść, którą można przeczytać
                  bez wysiłku.
                </p>
              </div>
              <div>
                <p className="spec-label">Pomoc / 14 px</p>
                <p className="mt-2 text-sm text-muted-foreground">
                  Zawsze wiadomo, co wydarzy się dalej.
                </p>
              </div>
            </div>
          </div>
        </Section>
        <Separator />
        <Section
          id="przyciski"
          number="DS-03 / Przyciski"
          title="Każda akcja ma swoją wagę."
          description="Jedna akcja primary w grupie. Secondary i ghost wspierają, destructive ostrzega. Obsługa klawiaturą i widoczny focus są częścią komponentu."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="specimen">
              <p className="spec-label mb-5">Hierarchia działań</p>
              <div className="flex flex-wrap gap-3">
                <Button>
                  Rozpocznij
                  <ArrowRight data-icon="inline-end" />
                </Button>
                <Button variant="secondary">Zobacz szczegóły</Button>
                <Button variant="ghost">Wróć</Button>
                <Button variant="destructive">
                  <Trash2 data-icon="inline-start" />
                  Usuń
                </Button>
              </div>
            </div>
            <div className="specimen">
              <p className="spec-label mb-5">Stany · bez niedopowiedzeń</p>
              <div className="flex flex-wrap gap-3">
                <Button disabled>Niedostępny</Button>
                <Button disabled aria-busy="true">
                  <Spinner data-icon="inline-start" />
                  Przetwarzanie…
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Podgląd komponentu"
                  onClick={() =>
                    document.getElementById("dialogi")?.scrollIntoView()
                  }
                >
                  <Eye />
                </Button>
              </div>
            </div>
          </div>
          <div className="mt-4 specimen">
            <p className="spec-label mb-6">
              Primary — widoczne stany interakcji
            </p>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4">
              {[
                ["default", "Domyślny"],
                ["hover", "Hover"],
                ["focus", "Focus"],
                ["active", "Naciśnięcie"],
              ].map(([state, label]) => (
                <div key={state} className="flex flex-col items-start gap-3">
                  <Button data-preview={state}>
                    Dalej
                    <ArrowRight data-icon="inline-end" />
                  </Button>
                  <span className="text-xs text-muted-foreground">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-4 specimen">
            <p className="spec-label mb-5">Skala · 40 / 44 / 48 px</p>
            <div className="flex flex-wrap items-center gap-4">
              <Button size="sm">Kompaktowy</Button>
              <Button>Standardowy</Button>
              <Button size="lg">
                Wyraźne wezwanie
                <ArrowUpRight data-icon="inline-end" />
              </Button>
            </div>
          </div>
        </Section>
        <Separator />
        <Section
          id="pola"
          number="DS-04 / Formularze"
          title="Mniej zgadywania. Więcej jasności."
          description="Etykieta zawsze nad polem, wskazówka obok decyzji, błąd z konkretną podpowiedzią. Obrys pól i focus mają własne role kontrastu."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="specimen">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="example-default">
                    Nazwa działalności
                  </FieldLabel>
                  <Input
                    id="example-default"
                    placeholder="Np. Studio dobrego ruchu"
                    aria-describedby="example-default-help"
                  />
                  <FieldDescription id="example-default-help">
                    Krótka nazwa, po której poznają Cię klienci.
                  </FieldDescription>
                </Field>
                <Field data-invalid="true">
                  <FieldLabel htmlFor="example-error">Nazwa strony</FieldLabel>
                  <Input
                    id="example-error"
                    defaultValue=""
                    aria-invalid="true"
                    aria-describedby="example-error-help"
                  />
                  <FieldError id="example-error-help">
                    <span className="flex items-center gap-2">
                      <CircleAlert className="size-4" aria-hidden="true" />
                      Uzupełnij nazwę. Wystarczą co najmniej 2 znaki.
                    </span>
                  </FieldError>
                </Field>
                <Field data-disabled="true">
                  <FieldLabel htmlFor="example-disabled">
                    Pole niedostępne
                  </FieldLabel>
                  <Input
                    id="example-disabled"
                    defaultValue="Funkcja niedostępna w tym przykładzie"
                    disabled
                  />
                </Field>
              </FieldGroup>
            </div>
            <div className="specimen">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="example-textarea">
                    Krótki opis
                  </FieldLabel>
                  <Textarea
                    id="example-textarea"
                    placeholder="Jak pomagasz swoim klientom?"
                  />
                </Field>
                <Field>
                  <FieldLabel htmlFor="example-select">
                    Rodzaj aktywności
                  </FieldLabel>
                  <NativeSelect id="example-select" defaultValue="">
                    <NativeSelectOption value="" disabled>
                      Wybierz aktywność
                    </NativeSelectOption>
                    <NativeSelectOption>Trening personalny</NativeSelectOption>
                    <NativeSelectOption>Pilates</NativeSelectOption>
                    <NativeSelectOption>Joga</NativeSelectOption>
                  </NativeSelect>
                </Field>
                <FieldSet>
                  <FieldLegend variant="label">Przykład wyboru</FieldLegend>
                  <Field orientation="horizontal">
                    <Checkbox id="example-checkbox" />
                    <FieldLabel className="min-h-11" htmlFor="example-checkbox">
                      Chcę zobaczyć, jak działa zaznaczenie
                    </FieldLabel>
                  </Field>
                </FieldSet>
              </FieldGroup>
            </div>
          </div>
        </Section>
        <Separator />
        <Section
          id="karty"
          number="DS-05 / Karty"
          title="Treść ma pierwszeństwo."
          description="Subtelne obramowanie, 16 px zaokrąglenia i przestrzeń oparta na 4/8 px. Karta grupuje powiązaną treść; nie jest dekoracją dla każdej kontrolki."
        >
          <div className="grid gap-5 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Dumbbell className="mb-3 size-7" aria-hidden="true" />
                <CardTitle>Trening personalny</CardTitle>
                <CardDescription>Przykładowa usługa trenera.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6">
                  Indywidualne podejście i ruch dopasowany do codzienności.
                </p>
              </CardContent>
              <CardFooter>
                <Badge variant="secondary">Przykładowe dane</Badge>
              </CardFooter>
            </Card>
            <Card variant="accent">
              <CardHeader>
                <Badge className="mb-3 self-start">ENERGY</Badge>
                <CardTitle>Jeden wyraźny kierunek.</CardTitle>
                <CardDescription>Akcent wspiera decyzję.</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6">
                  Wyróżniona powierzchnia dla najważniejszego komunikatu.
                </p>
              </CardContent>
              <CardFooter>
                <Button variant="outline" asChild>
                  <a href="#w-praktyce">
                    Zobacz w kontekście
                    <MoveRight data-icon="inline-end" />
                  </a>
                </Button>
              </CardFooter>
            </Card>
            <Card>
              <CardHeader>
                <Layers className="mb-3 size-7" aria-hidden="true" />
                <CardTitle>Gotowe do kompozycji</CardTitle>
                <CardDescription>
                  Ta sama logika w każdym widoku.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6">
                  Nagłówek, treść i stopka. Wspólne części, różne potrzeby.
                </p>
              </CardContent>
              <CardFooter>
                <Badge variant="outline">Wspólne komponenty</Badge>
              </CardFooter>
            </Card>
          </div>
        </Section>
        <Separator />
        <Section
          id="statusy"
          number="DS-06 / Informacja zwrotna"
          title="Wiesz, na czym stoisz."
          description="Stan zawsze ma nazwę i ikonę. Ciemniejsze odcienie tekstu zapewniają kontrast, a kolor jest dodatkowym sygnałem — nigdy jedynym."
        >
          <div className="mb-5 flex flex-wrap gap-3">
            <Badge variant="success">
              <CheckCircle2 />
              Gotowe
            </Badge>
            <Badge variant="warning">
              <CircleAlert />
              Wymaga uwagi
            </Badge>
            <Badge variant="destructive">
              <CircleAlert />
              Błąd
            </Badge>
            <Badge variant="outline">
              <Info />
              Informacja
            </Badge>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Alert variant="success">
              <CheckCircle2 />
              <AlertTitle>Możesz iść dalej.</AlertTitle>
              <AlertDescription>
                Przykład poprawnego zakończenia działania.
              </AlertDescription>
            </Alert>
            <Alert variant="warning">
              <CircleAlert />
              <AlertTitle>Jeszcze jeden szczegół.</AlertTitle>
              <AlertDescription>
                Sprawdź wymagane pole przed kolejnym krokiem.
              </AlertDescription>
            </Alert>
            <Alert variant="destructive">
              <CircleAlert />
              <AlertTitle>Nie udało się dokończyć.</AlertTitle>
              <AlertDescription>
                Sprawdź dane i spróbuj ponownie. Niczego nie utracono.
              </AlertDescription>
            </Alert>
            <Alert>
              <Info />
              <AlertTitle>To tylko przykład.</AlertTitle>
              <AlertDescription>
                Komunikaty w katalogu nie dotyczą rzeczywistych danych.
              </AlertDescription>
            </Alert>
          </div>
        </Section>
        <Separator />
        <div className="grid gap-x-10 md:grid-cols-2">
          <Section
            id="nawigacja"
            number="DS-07 / Nawigacja"
            title="Zawsze w dobrym miejscu."
            description="Proste odnośniki do sekcji, semantyczna nawigacja i czytelna aktywna pozycja. Na małym ekranie bez ukrywania ważnych opcji."
          >
            <div className="specimen">
              <NavigationMenu aria-label="Przykład nawigacji">
                <NavigationMenuList className="flex-wrap">
                  <NavigationMenuItem>
                    <NavigationMenuLink href="#nawigacja" active>
                      Przegląd
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                  <NavigationMenuItem>
                    <NavigationMenuLink href="#pola">
                      Formularze
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                  <NavigationMenuItem>
                    <NavigationMenuLink href="#statusy">
                      Statusy
                    </NavigationMenuLink>
                  </NavigationMenuItem>
                </NavigationMenuList>
              </NavigationMenu>
              <p className="mt-5 text-xs leading-5 text-muted-foreground">
                To nawigacja katalogu, nie panel klienta.
              </p>
            </div>
          </Section>
          <Section
            id="dialogi"
            number="DS-08 / Dialogi"
            title="Chwila skupienia."
            description="Jedno zadanie w jednym oknie. Focus pozostaje w dialogu, Esc zamyka, a po zamknięciu wracasz do przycisku wywołującego."
          >
            <div className="specimen">
              <SampleDialog />
              <p className="mt-5 text-xs leading-5 text-muted-foreground">
                Wypróbuj Tab, Shift + Tab oraz Esc.
              </p>
            </div>
          </Section>
        </div>
        <Separator />
        <div className="grid gap-x-10 md:grid-cols-2">
          <Section
            id="interakcje"
            number="DS-09 / Ruch"
            title="Interakcja, która pomaga."
            description="Krótkie przejścia 160 ms, odpowiedź na naciśnięcie i informacja o trwającym działaniu. Preferencja ograniczonego ruchu wyłącza zbędne animacje."
          >
            <div className="specimen">
              <Button
                onClick={previewLoading}
                disabled={motionBusy}
                aria-busy={motionBusy}
              >
                {motionBusy ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <Zap data-icon="inline-start" />
                )}
                {motionBusy ? "Sprawdzanie…" : "Wypróbuj stan ładowania"}
              </Button>
              <p role="status" className="mt-5 text-xs text-muted-foreground">
                {motionBusy
                  ? "Przykładowa operacja trwa."
                  : "Gotowe do wypróbowania. Bez zapisu danych."}
              </p>
            </div>
          </Section>
          <Section
            id="responsywnosc"
            number="DS-10 / Responsywność"
            title="Ten sam rytm. Każdy ekran."
            description="Od telefonu po duży ekran: treść układa się w kolumny wtedy, gdy jest na nią miejsce. Bez poziomego przewijania i drobnych celów dotykowych."
          >
            <div className="specimen">
              <div className="flex items-end gap-4" aria-hidden="true">
                <div className="h-16 w-9 rounded-md border-2 border-foreground bg-secondary" />
                <div className="h-20 w-14 rounded-md border-2 border-foreground bg-secondary" />
                <div className="h-16 flex-1 rounded-md border-2 border-foreground bg-primary" />
              </div>
              <p className="mt-5 text-xs text-muted-foreground">
                Punkty kontrolne: 360 / 768 / 1440 px · skala 4/8 px
              </p>
            </div>
          </Section>
        </div>
        <Separator />

        <section
          id="w-praktyce"
          aria-labelledby="context-title"
          className="py-14 md:py-20"
        >
          <div className="mb-9 flex flex-col gap-4">
            <Badge variant="outline" className="self-start">
              PRZYKŁAD KOMPOZYCJI
            </Badge>
            <h2 id="context-title" className="section-title">
              Elementy nabierają znaczenia.
              <br />
              Gdy pracują razem.
            </h2>
            <p className="max-w-xl text-sm leading-6 text-muted-foreground">
              Fikcyjna działalność trenera personalnego. Te same komponenty w
              krótkim kontekście — bez panelu, kreatora i szablonu publicznej
              strony.
            </p>
          </div>
          <div className="grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
            <Card variant="accent" className="overflow-hidden">
              <CardHeader>
                <div className="flex items-center justify-between gap-3">
                  <Badge variant="outline">Dane demonstracyjne</Badge>
                  <ArrowUpRight className="size-6" aria-hidden="true" />
                </div>
                <div
                  className="relative my-6 flex h-48 items-center justify-center overflow-hidden"
                  aria-hidden="true"
                >
                  <div className="track absolute h-32 w-64" />
                  <div className="track absolute h-24 w-52" />
                  <div className="track absolute h-16 w-40" />
                  <Dumbbell className="relative size-14" />
                </div>
                <CardDescription>Trening personalny</CardDescription>
                <CardTitle variant="display">
                  Siła na Twoich
                  <br />
                  zasadach.
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-7">
                  Aleksandra Nowak
                  <br />
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3" aria-hidden="true" />
                    Poznań · postać fikcyjna
                  </span>
                </p>
              </CardContent>
              <CardFooter>
                <SampleDialog trigger="Zobacz przykładowy dialog" />
              </CardFooter>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Jasny początek rozmowy.</CardTitle>
                <CardDescription>
                  Wypróbuj etykiety, walidację i stany przycisku. Ten formularz
                  niczego nie zapisuje.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <DemoForm />
              </CardContent>
              <CardFooter>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="size-4" aria-hidden="true" />
                  Wyłącznie prezentacja komponentów
                </div>
              </CardFooter>
            </Card>
          </div>
        </section>
        <Separator />
        <footer className="flex flex-col justify-between gap-4 py-8 text-xs text-muted-foreground sm:flex-row">
          <p>Multisport / ENERGY · MS-01-04</p>
          <p>Wersja do odbioru wizualnego przez właściciela.</p>
          <a
            href="#energy-title"
            className="font-semibold underline underline-offset-4"
          >
            Wróć na górę
          </a>
        </footer>
      </main>
    </>
  );
}
