# MS-01-04 — Design System / ENERGY

Data: 20.12.2026. Wykonawca: Codex.
Karta: https://trello.com/c/1WvvQREi.
Kontrakt bazowy: `36e13c080ddde88bce46b488c88e52ae040ff879`.
Gałąź: `ms-01-04-design-system`; przed rozpoczęciem main = origin/main (0/0).

Status: ODEBRANE — kontrole techniczne i wdrożenie PREVIEW potwierdzone,
odbiór wizualny zatwierdzony przez właściciela 20.12.2026.

## Formalny odbiór właściciela

Decyzja właściciela w rozmowie: „zatwierdzam odbiór wizualny”.
Zatwierdzenie dotyczy MS-01-04 — Design System / ENERGY, udostępnionego
w chronionym PREVIEW pod adresem poniżej. Wersja przy odbiorze:
`1f8404368f76bc301ad9f9420a934da4d6ae2ade`, wdrożona po scaleniu PR #4–#6.
[Weryfikacja tej wersji — PASS](https://github.com/mdziam78/multisport-wix/actions/runs/50676232423).
To odbiór właściciela, a nie akceptacja zastąpiona testami wykonawcy.
Podetap zamknięty; nie rozpoczęto kolejnego. Zapis odbioru zmienia wyłącznie
dokumentację, bez zmian zaakceptowanego interfejsu i infrastruktury.

Docelowy adres odbioru:
https://multisport-wix-preview.mdziam.workers.dev/design-system.
Widok wymaga istniejącego dostępu Cloudflare Access.

## Zakres i decyzje

Komponenty są kodem docelowego Next.js w `src/components/ui`, nie osobnym projektem.
`src/features/design-system/energy-catalog.tsx` składa je w katalog i jawnie fikcyjny
przykład działalności trenera. Formularz demonstruje walidację, focus i ładowanie;
nie wysyła ani nie zapisuje danych. Nie jest panelem klienta lub kreatorem.

| Zakres | Implementacja |
| --- | --- |
| DS-01 | Semantyczne tokeny ENERGY w `src/app/globals.css`, paleta w katalogu |
| DS-02 | Lokalny Manrope Variable, polskie znaki, hierarchia i skala 4/8 px |
| DS-03 | Button: primary, secondary, ghost, destructive, disabled/loading; stany hover/focus/active |
| DS-04 | Input, Textarea, NativeSelect, Checkbox, Field/Label, opis i błąd |
| DS-05 | Card ze współdzielonymi częściami, wariant bazowy i akcentowy |
| DS-06 | Badge i Alert: informacja, sukces, ostrzeżenie, błąd; ikona i tekst |
| DS-07 | Minimalna NavigationMenu, odnośniki do sekcji, skip link |
| DS-08 | Dialog Radix: nazwa/opis, pułapka focusu, Esc i powrót do wywołującego |
| DS-09 | Krótkie przejścia 160 ms, odpowiedź na działanie, prefers-reduced-motion |
| DS-10 | Układ mobile first; weryfikacja 360, 768 i 1440 px |

Wybrano Manrope: wyraziste nagłówki i czytelna polska treść w jednej rodzinie.
Font dostarcza pakiet `@fontsource-variable/manrope`; brak żądań Google Fonts
w runtime. Lucide dostarcza ikony. Brak nowego logo i dark mode.

Paleta bazowa zachowana dokładnie według kontraktu. Tekst `#171717` na primary
ma kontrast 14,37:1, na bieli 17,93:1. Bazowy muted `#737373` na tle `#F8F9F5`
ma 4,48:1, dlatego tekst pomocniczy używa pochodnego tokenu
`color-mix(in srgb, var(--muted) 95%, var(--foreground))` spełniającego AA.
Komunikaty mają ciemniejsze role tekstowe success/warning/error, a pola i focus
własne kontrastowe obrysy. Kolor nie jest jedyną informacją o stanie.

Tailwind 4 mapuje role przez `@theme inline`; wartości ENERGY są ograniczone
klasą `.energy`, aby nie zmieniać ekranu startowego ani przyszłych motywów
Page Engine. Nowe widoki korzystające z tych komponentów muszą zastosować
kontener `.energy`; dialog dodaje zakres również do portalu.
Źródłowe komponenty shadcn/Radix dostosowano do ENERGY. Nie zmieniano wersji
Next.js, React, Tailwind ani adaptera Cloudflare. Dodano tylko zależności UI i testów.

## Kontrole lokalne

- `npm run typecheck` — PASS.
- `npm run lint` — PASS, bez ostrzeżeń ESLint.
- `npm run build` — PASS, Next.js 16.5.3.
- `npm run test:ui` — 6 PASS (Chromium, Playwright + axe).
- WCAG 2 A/AA i 2.1 AA: 0 naruszeń wykrytych przez axe w katalogu
  dla 360/768/1440 px i w otwartym dialogu.
- Brak poziomego przewijania przy wszystkich trzech szerokościach.
- Klawiatura: skip link, widoczny focus, Tab/Shift+Tab w dialogu, Esc,
  powrót focusu. Formularz wskazuje błąd tekstem, wiąże go z polem i ustawia focus.
- Checkbox i select działają. Walidacja poprawnego przykładu kończy się komunikatem
  o braku zapisu. Preferencja ograniczonego ruchu skraca przejścia/animacje.
- Obejrzano lokalne zrzuty desktop i mobile. Testy tworzą zrzuty wszystkich
  szerokości w ignorowanym `test-results/`; nie zastępują odbioru właściciela.
- Lokalny build z `APP_ENV=production` (`next start --port 3001`):
  `/design-system` = rzeczywiste HTTP 404; `/` = HTTP 200 bez odnośnika katalogu.
  Testowy proces 3001 zakończony. Aplikacja developerska na localhost:3000 zachowana.

Powtórzenie testów UI: uruchomić `npm run dev`, zainstalować Chromium
przez `npx playwright install chromium`, następnie `npm run test:ui`.
Automatyczna analiza nie stanowi pełnego audytu dostępności ani odbioru wizualnego.

## Bezpieczeństwo i publikacja

Strona wymaga LOCAL (`NODE_ENV=development`) albo PREVIEW (`APP_ENV=preview`);
w pozostałych środowiskach serwer wywołuje `notFound()`. Link na `/` korzysta
z tej samej reguły. Oryginalny ekran startowy poza tym dodatkiem zachowany.
Nie zmieniano workflow, zasobów Cloudflare, konfiguracji Access, DNS ani Supabase.
Istniejący test `scripts/verify-preview.mjs` rozszerzono o uwierzytelniony HTTP 200
i treść ENERGY na `/design-system`, nagłówek noindex i obecność linku na `/`.
Nadal sprawdza blokadę anonimowego dostępu, robots, Supabase Data API i dokładny SHA.
Sekrety nie są dodawane do Git ani raportów; `.env.local` i artefakty pozostają ignorowane.

Scalenie po zielonych kontrolach wykonano wyłącznie dla chronionego PREVIEW,
zgodnie z poleceniem właściciela. Wyniki wdrożenia i powiązanie PR/SHA poniżej.
Po formalnej akceptacji właściciela karta otrzymuje status „Odebrane”.
Nie rozpoczęto kolejnego podetapu.

## Historia PR i wdrożeń

PR [#4](https://github.com/mdziam78/multisport-wix/pull/4), implementacja
`6326f867d609e645bea728ecd303b78b3befd8b6`, scalony po zielonym
[CI PR](https://github.com/mdziam78/multisport-wix/actions/runs/50675138553)
jako `d3edf652732a8e4970032c1d54cabb36c11d64c0`.

Pierwsze [wdrożenie main](https://github.com/mdziam78/multisport-wix/actions/runs/50675303808)
opublikowało ten SHA (potwierdzony również przez API ustawień Workera).
Końcowy test odczytał katalog HTTP 200 z noindex, ale błędnie szukał tekstu
„Więcej energii” jako ciągłego fragmentu surowego HTML. W nagłówku słowo
„energii” jest otoczone elementem span. Poprawiono test: porównuje tekst
wewnątrz h1 po usunięciu znaczników, bez zmiany wyglądu lub aplikacji.
Nie traktujemy tego nieudanego przebiegu jako pełnej pozytywnej weryfikacji.
Anonimowy odczyt `/` i `/design-system`: HTTP 302 do Cloudflare Access.

Poprawka testu: PR [#5](https://github.com/mdziam78/multisport-wix/pull/5),
commit `97e44ccd8b53d73b0138a766210328862c62428e`,
[CI PR PASS](https://github.com/mdziam78/multisport-wix/actions/runs/50675630818),
scalenie `f0f118988ae9db6fbeb2c7752e81f42f14d176e0`.

Pełna [weryfikacja wdrożenia main — PASS](https://github.com/mdziam78/multisport-wix/actions/runs/50675779219)
zakończona 20.12.2026 o 20:27 UTC. Build OpenNext, typecheck, lint, pakowanie,
deploy i test odczytu działają. Test przy użyciu istniejącego sekretu Access w CI
potwierdził rzeczywiste:

- HTTP 200 na `/`, `/design-system`, `/robots.txt` i `/api/preview/status`;
- oczekiwany nagłówek h1 i katalog ENERGY, link na ekranie startowym;
- `X-Robots-Tag: noindex` na badanych trasach i `Disallow: /` w robots;
- blokadę anonimowego dostępu;
- `supabaseDataApi: available`;
- commit równy `f0f118988ae9db6fbeb2c7752e81f42f14d176e0`.

Niezależny odczyt API Cloudflare potwierdził `APP_ENV=preview` i ten sam
`APP_GIT_SHA`. Aplikacja Access nadal obejmuje cały Worker; nic w jej konfiguracji
nie zmieniano. Lokalne main i origin/main zgodne (0/0), drzewo czyste po scaleniu.
Dokumentacja końcowa jest zapisywana osobnym commitem; każdy kolejny push main
automatycznie przebudowuje i weryfikuje PREVIEW w tym samym workflow.

Widok przygotowano do oceny właściciela na desktop i mobile pod adresem powyżej.
Kontrola HTTP za Access potwierdza dostępność wdrożonej strony; przegląd wizualny
wykonawcy dotyczył lokalnej aplikacji i zrzutów. Test CI nie zastępuje oceny
właściciela. Po przekazaniu do odbioru właściciel zatwierdził wygląd — decyzję
zapisano w sekcji formalnego odbioru powyżej.

## Źródła

Zweryfikowane podczas realizacji:

- [shadcn/ui](https://ui.shadcn.com/docs/components) i oficjalny skill shadcn.
- [Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog).
- [Tailwind theme variables](https://tailwindcss.com/docs/theme).
- [Next.js notFound](https://nextjs.org/docs/app/api-reference/functions/not-found).
