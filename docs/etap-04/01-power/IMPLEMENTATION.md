# MS-04-01 — realizacja POWER v1.0

Data: 23.12.2026. Wykonawca: Codex. Status: w realizacji, bez odbioru.
[Kontrakt](CONTRACT.md) zatwierdzony przez właściciela w rozmowie. [Karta Trello](https://trello.com/c/N8WZrOVF).
Gałąź `ms-04-01-power` od `origin/main` `30cd6b389d77d3e0e26a8e186fc0767817ba6a26`.
Dokument 2fdd9b5 włączony przez cherry-pick 02f56c1; zaktualizowano wyłącznie zapis zatwierdzenia v1.0.

## Model, palety i zapis

Koperta `format_version=1` i dokument `schemaVersion:1` pozostają bez zmian. Dodano zamknięty wariant `power` z identyfikatorami `lime`, `blue`, `violet`, `coral`, `graphite` — Limonka, Niebieski, Fiolet, Koral, Grafit. `reference/energy` nadal jest poprawne. Nie przepisuje się istniejących draftów lub snapshotów. Nie są dostępne BALANCE/ELITE.

`src/page-engine/appearance.mjs` jest katalogiem palet i dostępnego szablonu. Kanoniczny schemat dopuszcza wyłącznie legalne pary; draft zachowuje obsługę niepełnych pól, również pustego appearance, ale odrzuca błędne podane identyfikatory lub własny CSS. Wygenerowane standalone validators oraz nowa migracja używają tego samego JSON Schema. Nie zmieniano zastosowanych migracji.

Nowa migracja wygenerowana CLI jako `20261223193939_power_appearance.sql`, zastosowana po zielonym izolowanym CI i przeglądzie na dedykowanym hoście. MCP nadało wersję `20261223200657`; plik przemianowano na `20261223200657_power_appearance.sql` bez zmiany SQL, aby Git odpowiadał historii bazy. Zastępuje tylko prywatną funkcję page_schema, bez DML, nowych uprawnień, triggerów lub publicznego RPC.

Po zastosowaniu: nadal 2 strony, 2 drafty, 22 snapshoty i 0 aktywnych publikacji. RLS/FORCE RLS wszystkich trzech tabel pozostały aktywne. page_schema/page_valid: postgres, invoker; save_draft: istniejący ms_site_owner/definer. Obsługiwane reference/energy i power/blue true, nieprawidłowe power/energy false. Ta kontrola admina potwierdza funkcjonalność i strukturę, nie zastępuje zwykłych sesji A/B/anon. Advisors przed i po: wyłącznie zastane Auth Leaked Password Protection, bez nowej uwagi.

Formularz w Mojej stronie ma tylko dostępny POWER i pięć palet. Aktualny zapis opisany osobno od niezapisanych ustawień. Wariant referencyjny nie zmienia się przy GET. Przycisk Zapisz wygląd wywołuje Server Action z requireIdentity, Origin, zamkniętymi polami i oczekiwaną rewizją. Właściciel i strona pochodzą z aktualnej sesji/RPC, nie z formularza. Dane są odczytywane z własnego draftu, zmieniane wyłącznie pole appearance, a istniejący site_save_draft wykonuje CAS i RLS. Brak strony nie powoduje create. Konflikt nie nadpisuje nowszej edycji.

Po zapisie rewalidowane są /app, miniatura i pełny podgląd; klucz iframe oparty o rewizję wymusza odczyt nowego zapisu. Nie jest wywoływane site_publish. Treść, media, właściciel, historia i aktywna publikacja pozostają bez zmian. Bezpośrednie RPC nadal odrzuca nieznane pary i obce strony.

## Renderer i zakres UI

POWER ma własny korzeń i tokeny `--power-*`, lokalny moduł CSS, Manrope, ciemny Hero/Contact i kontrastowe jasne sekcje. Dane firmy/oferty/zdjęć/kontaktu pochodzą z dokumentu, bez fikcyjnej działalności wpisanej w komponent. Sekcje opcjonalne pomijane, media tylko z istniejącego legalnego manifestu. Bez uploadów, zewnętrznego pobierania lub kopiowania zasobów landing.

Ten sam PageRenderer wybiera renderer zgodnie z zapisanym appearance; używają go miniatura i pełny podgląd draftu/publikacji. Stary renderer referencyjny pozostaje dostępny dla dawnych dokumentów. Rejestr katalogu oddziela identyfikatory od pól biznesowych.

Katalog `/power?palette=lime|blue|violet|coral|graphite` dostępny wyłącznie LOCAL/PREVIEW, z jawnym oznaczeniem danych syntetycznych. Domyślna Limonka, wariant full/minimal. Katalog nie zapisuje danych i nie jest publiczną stroną firmy. Jego dostępność oraz wygląd wymagają testów i odbioru właściciela.

## Weryfikacja — stan bieżący

| Środowisko / kontrola | Wynik |
| --- | --- |
| LOCAL generator --check i kanoniczny korpus aplikacji | 83 testy strony + 3 modelu argumentów PASS |
| LOCAL typecheck i lint | exit 0 |
| LOCAL Next/OpenNext build i dry-run | exit 0 |
| Izolowany CI: wspólny korpus przez zwykłe RPC, model/RLS, dashboard i Auth | wszystkie 5 CI dla 24251bf SUCCESS; szczegóły poniżej |
| LOCAL Playwright: POWER + renderer + landing | 32 PASS: 16 POWER, 8 renderer, 8 landing; zrzuty desktop/mobile obejrzane |
| Hostowana migracja i zwykłe API A/B/anon | migracja sprawdzona; 14 kontroli zwykłych hostowanych sesji PASS |
| Hostowany Worker PREVIEW/SHA i POWER | niewdrożone |

Nowe testy UI zapisują rzeczywiste formularze Next z faktycznymi potwierdzonymi sesjami, sprawdzają niezapisane ustawienia, pięć zapisów/odświeżeń/miniatur/full preview, konflikt dwóch kart, odrzucenie owner_id i obcego Origin, a także niezmienność treści i aktywnego snapshotu. API obejmuje pięć palet, nieprawidłowe identyfikatory, sesje A/B/anon, konflikt i współbieżność; zachowuje historię i przywraca tylko początkowy wygląd.

Pierwszy CI 8e9e6c6: pozytywne Auth, renderer/POWER/landing i PREVIEW build; dashboard wykonał 26 dotychczasowych kontroli i cykl zapisu POWER, ale test obcego Origin otrzymał status 200 zamiast wymaganego 500. Nie uznano całego przebiegu za PASS. Zmieniono wyłącznie sposób wysłania testowego żądania: rzeczywisty native multipart POST z prawdziwymi cookies B i frameworkowymi polami akcji zamiast intercepcji fetch w przeglądarce. Asercje odmowy i braku zmiany stanu zachowane. Ochrony aplikacji/Next nie zmieniono. Ponowny wynik oczekiwany.

Ponowny CI 24251bf: [dashboard i POWER](https://github.com/mdziam78/multisport-wix/actions/runs/51426037673) — 4 testy logiki, 26 regresji dashboardu, brak strony bez zapisu, 11 kontroli rzeczywistych formularzy POWER, 14 kontroli API A/B/anon; [model/baza](https://github.com/mdziam78/multisport-wix/actions/runs/51426037721) — 86 testów aplikacji, 82 wspólne przypadki RPC draft/publish, 9 grup modelu, 27 pgTAP; [UI](https://github.com/mdziam78/multisport-wix/actions/runs/51426037667) — 32 PASS; [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51426037564) — 21 PASS; [PREVIEW build](https://github.com/mdziam78/multisport-wix/actions/runs/51426037595) — SUCCESS. Kontrola obcego Origin otrzymała wymagane 500 i brak zmian obu kont. LOCAL dodatkowo 16/16 POWER PASS po sprawdzeniu ukrycia skip linku i uporządkowaniu zrzutów. Nie osłabiano asercji.

Do hostowanego testu API przygotowano `pwsh -STA -File tests/sites-preview-dialog.ps1 -Suite power`: dwie kontrolowane syntetyczne tożsamości, hasła w natywnych maskowanych polach, anonimowy pipe i pamięć procesu, bez chat/Git/logów. Tryb domyślny starego helpera zachowany; to rozszerzenie narzędzia dla POWER, nie realizacja planu poprawek MS-03-03. Skrypt hosta nie deklaruje prywatnych testów przeglądarki, jeśli wykonuje tylko API.

Lokalne uruchomienie dialogu nie powiodło się: PowerShell 7 nie jest dostępny, a Windows PowerShell blokuje wykonywanie plików .ps1 (efektywna domyślna polityka Restricted, zakresy bez jawnych ustawień). Nie zmieniano ExecutionPolicy ani nie używano Bypass, stdin/Invoke-Expression lub innego wykonania zablokowanego pliku. Niezacommitowane próby zgodności helpera z PowerShell 5 wycofano. Alternatywny standardowy interaktywny test `node --experimental-strip-types tests/power-preview.mjs` nie wykonuje .ps1; hasła maskowane, tylko w pamięci, Ctrl+U czyści pole. Właściciel otrzymał pytanie o dostępność tej ścieżki wprowadzenia danych. Do jej wykonania test hostowanych A/B/anon nie ma wyniku PASS.

Skille Supabase i Cloudflare Workers/Wrangler stosowane zgodnie z istniejącą konfiguracją. Sprawdzono aktualny changelog Supabase i RLS. Nie podnoszono wersji zależności, nie pobierano klucza service_role/secret Supabase.

Właściciel wybrał normalny terminal Node. Hostowany test wykonał się 23.12.2026 20:15:09–20:15:49 UTC: `.cloudflare/power-preview-result.json`, contract MS-04-01, status passed, count 14. Zwykłe signInWithPassword dwóch różnych potwierdzonych kont i anon, bez service_role. Pięć palet zapisanych/odczytanych; nieznane pary i obce konto/anon odrzucone; konflikt i równoległy CAS sprawdzone. Początkowy wygląd przywrócony, treść i historia/aktywny snapshot bez zmian. Po teście nadal 2 strony/2 drafty/22 snapshoty/0 aktywnych. To wynik hostowanego Supabase API, nie UI hostowanego Workera.

CI 9fb9fd8: pozytywne Auth, page-ui, PREVIEW build i sites-data, ale izolowany stack dashboardu nie wystartował, przed testami przeglądarki. Nie uznano tego przebiegu za PASS. Dodano taką samą filtrowaną diagnostykę startu jak w istniejącym CI modelu (bez kluczy, tokenów i connection strings); ponowny wynik oczekiwany. Nie usunięto testu klawiatury ani żadnej kontroli bezpieczeństwa.

## Granice i wycofanie

Landing (komponenty, CSS, układ i wszystkie zasoby) bez zmian. Status MS-03-03 i pełnego MS-06-01 bez zmian. Nadal brak kreatora/edycji treści, mediów właściciela, publicznej adresacji/QR, kontaktów, planów/płatności i wizyt. Nie rozpoczęto tych funkcji ani kolejnego kontraktu. ACCEPTANCE.md dopiero po wyraźnym odbiorze.

Rollback aplikacji przez revert własnego PR, bez usuwania danych i historii. Po zapisaniu POWER nie cofać schematu do reference-only, gdyż unieważniłoby to legalne dokumenty. Przywrócenie UI nie usuwa addytywnej obsługi schematu. Nie wdrażano produkcji, nie zmieniano Access/DNS/SMTP i nie dodawano sekretów.
