# MS-04-02 — realizacja BALANCE v1.0

Realizacja: 23.12.2026. Wykonawca: Codex. Status: ODEBRANE przez właściciela 24.12.2026 w zakresie aktualnego kodu — [ACCEPTANCE.md](ACCEPTANCE.md). Poniżej historyczny raport weryfikacji. Brakujący wynik hostowanego API A/B/anon nie został uznany za PASS; nie deklaruje się dodatkowego automatycznego testu prywatnego UI na Workerze.
[Kontrakt](CONTRACT.md) zatwierdzony przez właściciela w rozmowie. [Karta Trello](https://trello.com/c/d5QDCpcl).
Gałąź `ms-04-02-balance` od aktualnego `origin/main` `7966b041968f2c169dcde18601aa684ea82b137e`.
Brakujące dokumenty `6083ab0` i `4ab871a` włączono jako `8daa6ae` i `fd46829`; poza dokumentacją nie powielano POWER.

## Integracja i zgodność

BALANCE ma osobny renderer i lokalne tokeny `--balance-*`: ciepłe jasne powierzchnie, nagłówki Georgia, łuk zdjęcia, centralną sekcję O mnie/nas, wiersze usług i spokojną sekcję kontaktu. Zaufany resolver mediów oraz wspólny dokument pozostają te same. Brak dodatkowych danych firmy, fikcyjnych treści, uploadów lub podmiany zdjęcia. Nie zmieniano renderera, CSS ani wartości palet POWER; komponenty i zasoby landing pozostają bez zmian.

Zamknięte palety: Szałwia `sage` (#53745a), Morski `teal` (#236e70), Lawenda `lavender` (#7459a6), Terakota `terracotta` (#a44d35), Granat `navy` (#34465d). Domyślna Szałwia. Kolory zgodne z referencją studia, bez importowania jego kodu lub CSS. Każda ma biały tekst akcentu i własny zaufany fokus.

Katalog appearance rozszerzono o BALANCE i domyślne palety. Formularz przełącza palety lokalnie, resetując do `power/lime` lub `balance/sage`; zapis dopiero po przycisku. Istniejąca Server Action nadal wymaga potwierdzonej sesji, Origin, zamkniętych pól i rewizji, odczytuje własny draft, zmienia tylko appearance oraz używa istniejącego CAS/RLS. Nie wywołuje publikacji i nie tworzy strony przy GET. Miniatura i pełny podgląd używają PageRenderer według zapisanego dokumentu.

`format_version=1` i `schemaVersion:1` bez zmian. `reference/energy`, pięć palet POWER, niepełne drafty i historyczne snapshoty zachowane. Kanoniczny JSON Schema generuje standalone validators i nową addytywną migrację zastępującą wyłącznie prywatną funkcję page_schema. Bez DML, grantów, nowych RPC i zmian RLS. Migracja `20261223211540_balance_appearance.sql` zastosowana na dedykowanym PREVIEW dopiero po wszystkich 5 pozytywnych CI dla 423973f. CLI wygenerowało plik jako `20261223204725`; po zastosowaniu MCP nadało wersję `20261223211540`, uzgodniono nazwę Git bez zmiany SQL. Ponowny test zgodności kanonicznego schematu PASS.

## Kontrole — stan roboczy

| Środowisko | Wynik |
| --- | --- |
| LOCAL typecheck i lint | exit 0 |
| LOCAL walidacja aplikacji i argumentów | 114 PASS; identyczny schemat migracji |
| LOCAL UI | 63 PASS w pełnym przebiegu + 2 poprawione porównania PASS przy ponowieniu; łącznie 33 BALANCE, 16 POWER, 8 renderer, 8 landing |
| LOCAL Next/OpenNext/dry-run | exit 0; poza LOCAL/PREVIEW katalogi BALANCE i POWER zwracają 404 |
| Izolowane CI / zwykłe sesje A/B/anon | wszystkie 5 CI dla 423973f i końcowego ebb5360 SUCCESS; wyniki niżej |
| Hostowane API / migracja | migracja zweryfikowana; zwykłe A/B/anon oczekują na lokalne wpisanie danych przez właściciela |
| Hostowane UI / dokładny SHA | ebb53601fe34d653d0306e7200ffed8774e76721; deploy/verify/57 Playwright PASS; prywatny dashboard niewykonany |

Korpus wspólny JS/PostgreSQL rozszerzony o każdą legalną paletę BALANCE, nielegalne pary POWER/BALANCE/reference, nieznane identyfikatory, częściowe appearance i dodatkowy CSS. Testy formularzy obejmują POWER → BALANCE → POWER, reset domyślnych bez zapisu, pięć zapisów/odświeżeń/miniatur/full preview, niezmienność treści, historii i aktywnego snapshotu, konflikt, niedozwolone pola/pary i Origin. Snapshot BALANCE po jawnej operacji istniejącego API zachowuje wygląd po powrocie draftu do POWER. Te testy publikacji uruchamiają się tylko na izolowanych danych CI.

Przed zmianami potwierdzono dedykowany projekt Supabase ACTIVE_HEALTHY i 5 migracji zgodnych z Git; 2 strony, 2 drafty, 22 snapshoty, 0 aktywnych; wszystkie trzy tabele RLS/FORCE RLS. Advisors: wyłącznie zastane Leaked Password Protection. To metadane administracyjne, nie dowód izolacji zwykłych sesji.

Pierwszy CI `5467da0` zatrzymano na błędzie TS2345 w nowym teście porównawczym. Poprawka `423973f` dodaje jawne sprawdzenie obecności elementów DOM. Lokalny test porównania początkowo porównywał także dodatkowe stałe etykiety sekcji POWER; doprecyzowano porównanie pól dokumentu, zachowując nazwy, opisy, ceny, media i kontakty. Dwa testy ponowione pozytywnie. Błąd ukrycia skip linku BALANCE poprawiono bez usuwania asercji; 30 układów ma pozytywne axe, kontrast, fokus i overflow. Zrzuty desktop/mobile obejrzano.

Po zielonym model/RLS podjęto próbę addytywnej migracji hosta, gdy UI i dashboard jeszcze instalowały Chromium. Automatyczny przegląd odrzucił operację ze względu na niezakończony pełny komplet wymaganych kontroli. Migracja nie została wykonana; bez obejścia i bez zmiany hosta. Kolejna próba dopiero po wszystkich pozytywnych kontrolach. Dostęp hosta przeglądarki przez CUA jest niedostępny; brak dowodu prywatnego hostowanego UI.

CI `423973f`: [build](https://github.com/mdziam78/multisport-wix/actions/runs/51436660771), [21 Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51436660868), [model/RLS](https://github.com/mdziam78/multisport-wix/actions/runs/51436660774), [65 UI](https://github.com/mdziam78/multisport-wix/actions/runs/51436660917) oraz [dashboard](https://github.com/mdziam78/multisport-wix/actions/runs/51436660757) SUCCESS. Model: 114 walidacji aplikacji/argumentów, 110 przypadków wspólnego korpusu przez rzeczywiste RPC draft/publish, 9 grup API, prywatny renderer A/B i 27 pgTAP. Dashboard: 4 testy logiki, 26 regresji, brak strony bez zapisu, POWER 11 formularzy/14 API, BALANCE 18 formularzy/18 API A/B/anon. Pierwsze próby UI oraz dashboardu zatrzymano podczas bardzo wolnego pobierania fontów z azure.archive.ubuntu.com, przed testami aplikacji. Ponowiony ten sam workflow UI na świeżym runnerze zainstalował Chromium w 16 s i wykonał 65 PASS. Dashboard ponowiono tą samą drogą; bez zmiany kodu/testów, konfiguracji runnerów lub asercji.

Po zastosowaniu migracji nadal 2 strony, 2 drafty, 22 snapshoty i 0 aktywnych; trzy tabele RLS/FORCE RLS. Właściciele i tryby page_schema/page_valid (postgres, invoker) oraz save_draft (ms_site_owner, definer) zachowane. BALANCE/sage true, BALANCE/lime false, POWER/blue i reference/energy true. Advisors bez nowej uwagi: zastane Leaked Password Protection. Nie deklaruje się na tej podstawie izolacji zwykłych hostowanych sesji. Interaktywny `node --experimental-strip-types tests/power-preview.mjs --balance` uruchomiono w lokalnym terminalu; dane wpisuje właściciel, wyłącznie w pamięci, bez czatu/Git/logów. Tryb domyślny helpera POWER zachowany. Wynik hostowanego API jest nadal oczekiwany, nie PASS.

Zastosowano skille Supabase, Cloudflare Workers best practices i Wrangler. Sprawdzono [changelog Supabase](https://supabase.com/changelog.md), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) i [OpenNext na Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/). Zachowano wersje zależności i istniejące środowisko PREVIEW.

## Końcowy CI i rzeczywiste PREVIEW

Wszystkie 5 kontroli dla **ebb53601fe34d653d0306e7200ffed8774e76721** SUCCESS: [build](https://github.com/mdziam78/multisport-wix/actions/runs/51440158561), [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51440158466), [model/RLS](https://github.com/mdziam78/multisport-wix/actions/runs/51440158543), [dashboard](https://github.com/mdziam78/multisport-wix/actions/runs/51440158504), [UI](https://github.com/mdziam78/multisport-wix/actions/runs/51440158554). Liczby i zakres jak w poprzednim zielonym przebiegu; końcowy commit zmienia tylko raport i nazwę migracji, bez zmiany jej SQL lub kodu aplikacji.

[Chronione wdrożenie i weryfikacja](https://github.com/mdziam78/multisport-wix/actions/runs/51440677656) — SUCCESS. Worker zaktualizowany 23.12.2026 o 21:21 UTC; verify:preview potwierdził dokładny SHA **ebb53601fe34d653d0306e7200ffed8774e76721**, ochronę Access, HTTP/noindex, Supabase Data API i RPC. Na rzeczywistym Workerze **57 Playwright PASS**: 33 BALANCE (5×3×full/minimal, zamknięty katalog i dwa porównania danych), 16 POWER oraz 8 renderera/granicy anonimowego dostępu. To dowód hostowanego katalogu i anonimowej granicy, nie pełnego prywatnego dashboardu. Ochrony Access/noindex zachowane; bez produkcji.

Rzeczywiste adresy, dostępne przez istniejące logowanie PREVIEW:

- [Moja strona — wybór i miniatura](https://multisport-wix-preview.mdziam.workers.dev/app).
- [Pełny prywatny podgląd draftu](https://multisport-wix-preview.mdziam.workers.dev/app/podglad?source=draft).
- BALANCE: [Szałwia](https://multisport-wix-preview.mdziam.workers.dev/balance?palette=sage), [Morski](https://multisport-wix-preview.mdziam.workers.dev/balance?palette=teal), [Lawenda](https://multisport-wix-preview.mdziam.workers.dev/balance?palette=lavender), [Terakota](https://multisport-wix-preview.mdziam.workers.dev/balance?palette=terracotta), [Granat](https://multisport-wix-preview.mdziam.workers.dev/balance?palette=navy).
- [POWER na tych samych pełnych danych](https://multisport-wix-preview.mdziam.workers.dev/power?palette=lime&example=full); do adresu BALANCE można dodać `&example=minimal`, identycznie jak w POWER.

[PR #39](https://github.com/mdziam78/multisport-wix/pull/39) pozostaje draft. Implementacja gotowa, ale nie deklaruje się kompletnej końcowej weryfikacji kontraktu: **hostowane zwykłe API A/B/anon i prywatny dashboard nadal NIEWYKONANE**. Nie zastępuje się ich wynikami admina, izolowanego CI lub katalogu.

Do odblokowania: w otwartym terminalu Node właściciel wpisuje `TEST`, następnie dane dwóch kontrolowanych, potwierdzonych kont A/B, których drafty są oznaczone syntetycznie. Hasła maskowane; nie wysyłać ich w czacie. Helper zapisuje tylko bezpieczny wynik `.cloudflare/balance-preview-result.json`, zachowuje treść/historię/publikację i przywraca początkowy appearance przez zwykły RPC/CAS. Brak wyniku nie jest PASS. Po zalogowaniu do PREVIEW potrzebny jest również test prywatnego UI: wybór POWER→BALANCE ustawia Szałwię bez zapisu; zapis każdej z pięciu palet, odświeżenie, miniatura i pełny podgląd; powrót do POWER ustawia Limonkę. Test funkcjonalny oraz późniejszy odbiór wyglądu wszystkich pięciu palet są osobne. Nie oznaczać Do odbioru/Odebrane przed wymaganymi dowodami i decyzją właściciela.

## Dostarczenie i rollback

Katalog `/balance?palette=sage|teal|lavender|terracotta|navy&example=full|minimal` używa rzeczywistego renderera i oznaczonych danych syntetycznych, tylko LOCAL/PREVIEW; poza nimi 404. PREVIEW działa na wskazanym wyżej SHA. Późniejszy commit raportu nie zmienia wdrożonego kodu.

Rollback aplikacji do ostatniego sprawdzonego SHA obsługującego zapisane warianty, lub selektywny revert własnych zmian UI. Po legalnych zapisach BALANCE zachować jego renderer, katalog, typy i addytywną walidację aplikacji/bazy; nie cofać do POWER/reference-only. Nie usuwać danych i historii ani nie przepisywać snapshotów. Bez zmian Access/DNS/SMTP i produkcji. MS-03-03 i pełny MS-06-01 pozostają nieodebrane; nie rozpoczęto następnego etapu. ACCEPTANCE.md dopiero po wyraźnym odbiorze właściciela.
