# MS-04-02 — realizacja BALANCE v1.0

Data: 23.12.2026. Wykonawca: Codex. Status: w realizacji, bez odbioru.
[Kontrakt](CONTRACT.md) zatwierdzony przez właściciela w rozmowie. [Karta Trello](https://trello.com/c/d5QDCpcl).
Gałąź `ms-04-02-balance` od aktualnego `origin/main` `7966b041968f2c169dcde18601aa684ea82b137e`.
Brakujące dokumenty `6083ab0` i `4ab871a` włączono jako `8daa6ae` i `fd46829`; poza dokumentacją nie powielano POWER.

## Integracja i zgodność

BALANCE ma osobny renderer i lokalne tokeny `--balance-*`: ciepłe jasne powierzchnie, nagłówki Georgia, łuk zdjęcia, centralną sekcję O mnie/nas, wiersze usług i spokojną sekcję kontaktu. Zaufany resolver mediów oraz wspólny dokument pozostają te same. Brak dodatkowych danych firmy, fikcyjnych treści, uploadów lub podmiany zdjęcia. Nie zmieniano renderera, CSS ani wartości palet POWER; komponenty i zasoby landing pozostają bez zmian.

Zamknięte palety: Szałwia `sage` (#53745a), Morski `teal` (#236e70), Lawenda `lavender` (#7459a6), Terakota `terracotta` (#a44d35), Granat `navy` (#34465d). Domyślna Szałwia. Kolory zgodne z referencją studia, bez importowania jego kodu lub CSS. Każda ma biały tekst akcentu i własny zaufany fokus.

Katalog appearance rozszerzono o BALANCE i domyślne palety. Formularz przełącza palety lokalnie, resetując do `power/lime` lub `balance/sage`; zapis dopiero po przycisku. Istniejąca Server Action nadal wymaga potwierdzonej sesji, Origin, zamkniętych pól i rewizji, odczytuje własny draft, zmienia tylko appearance oraz używa istniejącego CAS/RLS. Nie wywołuje publikacji i nie tworzy strony przy GET. Miniatura i pełny podgląd używają PageRenderer według zapisanego dokumentu.

`format_version=1` i `schemaVersion:1` bez zmian. `reference/energy`, pięć palet POWER, niepełne drafty i historyczne snapshoty zachowane. Kanoniczny JSON Schema generuje standalone validators i nową addytywną migrację zastępującą wyłącznie prywatną funkcję page_schema. Bez DML, grantów, nowych RPC i zmian RLS. Migracja hosta oczekuje na pozytywne izolowane CI.

## Kontrole — stan roboczy

| Środowisko | Wynik |
| --- | --- |
| LOCAL typecheck i lint | exit 0 |
| LOCAL walidacja aplikacji i argumentów | 114 PASS; identyczny schemat migracji |
| LOCAL UI | w toku; pierwsza próba ujawniła widoczny skip link poza fokusem; poprawiono, bez usuwania asercji |
| LOCAL Next/OpenNext/dry-run | oczekuje |
| Izolowane CI / zwykłe sesje A/B/anon | oczekuje |
| Hostowane API / migracja | oczekuje |
| Hostowane UI / dokładny SHA | oczekuje, brak nowego deploya |

Korpus wspólny JS/PostgreSQL rozszerzony o każdą legalną paletę BALANCE, nielegalne pary POWER/BALANCE/reference, nieznane identyfikatory, częściowe appearance i dodatkowy CSS. Testy formularzy obejmują POWER → BALANCE → POWER, reset domyślnych bez zapisu, pięć zapisów/odświeżeń/miniatur/full preview, niezmienność treści, historii i aktywnego snapshotu, konflikt, niedozwolone pola/pary i Origin. Snapshot BALANCE po jawnej operacji istniejącego API zachowuje wygląd po powrocie draftu do POWER. Te testy publikacji uruchamiają się tylko na izolowanych danych CI.

Przed zmianami potwierdzono dedykowany projekt Supabase ACTIVE_HEALTHY i 5 migracji zgodnych z Git; 2 strony, 2 drafty, 22 snapshoty, 0 aktywnych; wszystkie trzy tabele RLS/FORCE RLS. Advisors: wyłącznie zastane Leaked Password Protection. To metadane administracyjne, nie dowód izolacji zwykłych sesji.

Zastosowano skille Supabase, Cloudflare Workers best practices i Wrangler. Sprawdzono [changelog Supabase](https://supabase.com/changelog.md), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) i [OpenNext na Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/). Zachowano wersje zależności i istniejące środowisko PREVIEW.

## Dostarczenie i rollback

Katalog `/balance?palette=sage|teal|lavender|terracotta|navy&example=full|minimal` używa rzeczywistego renderera i oznaczonych danych syntetycznych, tylko LOCAL/PREVIEW; poza nimi 404. Docelowe PREVIEW: `https://multisport-wix-preview.mdziam.workers.dev/balance`, `/app`, `/app/podglad?source=draft`. Na razie nowy kod nie jest wdrożony.

Rollback aplikacji przez revert własnego PR; nie usuwać historii lub danych. Po legalnych zapisach BALANCE nie cofać schematu do POWER/reference-only. Zachować addytywną walidację, aby starszy UI nie unieważniał zapisanych dokumentów. Bez zmian Access/DNS/SMTP i produkcji. MS-03-03 i pełny MS-06-01 pozostają nieodebrane; nie rozpoczęto następnego etapu. ACCEPTANCE.md dopiero po wyraźnym odbiorze właściciela.
