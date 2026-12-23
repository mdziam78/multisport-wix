# MS-03-02 — model właściciel–strona: realizacja i testy

Realizacja: 22.12.2026. Odbiór: 23.12.2026. Wykonawca: Codex. Status: ODEBRANE TECHNICZNIE przez właściciela. PREVIEW i końcowy test kont hosta potwierdzone. Formalna decyzja: [ACCEPTANCE.md](ACCEPTANCE.md).
Kontrakt v1.0 zatwierdzony przez właściciela w rozmowie. Odebrane zależności: MS-03-01, MS-01-02/03.
Karta: https://trello.com/c/f3Wdg9Xp. Gałąź: `ms-03-02-owner-site`.
[PR #29](https://github.com/mdziam78/multisport-wix/pull/29) scalony jako `6b5de72e5962907eb4f9d7c04e48036d2b82d100` po czterech zielonych kontrolach HEAD `7aa753e479295f162cd2fddc1de11d1ab454e4b4`.
[Deploy i verify — SUCCESS](https://github.com/mdziam78/multisport-wix/actions/runs/51014606169).
PREVIEW: https://multisport-wix-preview.mdziam.workers.dev. Brak nowego UI; istniejące /app i Auth zachowane.

## Wynik implementacji

Jedna strona na właściciela Supabase Auth, prywatny draft z rewizją, niezmienne snapshoty i wskaźnik aktualnej publikacji. Operacje create/get/save/publish/restore/withdraw/history/current_publication są rzeczywistymi RPC na PostgreSQL. Publikacja to snapshot danych, nie strona WWW z rendererem lub adresem.

| Obiekt | Niezmiennik / dostęp |
| --- | --- |
| site_data.sites | owner_id UNIQUE i FK auth.users; własność niezmienna; wskaźnik tylko do publikacji tej samej strony |
| site_data.site_drafts | jeden draft; format 1, obiekt JSONB, dodatnia rewizja, limit JSONB 256 KiB |
| site_data.site_publications | pełne niezmienne snapshoty, unikalny numer i źródłowa rewizja; pusty obiekt niedozwolony |
| public.site_* | SECURITY INVOKER, jawne RPC, bez bezpośrednich tabel i argumentu owner_id |
| ms_site_owner | NOLOGIN/NOSUPERUSER/NOBYPASSRLS, nie właściciel tabel; własność egzekwowana RLS |
| ms_site_reader | NOLOGIN/NOSUPERUSER/NOBYPASSRLS; tylko aktualna jawna projekcja bez owner_id/draftu/historii |
| site_data.current_owner_identity | prywatny widok security_invoker/security_barrier; bieżące potwierdzenie i brak anonimowego konta |

Trzy tabele ENABLE/FORCE RLS, właściciel postgres. Klient anon/authenticated bez surowego DML/SELECT do tabel. Wewnętrzni właściciele funkcji są ograniczonymi rolami, bez CREATE i bez członkostwa klienta; funkcje mają pusty search_path. Brak Realtime, profili, firm, tabel sesji i service_role w aplikacji.

Auth users ma zastane RLS. Wąska polityka SELECT wyłącznie bieżącego auth.uid() i kolumn id/email_confirmed_at/is_anonymous jest przyznana wewnętrznej roli, nie anon/authenticated. Widok invoker zachowuje RLS i prawa kolumn. Nie kopiuje e-maili do modelu, nie zmienia kont i nie wymaga USAGE do zarządzanego schematu auth. Nie przejmowano własności tego schematu. Standardowe auth.uid() ma zastane PUBLIC EXECUTE; uprawnień pomocniczych Auth nie poszerzano.

Mutacje blokują sites, następnie draft. Zapis wymaga oczekiwanej rewizji, publikacja kopiuje dokładnie bieżący dokument i atomowo ustawia wskaźnik. Ponowienie tej samej rewizji zwraca ten sam snapshot. Przywrócenie zmienia tylko draft jako nową rewizję; osobna publikacja upublicznia tę kopię. Wycofanie sprawdza oczekiwany wskaźnik. Snapshoty chronią granty, RLS i trigger; złożony FK chroni powiązanie ze stroną. Konflikty nie nadpisują po cichu nowszych danych.

Moduł `src/features/sites` jest server-only, weryfikuje tożsamość według MS-03-01, Origin dla mutacji, UUID/rewizje/JSON i mapuje błędy na bezpieczne polskie kategorie. Publiczny odczyt tworzy osobny klient anon bez cookies/sesji; oba zakresy no-store. Istniejący klient SSR otrzymał wyłącznie parametr typu generycznego. Brak zmian komponentów/stylów/układu landing oraz nowego dashboardu, debug API, kreatora i silnika.

## Migracje i stan hosta

Dedykowany `multisport-wix`, PostgreSQL 17.12, ACTIVE_HEALTHY. Przed zmianami ponownie potwierdzono brak tabel produktu i pustą historię. Izolowane migracje i testy przeszły przed zastosowaniem na hostowanym LOCAL/PREVIEW.

| Wersja historii PREVIEW i plik | Wynik |
| --- | --- |
| 20261222084019_owner_site_model.sql | zastosowana przez MCP; model, RLS i ograniczone RPC |
| 20261222084422_owner_site_active_publication_index.sql | zastosowana przez MCP; indeks pełnego złożonego FK |

Pliki wygenerowano przez CLI migration new, a następnie dopasowano ich nazwy do rzeczywistych wersji historii MCP. Nie zmieniano treści już zastosowanej migracji ani wpisów historii w bazie. Pierwotne lokalne wersje: 20261222075953 i 20261222084152. Świeże CI odtwarza obie migracje z Git.

Host potwierdził: 3 FORCE RLS, rolom brak LOGIN/SUPERUSER/BYPASSRLS, brak USAGE auth, surowego SELECT authenticated i anon EXECUTE tworzenia. Zwykły anonimowy odczyt RPC dla brakującej strony zwraca null. Nie jest to zastępstwo testu dwóch tożsamości.

Advisors security/performance/health zakończone. Zastane ostrzeżenie Leaked Password Protection Disabled pozostawione bez zmiany Auth/planów. Informacyjny brak pokrycia FK usunięty drugą migracją. Nowy indeks na świeżej tabeli ma informację „unused index”; nie usuwać go bez reprezentatywnego ruchu i ponownej oceny. Nie wprowadzono nowego ostrzeżenia bezpieczeństwa.

## Wykonane testy

| Kontrola | Środowisko i rzeczywisty wynik |
| --- | --- |
| npm ci | CI: exit 0 |
| npm run typecheck / lint | LOCAL i CI: exit 0 |
| npm run build / build:preview | LOCAL Next/OpenNext: exit 0; CI: SUCCESS |
| npx wrangler deploy --dry-run | LOCAL: exit 0 z logiem w repo; CI: SUCCESS |
| node --experimental-strip-types --test tests/sites-validation.test.mjs | 3 PASS, lokalnie i CI |
| Playwright Auth + landing | LOCAL: 29/29 PASS — 21 Auth, 8 landing |
| tests/sites-ci.mjs | izolowany Supabase: 9 grup API PASS; rzeczywiste Auth, poczta Mailpit i PKCE dla dwóch różnych potwierdzonych tożsamości |
| supabase test db tests/sites.database.sql | izolowana baza: 26 pgTAP PASS; jawne uzupełniające role/claims, nie zastępują testów Auth |
| Host: schema/role/granty i anon RPC | pozytywne odczyty opisane wyżej |
| Host: test dwóch normalnie zalogowanych kont | 9/9 grup API PASS, status passed w bezpiecznym podsumowaniu; dwie rzeczywiste potwierdzone tożsamości i anon |
| Deploy/verify main | SUCCESS, zgodny SHA, Access/noindex, trasy Auth, Supabase Data API i nowe RPC |

Finalne CI HEAD 7aa753e:
[PREVIEW](https://github.com/mdziam78/multisport-wix/actions/runs/51013994055),
[Auth UI](https://github.com/mdziam78/multisport-wix/actions/runs/51013994108),
[Landing UI](https://github.com/mdziam78/multisport-wix/actions/runs/51013994335),
[Sites data/RLS](https://github.com/mdziam78/multisport-wix/actions/runs/51013993989) — wszystkie SUCCESS.
Wcześniejsze pozytywne odtworzenia modelu: 51012724438 i 51013570462.

Dziewięć grup API obejmuje: dwie zweryfikowane tożsamości; współbieżne utworzenie jednej strony; A/B/anon bez zmiany cudzych danych; odmowę surowego REST, DML i prywatnego schematu; błędne wersje/typy/rozmiar i pustą publikację; idempotentne równoległe publish i dokładną publiczną projekcję; niezależność draftu, stare rewizje, restore, paginowaną niezmienną historię i odrzucenie starego publicznego ID; save/save, publish/save i publish/withdraw; wycofanie z zachowaniem historii i stanu B.

Tę samą macierz rzeczywistego API wykonano po wdrożeniu 6b5de72 na hostowanym Supabase PREVIEW: `tests/sites-preview.mjs`, od 2026-12-22 08:49:56 UTC do 08:58:46 UTC (wraz z czasem lokalnego wpisywania danych). Właściciel wpisał dane obu kont wyłącznie w maskowanym terminalu. Odczytane bezpieczne podsumowanie: status `passed`, środowisko `hosted PREVIEW Supabase`, count 9 i wszystkie dziewięć powyższych grup. Nie jest to deklaracja właściciela zamiast testu — wynik pochodzi z zakończonych asercji narzędzia. Test używał zwykłego signInWithPassword, sesji A/B i klienta anon, bez service_role i bez przenoszenia cookies. Sesje testowe zakończone przez scope local.

Uzupełniający odczyt agregatów po teście: 2 strony, 2 różnych właścicieli, 2 drafty, 4 niezmienne snapshoty, 0 aktywnych publikacji, 0 błędnych wskaźników. To kontrola stanu końcowego, nie administracyjny zamiennik dowodu RLS. Zachowano wyłącznie syntetyczną historię/drafty oznaczone testem; brak publicznej treści testowej po wycofaniu. Podsumowania z ignorowanego pliku nie dodawano do Git, a dane kont i odpowiedzi nie trafiają do raportu.

pgTAP sprawdza dodatkowo faktyczne RLS/FORCE, ograniczenia ról i grantów, widok invoker/barrier, niezmienność właściciela i snapshotu, złożony FK, nieprzefiltrowane odczyty jako ograniczona rola oraz rollback po rzeczywistym błędzie triggera. Błąd nie zostawia osieroconego snapshotu. Framework asercji działa poza rolą produktu, zamiast przyznawania tej roli dostępu do pgTAP. Cały test SQL jest cofany, tylko na izolowanej bazie.

## Odtworzenie i bezpieczny test hosta

CLI 3.1.0 przypięty w workflow; `supabase/config.toml` to wyłącznie izolowany lokalny/CI stack PostgreSQL 17 + Mailpit. Potwierdzanie e-maili włączone, limity nieobchodzone. Brak Dockera lokalnie na Windows; rzeczywiste odtworzenie od zera wykonuje CI bez sekretów hosta. `npm run test:sites:local` pobiera w pamięci wyłącznie publiczny klucz lokalnego stacku. Nie wyświetla statusu z kluczami i nie używa service_role do testów.

Właściciel przekazał dwa kontrolowane adresy. Odczytano tylko agregat 2 kont/2 potwierdzone. Adresy/hasła/tokeny poza repo i raportem. `npm run test:sites:preview` uruchamia się w lokalnym interaktywnym terminalu; wpisanie TEST i danych kont jest świadome. Hasła maskowane, tylko w pamięci procesu, normalny signInWithPassword do dedykowanego Supabase. Nie kopiuje się sesji z Chrome i nie używa administracyjnych tokenów. Test nie nadpisuje nieoznaczonego, niepustego draftu; używa jawnych dokumentów _test MS-03-02 i kończy wycofaniem. Zachowuje syntetyczną historię, nie kasuje kont lub tabel. Wynik `.cloudflare/sites-preview-result.json` jest ignorowany przez Git i zawiera tylko bezpieczne podsumowanie bez danych odpowiedzi.

## Przebiegi nieudane i korekty

Początkowe CI nie są PASS: stara sekcja inbucket odrzucona przez CLI v3 (poprawiona na local_smtp); PostgreSQL 17 wymaga SET do transferu własności funkcji (wyłącznie czas migracji, potem SET false); użytkownik migracji nie może delegować USAGE auth (potwierdzono metadanymi, zastosowano widok security_invoker zgodnie z PostgreSQL CREATE VIEW). Nie wyłączono RLS i nie zamieniono wykonawcy na administratora. Testy pgTAP początkowo wywoływały framework pod rolą bez jego uprawnień — odseparowano asercje od odczytów i wykonania produktu.

LOCAL pierwszy OpenNext odrzucił URI katalogu TEMP sandboxu Windows — ERR_UNSUPPORTED_DIR_IMPORT. Build przeszedł z TEMP/TMP wewnątrz .cloudflare. Pierwszy dry-run pakował poprawnie, ale zapis logu poza workspace odmówiony; ponowny z WRANGLER_LOG_PATH we workspace exit 0 bez tego błędu. Pierwszą regresję przerwano po błędach połączenia, ponieważ serwer i przeglądarka były w różnych kontekstach sieciowych narzędzia. Poprawnie uruchomiony własny serwer dał HTTP 200 i 29/29 PASS. Własne procesy testowe zakończono. Native ESM narzędzia hostowanego wymagał domyślnego importu CommonJS @next/env; poprawione przed testem kont.

## Rollback i odbiór

Kolejność zrealizowana: testy izolowane → migracje dedykowanego PREVIEW → zgodny kod → runtime. Poprzedni Auth nie odczytuje nowych tabel i pozostaje zgodny z addytywnym schematem. Rollback: zatrzymać niezgodne wdrożenie, przywrócić zgodny kod, korekta do przodu lub odebranie nowym RPC EXECUTE z zachowaniem danych. Brak DROP/resetu hosta, kasowania kont lub destrukcyjnego rollbacku bez decyzji właściciela.

Nie modyfikowano landing, Access, DNS, SMTP, potwierdzania Auth, planów ani produkcji. Brak nowych zasobów płatnych i przekazywania sekretów. Wszystkie opisane docelowe kontrole zakończone pozytywnie; wcześniejsze nieudane próby zachowano powyżej. Właściciel 23.12.2026 potwierdził odbiór techniczny MS-03-02 v1.0; decyzję zapisano w ACCEPTANCE.md. Nie rozpoczęto implementacji kolejnego kontraktu.
