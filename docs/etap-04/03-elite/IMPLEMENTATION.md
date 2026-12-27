# MS-04-03 — realizacja ELITE v1.0

Data realizacji: 24.12.2026; raport uzupełniony 27.12.2026. Wykonawca: Codex. Status aktualny: ODEBRANE przez właściciela — [decyzja i granice odbioru](ACCEPTANCE.md).

Właściciel wyraźnie oświadczył: „Odbieram ELITE, sprawdziłem i działa zgodnie z oczekiwaniami”. Poniższe opisy przekazania „do odbioru” i rozróżnienia wcześniejszego testu ręcznego pozostają historycznym zapisem weryfikacji. Formalny odbiór zapisano osobno; nie zmienia on wyników ani ograniczeń testów. Automat prywatnego hostowanego UI nadal NIE ma PASS. PR #40 scalono jako `a0442c2`; zapis odbioru nie zmienia wdrożonego kodu.
[Kontrakt](CONTRACT.md) zatwierdzony przez właściciela w rozmowie. [Karta Trello](https://trello.com/c/DHs11K54).
Gałąź `ms-04-03-elite` od aktualnego `origin/main` `add00861a7acba14474ecfee7c29f4bce51c1ecc`.
Brakujące dokumenty: odbiór BALANCE `63e7b88` włączony jako `69dc9ad`, kontrakt ELITE `747dbc1` jako `57d4648`. Nie powielano istniejącego kodu POWER/BALANCE. Zakres ich odbiorów i ograniczenia dowodów pozostają zgodne z ACCEPTANCE.md.

## Renderer i integracja

ELITE ma osobny renderer i lokalne tokeny `--elite-*`: głębokie ciemne powierzchnie, centralne typograficzne Hero z szerokim zdjęciem poniżej, cienkie obramowania, dwukolumnową ofertę i centralny kontakt. Dane firmy, opisy, oferta, ceny i media pochodzą ze wspólnego dokumentu oraz dotychczasowego zaufanego resolvera. Brak sztywnych danych firmy, opinii, statystyk, formularza udającego wysłanie i automatycznej zmiany zdjęcia.

Palety: Złoto `gold` (#d4b77a), Błękit `sky` (#79b5e0), Bordo `burgundy` (#a44962), Szmaragd `emerald` (#397d66), Kość słoniowa `ivory` (#eee7d7). Domyślna Złoto. Akcent, tekst na akcencie i fokus pochodzą wyłącznie z zaufanego katalogu; jaśniejsze highlight służą tekstom i fokusowi na ciemnych powierzchniach. ELITE dostępny bez warunków planu; nie dodano systemu planów lub płatności.

Rozszerzono istniejący katalog, union dokumentu, wybór PageRenderer i kontrolki dashboardu. Przełączenie POWER/BALANCE/ELITE zmienia tylko niezapisany formularz i ustawia Limonkę/Szałwię/Złoto. Dopiero istniejąca Server Action zapisuje appearance własnego draftu, nadal requireIdentity, Origin, zamknięte pola, oczekiwana rewizja i RPC/CAS/RLS. Nie zmieniano jej kodu. Miniatura i pełny podgląd odczytują zapis przez wspólny renderer. GET nie tworzy strony. Brak automatycznej publikacji.

Nie modyfikowano rendererów, CSS i definicji dziesięciu palet POWER/BALANCE ani komponentów/stylów/zasobów landing. Dotychczasowy referencyjny renderer pozostaje dla starszych dokumentów. Nawigacja nadal Moja strona oraz Kontakty z witryny; brak rozszerzeń kreatora, uploadów, adresacji/QR, kontaktów, planów/płatności, statystyk lub AI.

## Model i migracja

`format_version=1` i `schemaVersion:1` bez zmian. Kanoniczny JSON Schema dopuszcza wyłącznie legalne pary ELITE; reference/energy oraz dziesięć odebranych palet pozostają bez zmian. Niepełne drafty zachowane. Standalone validators i nowa migracja używają tego samego schematu; istniejących zastosowanych migracji nie edytowano.

CLI wygenerowało `20261224095742_elite_appearance.sql`, zastępującą wyłącznie prywatną page_schema (invoker/immutable), bez DML, nowych RPC, grantów lub zmian RLS. Migrację zastosowano na dedykowanym PREVIEW dopiero po wszystkich 5 pozytywnych CI dla c5ada9f i LOCAL typecheck/lint/Next/OpenNext/dry-run/UI. Host nadał wersję `20261224101940`; plik Git uzgodniono bez zmiany SQL. Przed i po: 2 strony/2 drafty/22 snapshoty/0 aktywnych i RLS/FORCE RLS trzech tabel. Własność page_schema/page_valid (postgres, invoker) i save_draft (ms_site_owner, definer) zachowana. ELITE/ivory true, ELITE/lime false, POWER/blue, BALANCE/sage i reference/energy true. Advisors: tylko zastane Leaked Password Protection, bez nowej uwagi. Metadane admina nie są dowodem izolacji zwykłych sesji.

## Kontrole — wynik przekazania do odbioru

| Środowisko | Wynik |
| --- | --- |
| LOCAL walidacja aplikacji i argumentów | 152 PASS |
| LOCAL typecheck i lint | exit 0 |
| LOCAL UI | 98 PASS: 33 ELITE, 33 BALANCE, 16 POWER, 8 renderer i 8 landing; zrzuty ELITE desktop/mobile obejrzane |
| LOCAL Next/OpenNext/dry-run | exit 0; katalogi trzech szablonów poza LOCAL/PREVIEW zwracają 404 |
| Izolowane CI, zwykłe A/B/anon | wszystkie 5 kontroli 5ea69c3 i c5ada9f SUCCESS; szczegóły poniżej |
| Hostowane API | 29 grup PASS; zwykłe potwierdzone A/B/anon, wynik drugiej próby 24.12.2026 |
| Hostowany katalog / dokładny SHA | c5ada9f3c6444ab94f9720d7080dceab3777c472; deploy/verify/90 UI PASS |
| Prywatne hostowane UI — automat | NIE PASS: zatrzymany przy normalnym logowaniu Cloudflare Access, przed kontrolami UI |
| Prywatne hostowane UI — ręcznie | właściciel potwierdził 27.12.2026 działanie pięciu palet, zapisu/odświeżenia, miniatury, pełnego podglądu i cyklu POWER→ELITE→BALANCE→POWER; osobne od formalnego odbioru |

Korpus wspólny obejmuje wszystkie pięć legalnych ELITE, nielegalne pary między wszystkimi katalogami, nieznane identyfikatory, CSS i częściowe appearance. Testy UI: pięć palet ×360/768/1440×full/minimal, axe WCAG A/AA, klawiatura/fokus i overflow; porównanie tych samych pól treści i mediów w trzech różnych layoutach. Formularze z rzeczywistymi potwierdzonymi sesjami sprawdzają POWER→ELITE→BALANCE→POWER, wszystkie kierunki domyślnych bez zapisu, pięć zapisów/odświeżeń/miniatur/full preview, niezmienność treści, historii i aktywnego snapshotu, konflikt, niedozwolone pola/pary i Origin. Snapshot ELITE po jawnej operacji istniejącego API zachowuje wygląd po dalszych zmianach draftu. Test publikacji wykonuje się wyłącznie w izolowanym CI.

Pierwszy CI b3f2866: build/Auth/model/RLS i 98 UI SUCCESS; dashboard wykonał 26 regresji, 11 formularzy POWER i 14 API POWER, ale zatrzymał się na pierwszej strzałce wyboru BALANCE (oczekiwano balance, pozostało power). Nie oznaczono pełnego przebiegu PASS. W teście BALANCE i ELITE dodano wcześniejszy rzeczywisty wybór Niebieskiego i oczekiwanie na komunikat niezapisanych ustawień jako dowód obsłużonego zdarzenia formularza przed użyciem klawiatury. Strzałki i asercje resetu palety/braku zapisu zachowane; bez zmian zabezpieczeń lub odebranych rendererów. Ponowienie opisano poniżej.

Ponowny CI 5ea69c3: wszystkie 5 SUCCESS — [build](https://github.com/mdziam78/multisport-wix/actions/runs/51562925326), [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51562925357), [UI](https://github.com/mdziam78/multisport-wix/actions/runs/51562925347), [dashboard](https://github.com/mdziam78/multisport-wix/actions/runs/51562925470), [model/RLS](https://github.com/mdziam78/multisport-wix/actions/runs/51562925396). Wyniki: 98 UI i 21 Auth; 152 walidacje, 148 wspólnych przypadków RPC draft/publish, 9 grup modelu, 27 pgTAP; 4 testy logiki i 26 regresji dashboardu, POWER 11 formularzy/14 API, BALANCE 18 formularzy/18 API, ELITE 25 formularzy/29 API. Nie zmieniano kodu aplikacji dla poprawienia testu klawiatury.

Wszystkie 5 CI dla **c5ada9f3c6444ab94f9720d7080dceab3777c472** również SUCCESS: [build](https://github.com/mdziam78/multisport-wix/actions/runs/51563764926), [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51563764794), [UI](https://github.com/mdziam78/multisport-wix/actions/runs/51563764820), [dashboard](https://github.com/mdziam78/multisport-wix/actions/runs/51563764839), [model/RLS](https://github.com/mdziam78/multisport-wix/actions/runs/51563765016). Po ich zakończeniu zastosowano migrację i uruchomiono istniejący [deploy/verify PREVIEW](https://github.com/mdziam78/multisport-wix/actions/runs/51564394716) z dokładnie tego SHA. Późniejsze uzgodnienie nazwy migracji i raportu nie zmienia kodu aplikacji lub zleconego wdrożenia.

Przygotowano `node --experimental-strip-types tests/power-preview.mjs --elite --browser`: zwykłe hostowane A/B/anon API, następnie nowa, odrębna przeglądarka Playwright z normalnym ręcznym logowaniem Cloudflare Access. Aplikacyjna sesja A pochodzi z rzeczywistego signInWithPassword i oficjalnego adaptera SSR, jak w CI; bez tworzenia tokenów, profilu osobistego Chrome, eksportu Access lub zmiany ochrony. Zaplanowane kontrole prywatnego UI obejmują sześć niezapisanych przełączeń, pięć zapisów/odświeżeń/miniatur/full preview i cykl POWER→ELITE→BALANCE→POWER, axe/overflow 360/768/1440, niezmienną treść/historię/publikację i brak zmian B. Test nie publikuje/wycofuje/przywraca snapshotów. Przywraca tylko początkowy appearance przez zwykły RPC/CAS, sesje i hasła tylko w pamięci. Raport zapisuje bezpieczne wyniki API/UI osobno, bez danych, cookies, screenshotów lub trace. Wynik wykonania i ograniczenia poniżej.

Pierwsza hostowana próba 24.12.2026 10:22:26–10:31:15 UTC zakończyła się `failed`, stage `login`, przed testami API i automatycznym prywatnym UI. Nie zapisano wyniku PASS i nie odczytywano danych wpisywanych w terminalu. Helper doprecyzowano o bezpieczne etapy consent/credentials-A/B/login-A/B i zamknięte kody błędów Auth (bez wiadomości serwera, danych, haseł lub tokenów). Okno ELITE ma własny tytuł; ochrona potwierdzonych tożsamości i wszystkie asercje pozostają bez zmian.

Druga próba 24.12.2026 10:34:50–10:56:12 UTC: **hostowane API 29 grup PASS** na zwykłych potwierdzonych sesjach A/B oraz anon. Obejmują pięć palet, odczyt/zapis, nielegalne pary i pola, izolację A/B/anon, konflikty CAS i wyścig rewizji, zachowanie treści, historii i aktywnej publikacji oraz przywrócenie początkowego appearance. Cały proces ma status `failed`, ponieważ kolejny etap `private-hosted-ui:normal-access-sign-in` zatrzymał się na Cloudflare Access. Automatyczne prywatne UI nie uzyskało PASS; nie obchodzono Access i nie zmieniano zabezpieczeń.

Właściciel wykonał osobną ręczną próbę w przeglądarce i 27.12.2026 odpowiedział „Tak, wszystkie wymienione scenariusze działają” na pytanie o pięć palet ELITE, zapis i odświeżenie, miniaturę, pełny podgląd oraz POWER→ELITE→BALANCE→POWER. Jest to pozytywny wynik ręczny w tym zakresie, bez przypisywania mu automatycznych asercji axe, izolacji lub niezmienności snapshotu. Dowody tych asercji pochodzą z oddzielnie opisanych CI/API. Pytanie wyraźnie oddzielało test od formalnego odbioru; nie utworzono ACCEPTANCE.md i nie oznaczono ELITE jako Odebrane.

Wszystkie 5 kontroli ostatniego commita przed uzupełnieniem raportu, `ae59ebb6547330943d32adb7f85cc6c5de1fc54c`, SUCCESS: [build](https://github.com/mdziam78/multisport-wix/actions/runs/51566772581), [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51566772563), [UI](https://github.com/mdziam78/multisport-wix/actions/runs/51566772552), [dashboard](https://github.com/mdziam78/multisport-wix/actions/runs/51566772556), [model/RLS](https://github.com/mdziam78/multisport-wix/actions/runs/51566772538). Uzupełnienie raportu nie zmienia aplikacji.

Zastosowano skille Supabase, Cloudflare Workers best practices i Wrangler. Zweryfikowano [changelog Supabase](https://supabase.com/changelog.md), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) i [OpenNext na Workers](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/). Zachowano wersje zależności i konfigurację chronionego PREVIEW.

## Dostarczenie i rollback

[Chronione wdrożenie](https://github.com/mdziam78/multisport-wix/actions/runs/51564394716) zakończone SUCCESS 24.12.2026 o 10:23 UTC. Worker zaktualizowany o 10:21 UTC. Verify:preview potwierdził dokładny SHA **c5ada9f3c6444ab94f9720d7080dceab3777c472**, Access, HTTP/noindex, Supabase Data API i RPC. Na rzeczywistym Workerze **90 Playwright PASS**: 33 ELITE, 33 BALANCE, 16 POWER oraz 8 renderera/granicy anonimowego dostępu. To osobne od zwykłego hostowanego API i prywatnego UI. Wszystkie 5 kontroli późniejszego raportu/nazwy migracji `e76a819` także SUCCESS: build 51564582307, Auth 51564582343, UI 51564582319, dashboard 51564582333, model 51564582325. Nie zmieniono wdrożonego kodu.

Rzeczywiste adresy, dostępne przez istniejące logowanie PREVIEW:

- [Moja strona — wybór i miniatura](https://multisport-wix-preview.mdziam.workers.dev/app).
- [Pełny prywatny podgląd draftu](https://multisport-wix-preview.mdziam.workers.dev/app/podglad?source=draft).
- ELITE: [Złoto](https://multisport-wix-preview.mdziam.workers.dev/elite?palette=gold), [Błękit](https://multisport-wix-preview.mdziam.workers.dev/elite?palette=sky), [Bordo](https://multisport-wix-preview.mdziam.workers.dev/elite?palette=burgundy), [Szmaragd](https://multisport-wix-preview.mdziam.workers.dev/elite?palette=emerald), [Kość słoniowa](https://multisport-wix-preview.mdziam.workers.dev/elite?palette=ivory).
- Te same pełne/minimalne dane: `/elite`, [POWER](https://multisport-wix-preview.mdziam.workers.dev/power?palette=lime) i [BALANCE](https://multisport-wix-preview.mdziam.workers.dev/balance?palette=sage); `&example=minimal` przełącza na dokument minimalny.

Katalog `/elite?palette=gold|sky|burgundy|emerald|ivory&example=full|minimal` używa rzeczywistego renderera i oznaczonych danych syntetycznych, tylko LOCAL/PREVIEW; poza nimi 404. [PR #40](https://github.com/mdziam78/multisport-wix/pull/40) przekazany do przeglądu, karta do odbioru. Odczyt metadanych Cloudflare 27.12.2026 ponownie potwierdził `APP_ENV=preview`, `APP_GIT_SHA=c5ada9f3c6444ab94f9720d7080dceab3777c472` oraz wersję `4bca4377-74b8-42e8-b1c8-cb2765e57b50` obsługującą 100% ruchu od 24.12.2026 10:21:23 UTC. To kontrola metadanych, osobna od runtime verify i 90 UI z wdrożenia. Hostowane API 29 PASS, prywatny automat bez PASS, ręczny test właściciela pozytywny w opisanym zakresie. Osobny formalny odbiór wyglądu i działania pięciu palet przez właściciela nadal wymagany.

Rollback wyłącznie do sprawdzonej wersji obsługującej legalnie zapisane warianty lub selektywnie zmiany UI. Po legalnych zapisach ELITE zachować jego renderer, katalog, typy i addytywną walidację aplikacji/bazy; nie cofać do POWER/BALANCE-only ani nie usuwać historii lub przepisywać snapshotów. Bez zmian Access/DNS/SMTP i produkcji. MS-03-03 i cały MS-06-01 pozostają poza odbiorem. Nie rozpoczęto następnego etapu. ACCEPTANCE.md dopiero po wyraźnym odbiorze właściciela.
