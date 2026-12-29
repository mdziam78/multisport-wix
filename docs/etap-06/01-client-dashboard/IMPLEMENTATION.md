# MS-06-01 — realizacja pulpitu klienta v1.0

Data realizacji: 23.12.2026; aktualizacja zależności: **29.12.2026**, main `7a2b531d2794956562d57b83efe584148b569058`. Wykonawca: Codex. Status: **częściowa realizacja; pełne kryteria nadal zablokowane. Brak odbioru całego MS-06-01.**
Kontrakt zatwierdzony przez właściciela w rozmowie. [Karta Trello](https://trello.com/c/4RBdcRqw).
Gałąź `ms-06-01-client-dashboard` od aktualnego `origin/main` `7743839ce064f5d66397e2d0cfd231d66dcc0742`.
Zatwierdzony dokument `6b0a2cf` włączono przez cherry-pick `955cb03`. Zmieniono wyłącznie zapis statusu akceptacji, bez rozszerzenia zakresu.
[PR #36](https://github.com/mdziam78/multisport-wix/pull/36), scalony jako `ab8e6acc5379551d69444cfbd075b72eba844d27`. Końcowy kod `3d2c304fb68ffb61538fb97e7213a32b13ac37d4`; wcześniejszy pełny przebieg `649e6bd97d72ded12071658784c100d0af71da56`.

## Stan aktualny po odbiorach etapu 04 i MS-05-01

Odebrane [POWER](../../etap-04/01-power/ACCEPTANCE.md), [BALANCE](../../etap-04/02-balance/ACCEPTANCE.md), [ELITE](../../etap-04/03-elite/ACCEPTANCE.md) i [kreator](../../etap-05/01-builder/ACCEPTANCE.md) są już w main, wraz ze scalonym PR #42. Usunięto z aktualnych blokad tworzenie/edycję, trzy szablony/piętnaście palet i własne media. Nie oznacza to odbioru reszty dashboardu.

| Wymaganie MS-06-01 | Stan potwierdzony kodem i dowodami |
| --- | --- |
| Dokładnie dwie pozycje menu | `src/features/dashboard/navigation.tsx`: Moja strona i Kontakty z witryny. Dodaj/Edytuj to przyciski. Nie powstał drugi dashboard. |
| Dodaj/Edytuj | `site-panel.tsx` prowadzi do `/app/edytuj`; realne pięć kroków w `src/features/builder`, własne zdjęcie/logo, zapis niepełny/pełny i CAS. Pierwszy zapis przez `builder_save` atomowo tworzy stronę; GET nie tworzy danych. Odebrane MS-05-01. |
| Szablon/paleta | `appearance-form.tsx` korzysta z katalogu POWER/BALANCE/ELITE i piętnastu palet. Przełączenie ustawia lime/sage/gold w niezapisanym formularzu. `appearance-action.ts` ustala właściciela z sesji i zapisuje wyłącznie appearance draftu po Origin i z oczekiwaną rewizją. Odebrane etapy 04. |
| Miniatura/pełny podgląd | `/app/miniatura` i `/app/podglad?source=draft` używają `SavedPreview`, `PageRenderer` i wspólnego resolvera mediów. Kompletne dane pokazują zapisany styl, kolor i zdjęcie po odświeżeniu; niepełne dają listę braków. Miniatura to rzeczywisty sandbox iframe, bez skryptów. |
| Nazwa, daty, status | Istniejący `siteSummary` nadal porównuje zapisany draft z aktualnym snapshotem, bez zależności od kolejności kluczy; daty z bazy. Zapis treści/wyglądu nie publikuje ani nie zmienia historii. |
| Publikacja / adres / QR | **Zależność MS-07-01**, dopiero projekt kontraktu. Istnieją RPC/snapshoty, ale brak komercyjnego routingu, rezerwacji adresów i publikowania z UI. Brak fikcyjnego URL i QR do prywatnego podglądu. |
| Formularze i kontakty | **Zależność etapu 08 Leads**, szczegółowy kontrakt jeszcze niezatwierdzony. Ekran `/app/kontakty` mówi o niepodłączonym źródle; nie jest listą wiadomości ani prawdziwym pustym stanem skrzynki. |
| Źródło uprawnień FREE/PRO | **Zależność etapu 09 Business** oraz decyzji o minimalnym zaufanym źródle dla MS-07-01. Obecny main nie ma wiarygodnego planu; nie odczytywać go z user_metadata/query. Propozycja w kontrakcie MS-07-01 nie usuwa tej blokady i nie wdraża płatności. |
| Wizyty i statystyki PRO | **Zależność przyszłego podetapu statystyk** z roadmapy Master, wymagającego osobnego kontraktu i realnego źródła odwiedzin oraz uprawnienia. Identyfikator podetapu nie jest jeszcze zatwierdzony; nie dopisujemy fikcyjnego MS-XX-YY. Brak licznika zero i pozornej bramki PRO. |

Weryfikacja 29.12: inspekcja aktualnych tras, adapterów, rendererów, migracji i testów; świeże **167/167 lokalnych testów walidacji/modelu** i generator `--check` exit 0. [Istniejący pipeline main 7a2b531](https://github.com/mdziam78/multisport-wix/actions/runs/52495770620) SUCCESS, w tym deploy/verify chronionego PREVIEW i 90 hostowanych kontroli rendererów. Kod/migracje/testy/workflow nie różnią się od przetestowanej implementacji kreatora `2eb7536`.

To aktualizacja dokumentacji, bez nowego wdrożenia i bez testów zapisujących dane na hoście. Izolowane [CI dashboardu/kreatora](https://github.com/mdziam78/multisport-wix/actions/runs/52148045965) pozostaje dowodem właściwego środowiska, nie hostowanego A/B/anon. MS-05-01 odebrano ręcznie; jego automat hostowany ma **FAILED setup, 0 API / 0 UI**. BALANCE nie ma zapisanego wyniku hostowanego API, automat prywatnego UI ELITE nie uzyskał PASS. Ograniczenia z ACCEPTANCE i raportów etapów 04/05 pozostają, bez dopisywania nowych wyników. Odbiory tych modułów odblokowują ich zależności funkcjonalne, ale nie są odbiorem całego MS-06-01.

Karta nadal **Zablokowane**, bez ACCEPTANCE.md. Pozostałe cztery grupy zależności: publikacja/adres/QR, formularze/kontakty, źródło FREE/PRO, statystyki. [Projekt MS-07-01](../../etap-07/01-publish/CONTRACT.md) wymaga osobnego zatwierdzenia i nie kończy dashboardu.

## Rzeczywisty PREVIEW

- [Moja strona](https://multisport-wix-preview.mdziam.workers.dev/app).
- [Kontakty z witryny](https://multisport-wix-preview.mdziam.workers.dev/app/kontakty).
- [Dodaj/Edytuj](https://multisport-wix-preview.mdziam.workers.dev/app/edytuj), [pełny zapisany draft](https://multisport-wix-preview.mdziam.workers.dev/app/podglad?source=draft).
- Wymagane zwykłe Cloudflare Access i logowanie aplikacyjne; istniejące zabezpieczenia pozostają aktywne.
- [Wdrożenie i weryfikacja — SUCCESS](https://github.com/mdziam78/multisport-wix/actions/runs/51374285008) dla `ab8e6ac`: opublikowany Worker oraz pozytywne verify-preview, w tym dokładny SHA, noindex/no-store i odmowa anonimowych /app, /app/kontakty, /app/miniatura; końcowe hostowane testy renderera również pozytywne. Raport dopisywany osobnym commitem, bez zmiany kodu aplikacji.

Przejście do weryfikacji: po Access i Auth otwórz /app; sprawdź dwie pozycje, własne dane lub stan bez strony, działające Dodaj/Edytuj i wybór wyglądu. Po jawnym zapisie odśwież panel, miniaturę i pełny podgląd. Kontakty, QR i statystyki nadal uczciwie pokazują brak podłączonego źródła; ich stan nie jest dowodem gotowych funkcji.

## Historyczna weryfikacja zależności — 23.12.2026

Poniższa tabela dokumentuje stan początkowej realizacji. Zastępuje ją jako bieżącą listę blokad tabela z 29.12 powyżej; nie usuwa się historii wcześniejszych ustaleń.

Sprawdzono repozytorium i metadane dedykowanego Supabase `multisport-wix`, ACTIVE_HEALTHY. Nie pobierano rekordów kont ani danych klientów. W `site_data` istnieją sites, site_drafts i site_publications z RLS. W public dostępne jest 8 RPC modelu stron. Brak tabel i RPC pozostałych modułów.

| Zależność | Stan i wpływ |
| --- | --- |
| Auth | odebrane MS-03-01; używane requireIdentity/getClaims/getUser i istniejące logout |
| Model własnej strony | odebrane MS-03-02; getOwnedSite i aktualna publikacja, wyłącznie odczyt |
| Renderer dokumentu | istnieje referencyjny renderer MS-03-03; nie zmieniono jego kodu ani statusu odbioru |
| Tworzenie/edycja UI | brak tras kreatora/edytora; Dodaj/Edytuj jawnie niedostępne, bez fałszywych przejść |
| Szablony/palety | schema dopuszcza wyłącznie reference/energy; brak POWER/BALANCE/ELITE i katalogu palet; bez pozornego zapisu zmiany |
| Publiczna adresacja | brak tras komercyjnej publikacji i źródła publicznego URL; nie generuje się QR do panelu/technicznego PREVIEW |
| Kontakty | brak formularza, magazynu i odczytu wiadomości; ekran informuje o niedostępnym module, a nie o braku wiadomości |
| FREE/PRO | brak wiarygodnego źródła uprawnień; nie przypisuje się planu na podstawie user_metadata ani domysłów |
| Wizyty | brak pomiaru i odczytu; brak fikcyjnego zera lub danych statystycznych; statystyki niedostępne także po manipulacji query |

Właściciel otrzymał pytanie o ewentualne gotowe moduły na innych gałęziach. Braki zgłoszono na tej samej karcie. Nie rozpoczęto budowy brakujących systemów ani poprawek MS-03-03.

## Historyczny zakres niezależnej implementacji — 23.12.2026

- `/app`: dokładnie dwie pozycje Moja strona i Kontakty z witryny; ENERGY/Manrope, istniejące logo, wylogowanie poza nawigacją.
- Rzeczywista własna nazwa z draftu, data utworzenia i data aktualnej publikacji, status draft/opublikowana/nieopublikowane zmiany. Porównanie struktury dokumentów nie zależy od kolejności kluczy ani samego numeru rewizji.
- Brak strony nie tworzy rekordu. Niepełny dokument nie jest zastępowany demonstracyjną stroną. Błąd źródła jest odróżniony od pustego wyniku.
- `/app/miniatura`: odrębny autoryzowany odczyt własnego draftu, istniejący renderer po walidacji. Osadzony pasywny podgląd w sandbox iframe; pełny podgląd przez istniejące `/app/podglad?source=draft`.
- `/app/kontakty`: działający chroniony ekran informujący o braku źródła wiadomości. Brak atrap wiadomości i fałszywego pustego stanu.
- Każdy odczyt sprawdza aktualną tożsamość; identyfikator klienta/strony nie pochodzi z query. Używa istniejących RPC/RLS, prywatnego no-store i noindex. Bez nowych uprawnień, tabel, migracji, serwisowych kluczy i mutacji danych przez GET.
- Osobna grupa tras dashboardu zachowuje istniejący ekran technicznego podglądu MS-03-03 bez zmiany jego układu lub logiki. Stany ładowania, błędu i ponowienia dotyczą wyłącznie dashboardu.
- Kod strony sprzedażowej, style globalne, układ landing i komponenty silnika bez zmian.

## Historyczne testy i ograniczenia — wersja dashboardu z 23.12.2026

| Kontrola | Wynik |
| --- | --- |
| npm run typecheck | exit 0 LOCAL |
| npm run lint | exit 0 LOCAL |
| node --experimental-strip-types --test tests/dashboard-model.test.mjs | 4 PASS LOCAL |
| Pełny build Next/OpenNext i dry-run | exit 0 LOCAL i SUCCESS CI |
| Rzeczywiste Next/Auth/PostgreSQL, dwa konta, Mailpit/PKCE, axe i 360/768/1440 | 26 kontroli PASS w izolowanym CI, 4 testy logiki PASS |
| Regresja Auth / landing | 21 / 8 PASS w CI |
| PREVIEW dashboardu | Worker ab8e6ac wdrożony, pełny pipeline deploy/verify/hostowane testy renderera SUCCESS |

CI dashboardu nie korzysta z sekretów ani mocków. Uruchamia izolowany Supabase, faktyczną rejestrację, dostarczenie e-maila Mailpit i wymianę PKCE, a następnie zwykłe sesje A/B i anonimowe żądania w Next. Testuje brak strony i skutków GET, niepełny draft, rzeczywisty podgląd, publikację/zmieniony draft, daty, niezależność klientów, query IDOR, utratę cookies, klawiaturę, dostępność i overflow. Transfer zwykłej sesji do oficjalnego adaptera SSR służy wyłącznie testowi; nie fałszuje tokenów.

CI kodu 649e6bd: [dashboard — 26 kontroli i 4 testy logiki](https://github.com/mdziam78/multisport-wix/actions/runs/51332972492), [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51332972727), [landing](https://github.com/mdziam78/multisport-wix/actions/runs/51332972473), [PREVIEW build/dry-run](https://github.com/mdziam78/multisport-wix/actions/runs/51332972467) — wszystkie SUCCESS. To izolowane CI, jeszcze nie zdalne wdrożenie dashboardu. Atrybuty i selektory regresji Auth dostosowano do nowego tytułu /app i e-maila w nagłówku, zachowując istniejące sprawdzenia odmowy i logowania.

Końcowy kod 3d2c304: [dashboard](https://github.com/mdziam78/multisport-wix/actions/runs/51373566008), [Auth](https://github.com/mdziam78/multisport-wix/actions/runs/51373566042), [landing](https://github.com/mdziam78/multisport-wix/actions/runs/51373566063), [PREVIEW build/dry-run](https://github.com/mdziam78/multisport-wix/actions/runs/51373566037) — wszystkie SUCCESS przed scaleniem. Dostępność/overflow sprawdzono osobno dla pustego dashboardu, niedostępnych kontaktów, draftu i autoryzowanej miniatury. Sandboxed iframe pomijany przez axe badano jako osobną chronioną trasę najwyższego poziomu.

Test zalogowanego dashboardu i izolacji A/B dotyczy rzeczywistego Next/Auth/PostgreSQL w izolowanym CI, a nie sesji hostowanego użytkownika. Browser access host jest niedostępny, więc agent nie deklaruje interaktywnego testu zalogowanego dashboardu w Chrome. Właściciel otrzymał adresy i pytanie o widok, wyraźnie odróżnione od odbioru całego kontraktu. Zmiany tego podetapu nie zapisywały danych w hostowanym Supabase.

Pierwszy lokalny dry-run zakończył pakowanie exit 0, ale zgłosił EPERM dla logu poza workspace. Powtórzenie z WRANGLER_LOG_PATH w ignorowanym .cloudflare zakończyło się exit 0 bez tego błędu. Nie zmieniano uprawnień systemu. Po limitowej przerwie automatycznego przeglądu uprawnień wznowiono odczyt CI na polecenie właściciela; nie obchodzono przeglądu.

Na dzień 23.12 zmiana szablonów/palet, Dodaj/Edytuj, QR, FREE/PRO, wiadomości i wizyty nie mogły uzyskać PASS. Po późniejszych odbiorach brak szablonów/palet i Dodaj/Edytuj przestał być blokadą — szczegóły w aktualizacji 29.12. QR, uprawnienia, wiadomości i wizyty pozostają niezrealizowane. Nie oznaczać dashboardu jako kompletnego/Odebrane.

## Odtworzenie i rollback

Bez zmian bazy lub konfiguracji Supabase, Access, DNS, SMTP i produkcji. Rollback przez revert własnego PR; nie usuwa stron ani publikacji. Nie rozpoczęto kolejnego kontraktu. ACCEPTANCE.md dopiero po wyraźnym odbiorze właściciela.

Zastosowane skille: Supabase oraz Cloudflare Workers best practices. Sprawdzono aktualny changelog Supabase (brak zmiany istotnej dla istniejącego odczytu RPC) i [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Next error handling](https://nextjs.org/docs/app/getting-started/error-handling). Nie zmieniano wersji zależności.


## Decyzje D05–D09 — 29.12.2026
MS-07-01 ma rozstrzygnięte D01–D09, finalny kontrakt do końcowej akceptacji wykonawczej. Obejmuje rejestr FREE/PRO (bez Stripe), publikację, adres, QR testowy i centralny box reklamowy FREE. D08 dopuszcza QR do aktywnej projekcji na chronionym PREVIEW; produkcyjny Host/DNS/SSL pozostają do weryfikacji przed release. MS-03-03 odebrany technicznie decyzją D09, brakujące testy hostowane przeniesione jako wymagane dowody MS-07-01. Nie oznacza to wdrożenia funkcji publikacji ani odebrania dashboardu; blokady publikacji/QR, źródła uprawnień, kontaktów i statystyk pozostają do realizacji. Nawigacja bez zmian.
