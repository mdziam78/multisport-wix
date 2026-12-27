# MS-05-01 — realizacja kreatora v1.0

27.12.2026. Wykonawca: Codex. W realizacji, bez odbioru.
[Kontrakt](CONTRACT.md) zatwierdzony przez właściciela w rozmowie. [Trello](https://trello.com/c/zi00ORuO).

Gałąź `ms-05-01-builder` od aktualnego `origin/main` `a0442c2` zawierającego trzy szablony. Drzewo przed pracą czyste. Brakujący dokument odbioru ELITE `40ee8e6` włączono jako `b395709`, sam kontrakt `9565388` jako `e1d9775`. Bez kopiowania wcześniejszych implementacji. Odczytano AGENTS/Master, kontrakt, zależności i odbiory Auth, modelu/RLS, PREVIEW oraz szablonów i raport MS-06-01.

## Zakres i model

Rzeczywiste Dodaj/Edytuj otwierają `/app/edytuj`, bez trzeciej pozycji nawigacji. Pięć kroków, jawny zapis niepełnego/pełnego draftu, błędy z zachowaniem formularza i CAS. GET nie tworzy strony. Nowy `builder_save` atomowo tworzy stronę z pierwszym zapisem, `expectedRevision=0` nie nadpisuje istniejącej strony; ponowienie po utracie odpowiedzi wykrywa konflikt. Nie publikuje.

Galeria i cennik nie mają nowych kontrolek i pozostają w przechowywanym dokumencie. Kolejność usług przelicza `serviceIndex`, usunięcie powiązanej usługi blokuje zapis. Wspólny resolver obsługuje stare zasoby katalogowe i identyfikatory `media:UUID`; renderery, style i palety POWER/BALANCE/ELITE oraz landing bez zmian. Miniatura wymaga `allow-same-origin` w sandbox bez skryptów, aby obraz mógł wysłać prywatne cookies; skrypty i interakcje miniatury pozostają wyłączone.

Nowa addytywna migracja `20261227175052_builder_media.sql`: rozszerzenie kanonicznego schematu, prywatny rejestr/RLS, walidacja własności i gotowości referencji przy zapisie/publikacji oraz ochrona mediów z draftów i wszystkich snapshotów. Zastosowana wyłącznie w dedykowanym projekcie PREVIEW `mqghzirkukunddwlktig`; nazwa pliku uzgodniona z wersją nadaną przez Supabase, SQL identyczny z testowanym. Nie edytowano wcześniejszych migracji ani danych/snapshotów. Operacje zapisujące pliki wymagają zwykłej potwierdzonej sesji oraz wąskiej losowej zdolności serwerowej; w bazie przechowywany wyłącznie SHA-256. Brak service_role w runtime i bezpośredniego DML dla ról API.

Przed i po migracji: 2 strony, 2 drafty, 22 snapshoty; kontrolny skrót całych snapshotów `ff91a08c7f678c2ee313d49048915008` identyczny. Wszystkie 6 tabel ma RLS oraz FORCE RLS; role właściciela/czytelnika pozostają NOLOGIN/NOBYPASSRLS. Digest uprawnienia serwerowego skonfigurowano osobno, bez nadpisywania innej wartości. Security advisors przed i po: wyłącznie wcześniejsze ostrzeżenie [Leaked Password Protection Disabled](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection), bez nowych usterek.

## Prywatne media

Właściciel osobno zatwierdził utworzenie `multisport-wix-preview-media` w istniejącym R2 i rozliczenie według zużycia. Bucket utworzono 27.12.2026 10:51 UTC, Standard WEUR; `r2.dev enabled=false`, bez DNS i zmian Access/produkcji. Binding `OWNER_MEDIA`. [Cennik R2](https://developers.cloudflare.com/r2/pricing/) ma darmową pulę i opłaty powyżej niej; nie obiecywano zerowego rachunku konta.

Upload ma ograniczony odczyt do 5 MiB, nagłówek wymiarów sprawdzany przed dekodowaniem do 20 MP i rzeczywisty dekoder JPEG/PNG/WebP. Z oryginalnego skompresowanego kontenera usuwane są EXIF/GPS, komentarze i inne prywatne metadane. Nie ma stratnej konwersji, utraty alfa ani inflacji rozmiaru do bezstratnego WebP. Odrzucane inne formaty, uszkodzony raster i niezgodne MIME. `@cf-wasm/photon` 0.4.2 przypięty w lockfile; istniejący stos i pozostałe wersje zachowane. Zwolnienie obrazu w finally. Prywatne odpowiedzi no-store/nosniff, bez współdzielonego optymalizatora zdjęć.

Rezerwacje i limit 20 plików × maksymalnie 5 MiB oraz 10 prób/min są w PostgreSQL, serializowane blokadą właściciela. Rezerwacja liczy się do limitu przed odczytem body. R2 put musi zakończyć się przed `ready`. Nieudany upload usuwa obiekt i rezerwację; jeśli cleanup zawiedzie, rekord pending/deleting pozostaje liczony i widoczny do ponownego jawnego usunięcia. Zamiana tworzy nowy klucz; nie nadpisuje starego. Usuwanie blokuje referencje draftu i historii; fizyczne usunięcie następuje między delete a forget, z bezpiecznym ponowieniem. Bez automatycznego kasowania historii.

Zdolność serwerowa przygotowywana przez `scripts/prepare-media-capability.mjs`; wartość tylko w ignorowanym pliku/sekrecie GitHub i konfiguracji Workera. Skrypt wypisuje wyłącznie digest. Nie trafia do publicznego bundle, argumentów CLI, Git lub raportu. Migracja i konfiguracja hosta dopiero po wymaganych pozytywnych kontrolach izolowanych. Publiczna granica mediów sprawdza wyłącznie aktywny snapshot przez anonimowego klienta; nie uruchamia adresacji stron.

## Kontrole — stan bieżący

| Środowisko | Rzeczywisty wynik |
| --- | --- |
| LOCAL Next build | exit 0 dla pierwszej implementacji |
| LOCAL lint/typecheck | ponowne końcowe kontrole exit 0 |
| LOCAL OpenNext | nieudany: Windows EPERM przy symlink zewnętrznego Photon; nie PASS |
| LOCAL izolowany Supabase | niewykonany: Docker nie jest zainstalowany; bez połączenia testów z hostowaną bazą |
| LOCAL walidacja/model | 163 PASS, w tym błędne identyfikatory mediów i logo z pustym opcjonalnym alt |
| LOCAL UI | 125 PASS na next dev; pierwsza próba z APP_ENV=preview: 123 PASS / 2 błędy Origin w Auth, zachowane zabezpieczenia |
| LOCAL izolowany workerd | JPEG/PNG/WebP, syntetyczny EXIF/GPS, odrzucanie MIME/SVG/uszkodzonych danych oraz PNG 5000×4000 (20 MP) PASS |
| Izolowane CI | wszystkie 6 workflow PASS dla `0ee04e4bc62bb2aff42149ea5a37c5f8d8464770`; szczegóły poniżej |
| Hostowane API A/B/anon | niewykonane |
| Prywatne hostowane UI | niewykonane |
| Wdrożenie kreatora / runtime SHA | niewykonane |

Sprawdzono aktualną dokumentację [Next data security](https://nextjs.org/docs/app/guides/data-security), [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [changelog](https://supabase.com/changelog.md), [OpenNext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/), [R2 binding](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/) i [Playwright assertions](https://playwright.dev/docs/test-assertions). Zastosowano skille Supabase, Workers best practices i Wrangler. Nie zmieniano frameworka lub zabezpieczeń dla uzyskania PASS.

Izolowane CI dla `0ee04e4`: [PREVIEW/build/OpenNext/dry-run/workerd](https://github.com/mdziam78/multisport-wix/actions/runs/52147006275), [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/52147006274), [landing](https://github.com/mdziam78/multisport-wix/actions/runs/52147006272), [model/RLS](https://github.com/mdziam78/multisport-wix/actions/runs/52147006263), [renderery UI](https://github.com/mdziam78/multisport-wix/actions/runs/52147006270), [dashboard i kreator](https://github.com/mdziam78/multisport-wix/actions/runs/52147006266). Ostatni job: dashboard 26 kontroli; POWER UI/API 11/14, BALANCE 18/18, ELITE 25/29; kreator 34 grupy API oraz 29 prywatnych kontroli UI. Zwykłe potwierdzone konta i anon, rzeczywiste Auth/PostgreSQL oraz lokalny workerd/R2, bez mocków. Kreator: wszystkie 5 kroków przy 360/768/1440, axe/klawiatura/fokus/overflow, zapis i odświeżenie, miniatura/podgląd, własne media we wszystkich szablonach, konflikty i zachowanie danych opcjonalnych/historii, nielegalne referencje, limity, 20 MP, metadane, przerwane żądania i bezpieczne ponowienie.

Kolejne diagnozy zachowano w historii CI: safeupdate wymagał jawnego WHERE, stabilne nazwy pól dostępności nie mogły zawierać ich wartości/opcji, konflikt musi zaczynać się od brudnego formularza, bufor uploadu Playwright musi być Buffer, a przerwany strumień Next może zakończyć się przed handlerem. Pending sprawdzany oddzielną rzeczywistą rezerwacją infrastruktury, nigdy sfabrykowanym ready. Żadna poprawka nie wyłącza RLS, Origin, CAS lub limitów.

Historia pierwszych CI: `1230a73` dashboard pozytywny przed dołączeniem nowej integracji; pozostałe joby zatrzymane przez brak katalogu `.cloudflare` dla typegen, pgTAP zgłosił 6 chronionych tabel zamiast dawnych 3. Dodano tworzenie katalogu w skrypcie i rozszerzono asercje RLS o nowe tabele, bez osłabienia ochrony. `0349833` build/OpenNext/dry-run, Auth, landing, UI i model/RLS pozytywne; dashboard początkowo zablokowany zajętym portem 54322, ponowienie ujawniło błąd 21000 przy rzeczywistym uploadzie. Kolejne próby diagnozują reserve/finalize; nie uznano pełnego zestawu za PASS. Bez hostowanej migracji lub wdrożenia. Ponowny LOCAL OpenNext poza sandboxem również zatrzymał się na Windows EPERM symlink; nie zmieniano uprawnień systemu ani zależności narzędzi.

## Dostarczenie i rollback

Docelowe chronione adresy: `/app`, `/app/edytuj`, `/app/podglad?source=draft` na `https://multisport-wix-preview.mdziam.workers.dev`. Nie są jeszcze dowodem wdrożenia kreatora.

Rollback musi zachować nową addytywną walidację, resolver i obiekty powiązane z draftami/historią. Nie wracać do wersji odrzucającej legalnie zapisane identyfikatory mediów, nie usuwać bucketu lub snapshotów. Przy awarii zapisu można wyłączyć nowe mutacje, zachowując odczyt; uprawnienia/RLS/Access pozostają aktywne. Bez produkcji, kolejnego etapu i zmiany odbioru MS-03-03 lub całego MS-06-01. ACCEPTANCE.md i Odebrane wyłącznie po osobnej decyzji właściciela.
