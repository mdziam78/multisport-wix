# MS-03-02 — realizacja modelu właściciel–strona

Status: W REALIZACJI, 22.12.2026. Nie jest to odbiór.
Właściciel zatwierdził kontrakt v1.0 i pełną realizację w rozmowie.
Karta: https://trello.com/c/f3Wdg9Xp. Gałąź: `ms-03-02-owner-site`.
Odebrane zależności: MS-03-01, MS-01-02 i MS-01-03.

## Stan zastany i zakres

Dedykowany Supabase `multisport-wix`, PostgreSQL 17.12, ACTIVE_HEALTHY.
Przed zmianami brak tabel produktu i historii migracji. Advisors: zastane
ostrzeżenie o wyłączonym Leaked Password Protection; nie zmieniano Auth/planów.
Brak Dockera lokalnie na Windows. Odtworzenie od zera wykonuje izolowany
Supabase CLI 3.1.0 w CI (bez sekretów projektu hostowanego).

Kod aplikacji Next.js, Auth i landing pozostają w istniejącym repozytorium.
Nie dodaje się UI, debug API, rendererów, kreatora ani funkcji następnego etapu.

## Model i uprawnienia — przygotowane

| Obiekt | Rola |
| --- | --- |
| site_data.sites | właściciel UNIQUE z FK auth.users, wskaźnik do snapshotu tej samej strony |
| site_data.site_drafts | jeden prywatny dokument v1, rewizja, limit JSONB 256 KiB |
| site_data.site_publications | niezmienne snapshoty, unikalny numer i źródłowa rewizja |
| public.site_* | wąskie fasady SECURITY INVOKER, bez surowych tabel i owner_id jako argumentu |
| ms_site_owner | NOLOGIN/NOBYPASSRLS, nie właściciel tabel; ograniczony zakres mutacji |
| ms_site_reader | NOLOGIN/NOBYPASSRLS; tylko aktualny publiczny snapshot i bez owner_id |

Wszystkie tabele produktu ENABLE/FORCE RLS, bez bezpośrednich grantów dla
anon/authenticated. Wewnętrzne SECURITY DEFINER należą do ograniczonych ról,
nie do administratora/właściciela tabel; stały pusty search_path. Brak globalnej
zmiany domyślnych uprawnień innych obiektów. Brak Realtime.

auth.users ma zastane RLS. Dla wewnętrznej roli dodano w migracji wyłącznie
ograniczoną politykę SELECT aktualnego auth.uid() oraz kolumny id,
email_confirmed_at i is_anonymous, aby sprawdzać bieżące uprawnienie właściciela.
Nie odczytuje e-maili i nie daje nowych uprawnień anon/authenticated. Nie zmienia
istniejących kont, potwierdzania ani konfiguracji Auth. Migracja modelu została
zastosowana na hoście jako 20261222084019_owner_site_model. Odczyt kwalifikacji przechodzi przez prywatny
widok security_invoker/security_barrier, który zachowuje RLS i ograniczenia
kolumn, a nie wymaga przyznania roli USAGE do zarządzanego schematu auth.
Użytkownik migracji nie ma USAGE WITH GRANT OPTION do auth; pierwotny GRANT
nie nadawał tego prawa. Nie przejmowano własności auth ani roli administratora.

Zapis/publikacja/przywrócenie/wycofanie blokują najpierw rekord sites. Snapshoty
chronią granty, RLS i trigger niezmienności; kompozytowy FK chroni wskaźnik.
Przywrócenie tworzy nową rewizję draftu; dopiero oddzielne publish zmienia
publiczny odczyt. Ponowienie tej samej rewizji nie duplikuje snapshotu.

## Testy — status początkowy

Przygotowano testy rzeczywistego Auth/e-mail/API na izolowanym stacku oraz
uzupełniające SQL/pgTAP (jawnie role/claims, nie zastępują sesji Auth).
Matryca A/B/anon, raw REST/RPC, walidacja, historia, konflikty i atomowość.
Izolowane CI [51012724438](https://github.com/mdziam78/multisport-wix/actions/runs/51012724438)
dla bbe377f: SUCCESS — 9 grup API z rzeczywistym Auth/e-mail/PKCE, 26 pgTAP
i 3 walidacji. Osobny wcześniejszy pozytywny przebieg 51012539599. Host:
3 tabele ENABLE/FORCE RLS, właściciel tabel postgres, obie role NOLOGIN/
NOSUPERUSER/NOBYPASSRLS, brak USAGE auth, surowego SELECT authenticated oraz
anon EXECUTE tworzenia. Publiczne RPC hosta dla nieistniejącej strony zwraca
null bez błędu. Nie jest to zastępstwo testu dwóch rzeczywistych sesji hosta.
Właściciel przekazał dwa kontrolowane adresy, bez haseł/tokenów. Wartości poza
repozytorium i raportem. Hostowane testy jeszcze niewykonane.

LOCAL: typecheck/lint exit 0; 3 testy walidacji Node PASS. Next/OpenNext build
exit 0 po użyciu katalogu TEMP w .cloudflare (pierwszy przebieg odrzucił URI
systemowego katalogu sandboxu Windows — ERR_UNSUPPORTED_DIR_IMPORT).
Dry-run zapakował Workera, exit 0, ale domyślny zapis logu CLI poza workspace
odmówiony; wynik odnotowany, wymagane końcowe CI. Pierwszą lokalną regresję
Playwright przerwano po błędach połączenia: serwer i przeglądarka były uruchomione
w różnych kontekstach sieciowych narzędzia. Serwer uruchomiony ponownie we
właściwym kontekście odpowiada HTTP 200; ponowna regresja 29/29 PASS
(21 Auth i 8 landing). Ponowny dry-run z WRANGLER_LOG_PATH we workspace:
exit 0, bez błędu zapisu logu.

Dotychczasowe izolowane CI nie stanowią PASS: starsza sekcja inbucket odrzucona
przez CLI v3 (poprawiona na local_smtp), następnie wymaganie SET ROLE przy
ALTER OWNER w PostgreSQL 17 (ograniczone do transferu i wyłączane po nim).
Dwie rzeczywiste lokalne tożsamości przeszły e-mail/PKCE, ale RPC site_get
zwróciło 42501 — permission denied for schema auth. Przyczynę potwierdził odczyt
grantów: brak delegowalnego USAGE do auth. Zastosowano opisany widok invoker
według reguł PostgreSQL CREATE VIEW, bez wyłączania RLS lub eskalacji do admina.

## Konfiguracja, kolejność i rollback

`supabase/config.toml` dotyczy tylko izolowanego lokalnego/CI stosu z Mailpit,
włączonym potwierdzaniem e-maili i zastanymi limitami. Nie linkuje hosta ani nie
wykonuje jego resetu. Migracja wygenerowana przez `supabase migration new`:
`20261222075953_owner_site_model.sql`, po zastosowaniu przez MCP dopasowana do
faktycznej wersji historii 20261222084019 (ta sama treść SQL, bez zmiany historii
w bazie). Zastosowanie nastąpiło po pozytywnych izolowanych testach i ponownym
odczycie pustego schematu/historii. Advisors po migracji: zastane ostrzeżenie
Auth i nowy informacyjny brak indeksu pełnego złożonego FK. Przygotowano osobną
addytywną migrację indeksu; bez edycji zastosowanej migracji lub usuwania danych.
Izolowane CI całego łańcucha d1d5a54: [51013570462 SUCCESS](https://github.com/mdziam78/multisport-wix/actions/runs/51013570462).
Indeks zastosowany jako 20261222084422_owner_site_active_publication_index,
lokalny plik ponownie zgodny z historią hosta. Brak ostrzeżeń o niepokrytym FK.
Pozostają zastane ostrzeżenie Auth i informacja „unused index” dla nowego indeksu
na jeszcze niewypełnionej tabeli — nie jest to dowód błędu; nie usuwać indeksu
przed uzyskaniem reprezentatywnego ruchu i ponowną oceną.
Następnie zgodny kod → PREVIEW → runtime i testy API.

Rollback: poprzedni Auth nie odczytuje nowych tabel, zatem pozostaje zgodny
z addytywnym schematem. Przy błędzie zatrzymać wdrożenie; poprawka do przodu
lub odebranie nowym RPC EXECUTE, z zachowaniem danych. Brak DROP tabel,
resetu hosta, kasowania kont lub destrukcyjnego rollbacku bez decyzji właściciela.
Brak service_role/secret Supabase w runtime/CI projektu i brak nowych sekretów.
