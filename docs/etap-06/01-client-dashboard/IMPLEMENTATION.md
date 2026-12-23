# MS-06-01 — realizacja pulpitu klienta v1.0

Data: 23.12.2026. Wykonawca: Codex. Status: częściowa realizacja; pełne kryteria zablokowane zależnościami. Brak odbioru.
Kontrakt zatwierdzony przez właściciela w rozmowie. [Karta Trello](https://trello.com/c/4RBdcRqw).
Gałąź `ms-06-01-client-dashboard` od aktualnego `origin/main` `7743839ce064f5d66397e2d0cfd231d66dcc0742`.
Zatwierdzony dokument `6b0a2cf` włączono przez cherry-pick `955cb03`. Zmieniono wyłącznie zapis statusu akceptacji, bez rozszerzenia zakresu.

## Zweryfikowane zależności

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

## Niezależna część implementacji

- `/app`: dokładnie dwie pozycje Moja strona i Kontakty z witryny; ENERGY/Manrope, istniejące logo, wylogowanie poza nawigacją.
- Rzeczywista własna nazwa z draftu, data utworzenia i data aktualnej publikacji, status draft/opublikowana/nieopublikowane zmiany. Porównanie struktury dokumentów nie zależy od kolejności kluczy ani samego numeru rewizji.
- Brak strony nie tworzy rekordu. Niepełny dokument nie jest zastępowany demonstracyjną stroną. Błąd źródła jest odróżniony od pustego wyniku.
- `/app/miniatura`: odrębny autoryzowany odczyt własnego draftu, istniejący renderer po walidacji. Osadzony pasywny podgląd w sandbox iframe; pełny podgląd przez istniejące `/app/podglad?source=draft`.
- `/app/kontakty`: działający chroniony ekran informujący o braku źródła wiadomości. Brak atrap wiadomości i fałszywego pustego stanu.
- Każdy odczyt sprawdza aktualną tożsamość; identyfikator klienta/strony nie pochodzi z query. Używa istniejących RPC/RLS, prywatnego no-store i noindex. Bez nowych uprawnień, tabel, migracji, serwisowych kluczy i mutacji danych przez GET.
- Osobna grupa tras dashboardu zachowuje istniejący ekran technicznego podglądu MS-03-03 bez zmiany jego układu lub logiki. Stany ładowania, błędu i ponowienia dotyczą wyłącznie dashboardu.
- Kod strony sprzedażowej, style globalne, układ landing i komponenty silnika bez zmian.

## Testy i ograniczenia

| Kontrola | Wynik |
| --- | --- |
| npm run typecheck | exit 0 LOCAL |
| npm run lint | exit 0 LOCAL |
| node --experimental-strip-types --test tests/dashboard-model.test.mjs | 4 PASS LOCAL |
| Pełny build Next/OpenNext i dry-run | w toku |
| Rzeczywiste Next/Auth/PostgreSQL, dwa konta, Mailpit/PKCE, axe i 360/768/1440 | przygotowany osobny CI; wynik oczekiwany |
| PREVIEW dashboardu | jeszcze niewdrożone |

CI dashboardu nie korzysta z sekretów ani mocków. Uruchamia izolowany Supabase, faktyczną rejestrację, dostarczenie e-maila Mailpit i wymianę PKCE, a następnie zwykłe sesje A/B i anonimowe żądania w Next. Testuje brak strony i skutków GET, niepełny draft, rzeczywisty podgląd, publikację/zmieniony draft, daty, niezależność klientów, query IDOR, utratę cookies, klawiaturę, dostępność i overflow. Transfer zwykłej sesji do oficjalnego adaptera SSR służy wyłącznie testowi; nie fałszuje tokenów.

Zmiana szablonów/palet, działające Dodaj/Edytuj, QR, FREE/PRO, lista/pełna wiadomość i pomiar wizyt nie mogą uzyskać pozytywnych wyników bez brakujących zależności. Nie oznaczać ich jako PASS ani dashboardu jako kompletnego/Odebrane.

## Odtworzenie i rollback

Bez zmian bazy lub konfiguracji Supabase, Access, DNS, SMTP i produkcji. Rollback przez revert własnego PR; nie usuwa stron ani publikacji. Nie rozpoczęto kolejnego kontraktu. ACCEPTANCE.md dopiero po wyraźnym odbiorze właściciela.

Zastosowane skille: Supabase oraz Cloudflare Workers best practices. Sprawdzono aktualny changelog Supabase (brak zmiany istotnej dla istniejącego odczytu RPC) i [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [Next error handling](https://nextjs.org/docs/app/getting-started/error-handling). Nie zmieniano wersji zależności.
