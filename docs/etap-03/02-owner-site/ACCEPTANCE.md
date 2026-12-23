# MS-03-02 — odbiór techniczny v1.0

Data odbioru: 23.12.2026. Status: ODEBRANE przez właściciela.
Wykonawca: Codex. Karta: https://trello.com/c/f3Wdg9Xp.
Kontrakt: [CONTRACT.md](CONTRACT.md). Dowody i odtworzenie: [IMPLEMENTATION.md](IMPLEMENTATION.md).

## Decyzja właściciela

Właściciel potwierdził w rozmowie:

> Potwierdzam odbiór techniczny MS-03-02 v1.0. Zapisz odbiór w dokumentacji i Trello. Nie rozpoczynaj kolejnego kontraktu.

Odbiór dotyczy modelu właściciel–strona, draftu, niezmiennych publikacji i izolacji RLS w istniejącym Next.js/Supabase PREVIEW. Jest to odbiór techniczny, bez nowego UI lub renderera stron klienta.

## Odebrana wersja i migracje

- [Implementacja — PR #29](https://github.com/mdziam78/multisport-wix/pull/29), scalona jako `6b5de72e5962907eb4f9d7c04e48036d2b82d100` po czterech zielonych kontrolach.
- [Raport końcowy — PR #30](https://github.com/mdziam78/multisport-wix/pull/30), scalony jako `3b4957d789d4fe98b0ffe5600f22a47e6242cd38`; kod modelu i migracje pozostały bez zmian.
- [Końcowe wdrożenie i weryfikacja PREVIEW — SUCCESS](https://github.com/mdziam78/multisport-wix/actions/runs/51017543805), zgodny SHA `3b4957d789d4fe98b0ffe5600f22a47e6242cd38`.
- Migracje dedykowanego Supabase zgodne z Git: `20261222084019_owner_site_model.sql` oraz `20261222084422_owner_site_active_publication_index.sql`.
- PREVIEW: https://multisport-wix-preview.mdziam.workers.dev. Istniejące Auth i /app działają; model udostępnia kontrolowane RPC, bez nowego ekranu demonstracyjnego.

## Podstawa odbioru

| Kontrola | Wynik |
| --- | --- |
| Hostowane API PREVIEW: dwie różne potwierdzone tożsamości A/B i anon | 9/9 grup PASS, zwykłe sesje Auth, bez service_role |
| Izolowany Supabase CI: rzeczywiste Auth, e-mail Mailpit i PKCE | 9 grup API PASS |
| Uzupełniające SQL/pgTAP na izolowanej bazie | 26 PASS; role/claims jawnie odróżnione od rzeczywistych sesji |
| Walidacja dokumentów i argumentów | 3 PASS |
| Playwright: regresja Auth i landing | 29/29 PASS — 21 Auth, 8 landing |
| npm ci, typecheck, lint, Next/OpenNext build, dry-run | pozytywne CI; lokalne wyniki i korekty środowiska w raporcie |
| Deploy/verify | SUCCESS: Access/noindex, trasy Auth, Supabase Data API, RPC i dokładny SHA |

Sprawdzono własność jednej strony, odmowę dostępu do danych drugiego właściciela, surowe REST/RPC i prywatny schemat, walidację, rewizje, idempotencję, niezmienną historię, publiczną projekcję, przywracanie, wycofanie oraz współbieżność i rollback. Po hostowanym teście: 2 strony/2 właścicieli/2 drafty/4 snapshoty, 0 aktywnych publikacji i błędnych wskaźników. Kontrolne agregaty nie zastępują dowodu RLS zwykłych sesji.

Zachowano opis wcześniejszych nieudanych prób i ich poprawek. Advisors: zastane ostrzeżenie Leaked Password Protection i wyjaśniona informacja o nowym, jeszcze nieużywanym indeksie; bez nowego ostrzeżenia bezpieczeństwa. Hasła wpisano wyłącznie w lokalnym maskowanym terminalu, bez przekazywania ich do czatu, Git lub raportów.

## Granice odbioru

Strona sprzedażowa, Access/DNS/SMTP/plany i produkcja pozostały bez zmian. Nie dodano rendererów, kreatora, dashboardu ani funkcji innego kontraktu. Odbiór nie upoważnia do implementacji następnego podetapu. Późniejsze polecenie przygotowania kolejnego kontraktu obejmuje wyłącznie jego projekt do osobnej akceptacji.
