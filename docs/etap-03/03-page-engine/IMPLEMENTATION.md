# MS-03-03 — realizacja silnika i walidacji dokumentu

Data realizacji: 23.12.2026. Wykonawca: Codex. Status: **Do poprawy — bez formalnego odbioru MS-03-03**.
Aktualizacja 29.12.2026: [audyt R1–R7 i P0–P6 na aktualnym main](REVIEW.md) uwzględnia odebrane szablony i kreator. Poniższe wyniki i ograniczenia są historycznym raportem dostarczenia z 23.12; nie opisują braków obecnego produktu. Odmowa odbioru i PR #35 pozostają historią, a rekomendacja audytu wymaga decyzji właściciela. Bez implementacji poprawek.
Kontrakt v1.0 zaakceptowany w rozmowie. [Karta Trello](https://trello.com/c/yKME5EPs).
Gałąź `ms-03-03-page-engine`, [PR #33](https://github.com/mdziam78/multisport-wix/pull/33).
Projekt dokumentacji #32 zastąpiony implementacją, bez zmiany zaakceptowanego zakresu.
Uzupełnienie narzędzia testowego, wyników i zgodności konwersji liczb SQL: [PR #34](https://github.com/mdziam78/multisport-wix/pull/34). Kod aplikacji Next.js pozostaje bez zmian względem wdrożonego #33.

## Wyniki końcowe i adresy odbioru

- [Katalog silnika — pełny dokument](https://multisport-wix-preview.mdziam.workers.dev/page-engine?example=full), dostępne także minimum, diagnostyka, legacy i tekst ze znacznikami.
- [Prywatny draft](https://multisport-wix-preview.mdziam.workers.dev/app/podglad?source=draft) i [aktualna publikacja](https://multisport-wix-preview.mdziam.workers.dev/app/podglad?source=published), wyłącznie po zalogowaniu. Test pozostawia oznaczony draft i wycofaną publikację, więc drugi ekran prawidłowo pokazuje „Brak publikacji”.

| Środowisko / kontrola | Wynik |
| --- | --- |
| LOCAL i izolowane CI: walidacja strony + struktury | 64 + 3 testy PASS |
| Izolowany Supabase: rzeczywisty signup/e-mail/PKCE i zwykłe sesje A/B/anon | 9 grup API PASS |
| Izolowany Supabase: ten sam korpus przez surowe RPC draft/publish | 63 przypadki PASS, odmowy bez zmiany stanu |
| Izolowany Next z prawdziwymi sesjami | brak strony bez skutków GET + 10 kontroli prywatnego cyklu PASS |
| Izolowany SQL/pgTAP, jawnie role/claims oraz zgodność zapisu liczbowego JSON | 27 PASS |
| LOCAL/CI Playwright | 8 silnik + 8 landing + 21 Auth PASS; oddzielne właściwe tryby środowiska |
| Next/typecheck/lint/OpenNext/Wrangler dry-run | PASS |
| Rzeczywisty Worker PREVIEW: deploy, SHA, Access/noindex i Playwright | SUCCESS, 8/8 hostowanych testów silnika |
| Hostowany Supabase: dwa potwierdzone konta A/B i anon | 10 grup PASS, w tym legacy odmowa publikacji/restore |
| Hostowany Supabase: wspólny korpus przez surowe RPC | 63 przypadki PASS |
| LOCAL Next z rzeczywistymi sesjami hostowanych kont | legacy diagnostyka oraz 10 kontroli prywatnego cyklu PASS |
| Rzeczywisty Chrome na PREVIEW, istniejąca sesja właściciela | działający draft, przejście do „Brak publikacji” bez fallbacku i powrót do draftu; pełny katalog widoczny |

Hostowany test wykonano 23.12.2026 od 11:29:07 do 11:29:54 UTC przez zwykły signInWithPassword. Wynik `.cloudflare/sites-preview-result.json`: contract MS-03-03, status passed, count 10, corpusCount 63, privateBrowserChecks 10. Użyto natywnego okna z maskowanymi hasłami wpisanymi przez właściciela; agent nie otrzymał haseł. Raport odróżnia hostowane API, LOCAL Next z hostowanymi sesjami oraz bezpośrednio oglądany Worker w Chrome — nie utożsamia tych środowisk.

Końcowy agregat hosta: 2 strony / 2 różnych właścicieli / 2 drafty / 22 snapshoty, 0 aktywnych publikacji i 0 błędnych wskaźników. Zachowane wszystkie 4 wcześniejsze snapshoty. Agregat nie zastępuje testu izolacji zwykłych sesji.

## Rezultat i granice

Wydzielony `src/page-engine`: kanoniczny schemat, walidator, manifest mediów, typy, renderer React i diagnostyka. Next.js udostępnia `/page-engine` (tylko LOCAL/PREVIEW) i prywatny `/app/podglad?source=draft|published`. GET nie zapisuje ani nie tworzy danych. Publikacja nigdy nie używa draftu jako fallbacku. Renderer nie zna Auth, bazy, cookies ani prywatnych identyfikatorów; adapter serwerowy korzysta z istniejącego modułu sites.

To referencyjny renderer techniczny, nie POWER/BALANCE/ELITE ani komercyjna publikacja firmy. Bez kreatora, przycisków zapisu/publikacji, leadów, płatności, uploads/R2, adresacji klientów i produkcji. Landing, jego komponenty, CSS, layout, zasoby oraz współdzielone tokeny pozostają bez zmian. Style silnika są lokalnym modułem CSS korzystającym z odebranych tokenów ENERGY.

## Dokument, generowanie i media

`src/page-engine/schema.mjs` jest kanoniczną definicją JSON Schema Draft 7. Koperta przechowywania nadal `format_version=1`; biznesowy payload ma `schemaVersion:1`. Schemat publikacji wymaga business.name/summary, 1–6 services z nazwą/opisem, hero, kontaktu i appearance. `about`, logo, pricing i gallery są opcjonalne. Cennik: serviceIndex wskazuje indeks istniejącej usługi, najwyżej jedna cena na usługę, całkowite grosze i PLN. Wygląd: tylko `reference`/`energy`.

Draft wyprowadzany z tego samego schematu dopuszcza brak pól i puste listy, ale odrzuca błędne podane wartości, klucze, wersje i limity. Początkowe `{}` jest poprawnym draftem, nie publikacją. Nie ma coercion, usuwania pól, cichego obcinania ani wypełniania braków fikcyjną treścią. Wynik draftu nie jest typowany jako kompletny dokument do renderowania. Dwie uzupełniające reguły relacyjne cen (istniejąca usługa/unikalność) są sprawdzane w JS i SQL oraz wspólnym korpusie. Jawny zbiór znaków białych usuwa różnice semantyki `\s` JS/Rust.

Ajv 8.20.0 jest przypiętą zależnością developerską. `node scripts/generate-page-validation.mjs` tworzy sprawdzany w Git `validators.mjs`; `--check` wykrywa nieaktualny wynik. Runtime nie zawiera Ajv, eval ani `new Function`. Długość Unicode liczona w punktach kodowych. Generowanie `--sql` daje roboczą definicję page_schema do nowej migracji; test porównuje dokładnie schemat osadzony w SQL z kanonicznym źródłem. Zastosowanych migracji nie regenerować i nie edytować.

Manifest v1 dopuszcza tylko `demo-gym-v1`, mapowany na lokalne `/page-engine-media/gym.jpg`, 1200×800. Ten sam manifest ogranicza enum w schemacie i resolver renderera. Nie ma dowolnych URL/ścieżek mediów lub pobierania plików przez serwer. Zdjęcie i licencja w `public/page-engine-media/LICENSE.md`; otoczenie przykładów wyraźnie oznacza materiał demonstracyjny. Brak kopiowania zasobów landing i brak zdjęć klientów. Rozszerzenie manifestu na media właścicieli wymaga następnego zaakceptowanego kontraktu.

Wymagane treści zgodnie z kontraktem, bez wymyślonych opinii/certyfikatów/statystyk. Kolejność: Hero, O mnie/nas, Oferta, Cennik, Galeria, Kontakt. Puste opcjonalne sekcje znikają. Tekst renderowany przez escaping React, bez HTML/Markdown/iframe. E-mail kodowany w mailto, telefon normalizowany do tel. Strona kontaktowa wyłącznie w konserwatywnym podzbiorze HTTPS bez userinfo, białych znaków, backslash i schematów wykonywalnych; serwer jej nie pobiera. Zewnętrzny link ma noopener/noreferrer.

## Baza i kompatybilność

Nowa addytywna migracja `20261223111400_page_document_validation.sql` instaluje dostępny na hoście `pg_jsonschema` 0.3.3 w extensions i dodaje prywatne invoker funkcje `page_schema`, `page_valid`, `guard_page_document`. Brak nowej tabeli lub RPC publicznego. Minimalny EXECUTE dla istniejącego ms_site_owner i USAGE extensions, bez nowych grantów DML. Funkcje mają pusty search_path. Definer publish zachowuje dotychczasowego ograniczonego właściciela; czasowe SET na migrację cofane. Plik utworzony przez CLI migration new, po zastosowaniu MCP nazwa wersji dopasowana do autorytatywnej historii hosta bez zmiany treści SQL.

Hostowana migracja zastosowana po pełnym pozytywnym CI dla `6c92eec453ecd1a599baf3538becbb1b532acd18`. Kontrola przed/po: nadal 2 strony, 2 drafty, 4 snapshoty, 0 aktywnych publikacji; bez modyfikacji zastanych treści. `{}`: draft true/published false; legacy publish false. Wszyscy właściciele definerów pozostają ms_site_owner/ms_site_reader. Advisors: brak uwag wydajności i brak nowego ostrzeżenia bezpieczeństwa; jedyne ostrzeżenie Auth Leaked Password Protection było zastane w MS-03-02, poza zakresem.

Końcowy przegląd wykazał błąd konwersji matematycznie całkowitego `serviceIndex:0.0`: kanoniczny JSON Schema dopuszcza tę reprezentację, ale bezpośredni cast tekstu do integer zgłaszał 22P02. Osobna addytywna migracja `20261223113753_page_numeric_service_reference.sql` po sprawdzeniu schematu konwertuje wartość przez numeric do integer; ograniczenie 0–5 oraz odmowa wartości ułamkowych pozostają w schemacie. Nie edytowano zastosowanej migracji. Dodany test pgTAP odtwarza dokładnie leksykalny zapis 0.0 w JSONB. [Pełne izolowane CI z 27 pgTAP, korpusem i rzeczywistymi sesjami](https://github.com/mdziam78/multisport-wix/actions/runs/51322320796) — SUCCESS; [build/OpenNext](https://github.com/mdziam78/multisport-wix/actions/runs/51322320782) — SUCCESS. Po zastosowaniu na hoście: walidator 0.0=true, 0.5=false, nadal 22 snapshoty/0 aktywnych. To kontrola poprawności funkcji, nie dodatkowy dowód izolacji; macierz hostowanych sesji wykonano wcześniej na tym samym modelu/RLS i schemacie. Granty, Auth, API i dane pozostały bez zmian.

Walidacja przed zapisem draftu, utworzeniem snapshotu i ustawieniem aktywnego wskaźnika. `publish` dodatkowo sprawdza aktualny draft pod istniejącą blokadą przed idempotentnym ponowieniem. Brakujący lub obcy snapshot nadal odrzuca istniejący złożony FK; walidacja nie zastępuje relacji. RLS/FORCE RLS, kwalifikacja tożsamości, rewizje, blokady, idempotencja, paginacja i niezmienność publikacji pozostają z MS-03-02. Żaden test API nie używa service_role.

Stare drafty i snapshoty nie są przepisywane ani kasowane. Historia pozostaje odczytywalna przez właściciela. Legacy treści nie są dokumentami biznesowymi: renderer pokazuje diagnostykę, ponowna publikacja i przywrócenie legacy są odrzucane bez zmiany stanu. Jawne zapisanie przez właściciela nowego poprawnego draftu jest możliwe.

## Testy i odtworzenie

LOCAL: `node scripts/generate-page-validation.mjs --check`; `node --experimental-strip-types --test tests/page-validation.test.mjs tests/sites-validation.test.mjs`; `npm run typecheck`; `npm run lint`; `APP_ENV=preview npm run build`; serwer Next i Playwright silnika/landing. Po korekcie kontrastu lokalnie 16/16 Playwright PASS. Końcowy korpus: 63 przypadki oraz test zgodności SQL/manifestu, łącznie 64 testy silnika; 3 wcześniejsze testy strukturalne. Wszystkie 67 PASS.

CI dla końcowego HEAD implementacji `de7085af807600ad2b8704197246b94927b49241`: [baza/RLS/API i prywatny browser](https://github.com/mdziam78/multisport-wix/actions/runs/51318747063), [renderer UI](https://github.com/mdziam78/multisport-wix/actions/runs/51318746883), [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51318746840), [landing](https://github.com/mdziam78/multisport-wix/actions/runs/51318746792), [build/OpenNext/dry-run](https://github.com/mdziam78/multisport-wix/actions/runs/51318746916) — wszystkie SUCCESS. LOCAL dodatkowo 21/21 Auth PASS; katalog poza trybem development/PREVIEW rzeczywiście zwraca 404.

PR #33 scalony jako `d202c2db7103fb40d55ab32d6a605d5568c85473`. [Rzeczywisty deploy i weryfikacja Workera](https://github.com/mdziam78/multisport-wix/actions/runs/51319353696) — SUCCESS: dokładny SHA, Access/noindex, istniejące Auth/RPC oraz 8/8 hostowanych Playwright (renderer minimum/full w 360/768/1440, diagnostyka/legacy/XSS i odmowa prywatnego podglądu bez sesji). Nie jest to wynik lokalnego serwera przedstawiony jako hostowany.

Izolowane CI `Sites data and RLS` odtwarza migracje z Git, rzeczywiste signup i e-mail Mailpit, PKCE A/B, zwykłe sesje i anon. Sprawdza 9 grup cyklu/izolacji i wspólny korpus przez surowe RPC, a potem 27 dodatkowych pgTAP (jawnie SQL role/claims i poprawność liczb JSON, nie zastępstwo rzeczywistego Auth). Nowy Next startuje z lokalnym Supabase; Playwright dostaje przez oficjalny adapter SSR rzeczywiste sesje, bez fałszywych tokenów i bez storageState/trace. Sprawdza brak strony bez skutków GET, niekompletny draft, publikację/odświeżenie, niezależną zmianę draftu, konto B, wycofanie i no-store.

`Page engine UI` uruchamia rzeczywisty Next z APP_ENV=preview: 8 testów silnika oraz 8 regresji landing, szerokości 360/768/1440, axe i klawiatura. Auth ma osobny istniejący workflow LOCAL (21 testów); lokalny Origin nie jest akceptowany w trybie PREVIEW. `PREVIEW` wykonuje build/typecheck/lint/OpenNext/dry-run, deploy/verify SHA/Access/noindex, a na rzeczywistym hoście 8 testów silnika z istniejącą konfiguracją Access. Nagłówki Access są dodawane tylko dla dokładnego origin PREVIEW, trace wyłączone.

Hostowany test dwóch kont: Windows `pwsh -STA -File tests/sites-preview-dialog.ps1` lub terminal `node tests/sites-preview.mjs`, wyłącznie kontrolowane konta syntetyczne. Po zgłoszeniu przez właściciela problemu poprawiania tekstu w terminalu dodano natywny dialog Windows z normalną edycją, maskowanymi hasłami, zgodą na test i możliwością ponowienia. Dane przechodzą wyłącznie anonimowym lokalnym pipe do procesu testowego; bez pliku, zmiennych środowiska, argumentów, schowka lub echo. Nie dodano formularza ani endpointu poświadczeń do aplikacji.

Skrypt nie nadpisuje niemarkowanych danych; sprawdza legacy, cykl/RLS i korpus na dedykowanym hostowanym Supabase. Prywatny Playwright w tym skrypcie używa LOCAL Next z rzeczywistymi hostowanymi sesjami — nie należy przedstawiać go jako testu UI hostowanego Workera. Bezpieczny zbiorczy wynik w ignorowanym `.cloudflare/sites-preview-result.json`; bez adresów kont, haseł, tokenów i payloadów. Rzeczywisty prywatny ekran hosta sprawdzono dodatkowo w dozwolonej sesji Chrome właściciela. Wyniki końcowe powyżej.

## Nieudane próby i poprawki

- Pierwszy CI generatora: ENOENT dla zbędnego pliku w .cloudflare na czystym checkout. Usunięto zapis zbędnego artefaktu; check pozostaje kontrolą wygenerowanego kodu.
- Pierwszy UI: axe wykrył kontrast zielonego tekstu na jasnym tle i jasnego tekstu na zielonym CTA. Poprawiono lokalne role kolorów na istniejący ring/foreground, bez zmian globalnego CSS lub asercji axe.
- Dwa testy Auth uruchomione błędnie w APP_ENV=preview z localhost naruszały zamknięty Origin/callback. Zachowano ochronę i testy; Auth wrócił do własnego workflow LOCAL, katalog ma osobny workflow PREVIEW.
- Dodatkowy guard początkowo przechwytywał obcy wskaźnik przed złożonym FK, dając inną kategorię błędu. Brak pasującego snapshotu oddano istniejącemu FK; test nadal wymaga 23503, bez osłabienia asercji.
- Początkowa próba lokalnej automatyzacji w sandbox nie uruchomiła poprawnie Chromium/połączenia z serwerem. Serwer i przeglądarkę uruchomiono w zgodnym kontekście z TEMP w repo; właściwy przebieg 16/16 PASS.
- Pierwsza próba testu kont hosta anulowana przez wpisanie innego tekstu niż TEST, następna zakończona normalnym Auth `invalid_credentials`, bez obchodzenia uwierzytelnienia. Na problem edycji terminala przygotowano natywny dialog. Te próby nie są przedstawiane jako wyniki PASS.
- Poprawka leksykalnej reprezentacji całkowitej liczby JSON opisana w części bazodanowej; potwierdzony wcześniejszy błąd 22P02 i poprawny wynik po osobnej migracji, bez zmiany asercji lub uprawnień.

## Wycofanie i dalszy odbiór

Kod można wycofać do poprzedniego bezpiecznego renderera/wyłączyć trasy podglądu; nie usuwać historii, danych lub migracji. Walidacja SQL ma pozostać aktywna nawet przy rollbacku aplikacji. Jeśli starszy klient nie spełnia schematu, operacja ma być odrzucona; naprawić klienta, nie otwierać niezwalidowanej publikacji. Nie odinstalowywać pg_jsonschema przy zależnych funkcjach i nie przywracać starego publish bez walidacji.

Aplikacja przedstawiona właścicielowi na rzeczywistym PREVIEW, obie karty Chrome pozostawione do odbioru. Bez ACCEPTANCE.md i statusu „Odebrane” przed decyzją właściciela. Kolejny kontrakt nie jest rozpoczęty. W stosunku do bazy `de762c5` diff chronionych plików landing, strony głównej, globalnego CSS i zasobów landing jest pusty.

Dokumentacja sprawdzona przy realizacji: [Supabase pg_jsonschema](https://supabase.com/docs/guides/database/extensions/pg_jsonschema), [changelog](https://supabase.com/changelog), [Ajv standalone](https://ajv.js.org/standalone.html), [Next data security](https://nextjs.org/docs/app/guides/data-security), [OpenNext Cloudflare](https://opennext.js.org/cloudflare), [Playwright assertions](https://playwright.dev/docs/test-assertions).


## Decyzja właściciela 29.12.2026 — MS-07-D09 C
MS-03-03 odebrany technicznie w aktualnym zakresie, z zachowaniem wszystkich ograniczeń raportu i legacy reference/energy. Zob. [ACCEPTANCE.md](ACCEPTANCE.md) i [aktualny audyt](REVIEW.md). Wcześniejsze statusy w raporcie pozostają historią. Brakujące aktualne hostowane A/B/anon z mediami obowiązkowe w MS-07-01. Nie dopisano PASS, bez nowych testów, kodu lub wdrożenia.
