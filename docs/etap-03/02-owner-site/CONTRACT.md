# MS-03-02 — Model właściciel–strona, draft/publikacja i izolacja RLS

Wersja 1.0 — PROJEKT DO AKCEPTACJI, 22.12.2026.
Zlecono przygotowanie kontraktu i karty. Nie zatwierdzono implementacji.
Proponowany wykonawca po akceptacji: Codex.
Karta: https://trello.com/c/f3Wdg9Xp.
Zależności: odebrane MS-03-01 Auth, MS-01-02 Supabase i MS-01-03 PREVIEW.
Dokumentacja: `docs/etap-03/02-owner-site/`. Przyszła gałąź implementacji: `ms-03-02-owner-site`.

## 1. Cel i bramka rozpoczęcia

Przygotować w istniejącym projekcie trwały, izolowany model jednej strony na jednego właściciela: prywatny draft, niezmienne snapshoty publikacji i wybór aktualnej publikacji. Supabase Auth pozostaje jedynym źródłem tożsamości. Własność musi być egzekwowana w PostgreSQL oraz w serwerowej warstwie Next.js, również przy wywołaniu API poza interfejsem aplikacji.

To podetap techniczny. „Publikacja” oznacza tutaj zatwierdzony snapshot w bazie i kontrolowany odczyt danych tego snapshotu. Nie oznacza wdrożenia strony klienta, gotowego renderera, sluga ani działającej subdomeny. Produkcyjna publikacja stron wymaga osobnego kontraktu, silnika i walidacji dokumentu biznesowego.

Implementacja może rozpocząć się dopiero po wyraźnej akceptacji właściciela niniejszego kontraktu. Samo dodanie dokumentu, karty, commita lub PR nie jest zgodą na SQL, migracje, kod aplikacji, zmiany danych ani wdrożenie funkcji. Do akceptacji karta pozostaje „Pomysły”. Nie tworzyć teraz migracji, testów implementacji ani ACCEPTANCE.md.

Przed przyszłym rozpoczęciem odczytać AGENTS.md, CLAUDE.md, Master Contract, ten kontrakt, kartę, odbiory zależności i aktualny stan Git oraz schematu dedykowanego Supabase. Odbiór MS-03-01 pozostaje ważny zgodnie z decyzją właściciela; nie przywracać blokady Chromium ani nie deklarować niewykonanego Auth LIVE jako PASS.

## 2. Zakres modelu

Nie tworzyć tabel użytkowników, profili, firm ani organizacji. Właścicielem jest `auth.users.id`; adres e-mail nie jest kluczem własności i nie jest kopiowany do modelu strony.

| Relacja | Minimalny zakres i niezmienniki |
| --- | --- |
| `sites` | UUID strony, `owner_id` jako NOT NULL FK do `auth.users.id` oraz UNIQUE, opcjonalny wskaźnik aktualnej publikacji, czasy utworzenia/zmiany. Zero lub jedna strona na użytkownika; strona ma dokładnie jednego właściciela. Własność jest niezmienna. |
| `site_drafts` | `site_id` jako PK i FK, jeden draft na stronę, wersjonowany dokument JSONB, dodatnia monotoniczna rewizja, serwerowy czas zapisu. Draft jest zawsze prywatny. |
| `site_publications` | UUID snapshotu, FK `site_id`, rosnący numer publikacji w obrębie strony, źródłowa rewizja draftu, wersja formatu, kopia JSONB i czas publikacji. Snapshot po utworzeniu jest niezmienny. |

Szczegóły fizycznego DDL muszą zachować te relacje i być opisane w migracji. Klucze, FK, NOT NULL, unikalność i indeksy są częścią odbioru, a nie tylko walidacją TypeScript. Wskaźnik aktualnej publikacji musi wskazywać snapshot tej samej strony — wymuszone przez bazę, nie sam filtr aplikacyjny. Brak wskaźnika oznacza brak publikacji dostępnej publicznie; nie utrzymywać osobnego, rozjeżdżającego się statusu `published`.

Nie dodawać automatycznego triggera rejestracji ani tworzenia strony przez GET /app. Strona powstaje dopiero w jawnej operacji właściciela. Brak strony jest poprawnym stanem użytkownika, nie błędem Auth. FK do użytkownika ma blokować przypadkowe osierocenie danych; usuwanie kont, przenoszenie własności i kasowanie stron są poza zakresem. Nie uruchamiać kaskadowego kasowania istniejących danych użytkowników.

## 3. Granica dokumentu JSONB

Ten kontrakt definiuje przechowywanie dokumentu, a nie schemat silnika strony. Metadane prywatne, własność, rewizje i wskaźniki są kolumnami relacyjnymi, nie danymi przyjmowanymi z JSONB.

- Koperta przechowywania ma jawną wersję formatu; w tym podetapie obsługiwana jest wyłącznie wersja 1 oraz obiekt JSONB. `null`, tablice, skalary i nieobsługiwane wersje są odrzucane. Limit dokumentu: 256 KiB UTF-8 jego reprezentacji JSONB, sprawdzany także w bazie. To limit techniczny, nie funkcja planu FREE/PRO.
- Pierwszy prywatny draft może zawierać pusty obiekt. Publikacja pustego obiektu jest odrzucana. W testach używa się jawnych, syntetycznych dokumentów; nie wypełnia się kont lub publicznych stron fikcyjną ofertą.
- Treść snapshotu jest z definicji przeznaczona do ujawnienia przy publikacji. Nie umieszczać w niej danych logowania, e-maila konta, tokenów, prywatnych notatek ani przyszłych leadów. Przyszłe dane kontaktowe przeznaczone przez właściciela do publikacji są odrębną kategorią od danych konta.
- Walidacja obiektu i rozmiaru nie jest walidacją gotowej strony. Pola firmy, oferta, media, POWER/BALANCE/ELITE i reguły kompletności z Master Contract otrzymają własny kontrakt silnika. Ten podetap nie obiecuje, że dowolny zapisany JSON da się wyrenderować. Przed produkcyjną publikacją renderer i operacja publikacji muszą korzystać z odebranego schematu oraz walidatora biznesowego; nie renderować nieznanej wersji.

## 4. Operacje i współbieżność

Wymagany jest jeden jawny zestaw operacji bazodanowych/RPC, używany również przez serwerowy moduł funkcjonalny w Next.js. Zwykłe role klienta nie mogą samodzielnie modyfikować tabel, wskaźnika publikacji, rewizji ani snapshotów. Nie zastępować transakcji kilkoma niezależnymi wywołaniami REST z przeglądarki.

| Operacja | Wymagane zachowanie |
| --- | --- |
| Utworzenie/pobranie własnej strony | Jawne żądanie potwierdzonego właściciela. Utworzenie strony i pustego draftu w jednej transakcji. Powtórzenie/równoległe żądanie zwraca istniejącą własną stronę; nigdy nie tworzy drugiej. Odczyt nie tworzy danych. |
| Odczyt własnego draftu i historii | Tylko właściciel danej strony. Historia paginowana, bez pobierania danych innych właścicieli. |
| Zapis draftu | Wymaga oczekiwanej rewizji. Poprawny zapis atomowo zwiększa rewizję i ustawia czas po stronie bazy. Konflikt odrzucany z rozpoznawalnym wynikiem; nie nadpisuje po cichu nowszej edycji. Nie zmienia aktywnej publikacji. |
| Publikacja draftu | Wymaga oczekiwanej rewizji oraz uprawnienia do strony. Jedna transakcja sprawdza aktualny draft, tworzy pełny snapshot i ustawia wskaźnik. Snapshot dokładnie odpowiada wskazanej rewizji. Ponowienie publikacji tej samej rewizji zwraca ten sam snapshot bez duplikatu. |
| Przywrócenie z historii | Właściciel wskazuje własny snapshot i oczekiwaną bieżącą rewizję draftu. Operacja kopiuje treść do draftu jako nową rewizję. Nie zmienia historii ani aktualnej publikacji. Upublicznienie przywróconej treści wymaga osobnej jawnej publikacji. |
| Wycofanie aktualnej publikacji | Właściciel podaje oczekiwany identyfikator aktualnej publikacji, aby nie wycofać nowszego równoległego wyniku. Operacja usuwa wskaźnik w transakcji; zachowuje draft i historię. Powtórzenie po wycofaniu jest bezpieczne. |
| Odczyt danych aktualnej publikacji | Jawna projekcja tylko aktualnego snapshotu. Przed pierwszą publikacją i po wycofaniu zwraca brak zasobu. Nigdy nie odczytuje draftu jako fallbacku. |

Publikacja innej, starszej rewizji niż bieżąca jest konfliktem, a nie próbą automatycznego dobrania danych. Unikalność snapshotu dla `(site_id, source_draft_revision)` oraz numeru publikacji egzekwuje baza. Odtworzenie starej treści najpierw tworzy nową rewizję draftu, więc jej późniejsza publikacja może utworzyć nowy snapshot bez naruszania historii.

Publikacja, zapis, przywrócenie i wycofanie mają stałą kolejność blokowania rekordów oraz testy wyścigów. Czytelnik widzi cały stary albo cały nowy snapshot, nigdy mieszankę, częściowy JSON lub wskaźnik bez odpowiadającego snapshotu. Przy błędzie wszystkie skutki transakcji są cofane. Transakcje krótkie, bez zewnętrznych wywołań HTTP. Nie implementować workerów kolejki, harmonogramów publikacji ani rozproszonego workflow.

## 5. RLS i powierzchnia dostępu

RLS musi działać dla całego modelu od pierwszej migracji. Tabele produktu przechowywać w schemacie niewystawionym do Data API; udostępnić wyłącznie nazwane RPC do powyższych operacji. Sam prywatny schemat nie zastępuje RLS. Role klienta nie otrzymują ogólnego DML ani dostępu do całego schematu danych.

| Odbiorca | Prywatna strona, draft i historia | Mutacje | Aktualna publikacja |
| --- | --- | --- | --- |
| Właściciel A | Wyłącznie własne dane A | Wyłącznie operacje na własnej stronie | Jak publiczny odbiorca; własna historia osobną operacją prywatną |
| Zalogowany B | Brak danych A; ma dostęp do własnych B | Brak operacji na stronie A | Tylko jawna projekcja aktualnego snapshotu A |
| `anon` bez sesji | Brak dostępu | Brak dostępu | Tylko jawna projekcja aktualnego snapshotu |
| Konto anonimowe Supabase / nieprawidłowa tożsamość | Nie może działać jako właściciel | Brak dostępu | Co najwyżej ten sam zakres publiczny co `anon` |

Wymagania egzekwowania:

- Własność wynika z `auth.uid()` ustalonego z rzeczywistej tożsamości żądania. Nie przyjmować `owner_id` jako argumentu do ustawiania właściciela. `site_id` i `publication_id` są selektorami, nigdy dowodami uprawnienia. Nie używać e-maila ani `user_metadata` do autoryzacji.
- Dla zapisów obowiązują odpowiednie `USING` i `WITH CHECK`, dostęp do SELECT wymagany przez UPDATE oraz niezmienność właściciela i powiązań. Polityki nie mogą być wyłącznie `TO authenticated` bez warunku własności. Nie tworzyć rekurencyjnych polityk między tabelami; indeksować FK i warunki własności bez dublowania indeksów UNIQUE/PK.
- Snapshoty nie mogą być zmieniane ani kasowane przez operacje aplikacji, również przez właściciela, UPDATE, DELETE lub upsert. Ochrona w bazie i grantach, nie tylko brak przycisku w UI. Wskaźnik można zmienić wyłącznie operacją transakcyjną.
- Odczyt publiczny zwraca wyłącznie `site_id`, identyfikator/numer aktualnej publikacji, wersję formatu, jej treść i czas publikacji. Nie zwraca `owner_id`, e-maila, metadanych draftu, listy historii, prywatnych czasów edycji ani treści historycznych snapshotów. Stary identyfikator snapshotu nie omija aktualnego wskaźnika. Nie dodawać listowania wszystkich stron.
- Wystawione funkcje preferencyjnie `SECURITY INVOKER`; domyślne `EXECUTE` dla `PUBLIC` odebrane, uprawnienia przyznane tylko wskazanym rolom i operacjom. Jeśli zamknięcie bezpośredniego DML wymaga uprzywilejowanego wykonania, właściwa funkcja `SECURITY DEFINER` musi być w niewystawionym schemacie za wąską fasadą RPC. Ma mieć stały bezpieczny `search_path`, kwalifikowane nazwy obiektów, jawny zakres własności i ograniczonego właściciela NOLOGIN bez SUPERUSER/BYPASSRLS, niebędącego właścicielem tabel. RLS pozostaje egzekwowane. Odrębny minimalny zakres odczytu publicznego nie może dawać uprawnień zapisu. Nie używać `SECURITY DEFINER` jako sposobu naprawiania nieznanego błędu uprawnień.
- Każdy pomocniczy widok musi respektować RLS, np. przez `security_invoker` w obsługiwanej wersji PostgreSQL, lub pozostać niedostępny dla klienta. Uwzględnić funkcje pomocnicze, domyślne granty i wszystkie wystawione interfejsy API. Nie wystawiać tabel przez Realtime.
- Zwykła aplikacja korzysta z istniejącego klienta publishable z sesją użytkownika. Bez nowych kluczy service_role/secret, poświadczeń bazy w runtime ani roli omijającej RLS. Administracyjny użytkownik migracji nie jest tożsamością testującą izolację.

## 6. Integracja z aplikacją i środowiskiem

Kod po akceptacji według funkcjonalności, np. `src/features/sites/` z modułami server-only i typami; migracje w `supabase/migrations`, testy w `tests`. Nie budować teraz dashboardu, formularza edycji ani podglądu strony. Ekran /app z Auth ma zachować dotychczasowe działanie. Nie dodawać ogólnodostępnego debug API, przełącznika właściciela ani endpointów do przygotowania danych testowych.

Każda przyszła akcja Next.js wymaga aktualnej zweryfikowanej tożsamości według MS-03-01, potwierdzonego konta, walidacji argumentów, właściwego Origin/CSRF i autoryzacji po stronie bazy. Identyfikator właściciela uzyskać po stronie serwera. Publiczne pobranie danych musi używać kontekstu `anon`, a nie sesji zalogowanego właściciela. Odpowiedzi prywatne i odczyt aktualnej publikacji na tym etapie `no-store`; nie wdrażać cache CDN/ISR lub unieważniania cache przed kontraktem publicznego serwowania stron. Brak rozróżnienia błędu, które ujawniałoby istnienie cudzej prywatnej strony.

LOCAL i PREVIEW zachowują wspólny dedykowany Supabase `multisport-wix` zgodnie z MS-01-03; przyszłe PRODUCTION odrębne. Nie tworzyć płatnego projektu, gałęzi bazy ani usług. Nie zmieniać Access, DNS, SMTP, polityki potwierdzeń Auth lub limitów poczty. Nie kopiować sesji użytkownika ani przekazywać sekretów w czacie, repozytorium lub raportach.

Przed zastosowaniem migracji zweryfikować projekt docelowy, istniejący schemat oraz historię migracji. Zmiany tylko przez wersjonowane, sprawdzone migracje, ze spójnym zapisem historii na hostowanym projekcie. Sprawdzić możliwość odtworzenia na czystej izolowanej bazie testowej; nie wykonywać resetu wspólnego hostowanego Supabase. Nie zmieniać innych projektów lub istniejących kont Auth.

## 7. Wyłączenia

Renderer i silnik JSONB stron, pełny schemat treści biznesowych, POWER/BALANCE/ELITE, kreator, onboarding firmy, dashboard, profile/firmy/organizacje/role współpracowników, wiele stron na właściciela, transfer własności, usuwanie kont i stron, slugi/domeny/subdomeny, routing publicznych stron, media/Storage/R2, leady, statystyki, AI, Stripe, plany FREE/PRO, limity handlowe, integracje i produkcja. Brak nowych zasobów płatnych. Nie zmieniać komponentów, CTA, stylów ani układu landing (`src/features/landing/**`, `src/app/page.tsx`, globalne tokeny). Nie rozszerzać odebranego Auth.

## 8. Testy i kryteria odbioru po akceptacji

Testy korzystają z rzeczywistego PostgreSQL/Supabase. Wymagane dwie odrębne kontrolowane tożsamości A i B oraz rzeczywisty kontekst `anon` — dwa okna tego samego konta nie dowodzą izolacji właścicieli. Używać wyłącznie danych syntetycznych, bez danych klientów. Nie wyłączać RLS, potwierdzania e-maila lub ograniczeń infrastruktury dla pozytywnego wyniku.

1. **Model i odtwarzanie:** migracje przechodzą na czystej izolowanej bazie i docelowym PREVIEW; PK/FK/UNIQUE/NOT NULL, indeksy, prywatny schemat, RLS i granty są zgodne z kontraktem. Równoległe tworzenie daje jedną stronę i jeden draft na właściciela. Brak osierocenia lub wskaźnika do cudzej publikacji.
2. **Macierz dostępu:** A ma pozytywny odczyt i zapis swoich danych; B własnych. Próby A na danych B i odwrotnie odrzucone. Pokryć brak filtrów, cudze ID i powiązania, zmianę właściciela, raw REST/RPC, INSERT/UPDATE/DELETE/upsert oraz dostęp do funkcji pomocniczych. Sprawdzić skutki w bazie — HTTP 2xx lub zero zmienionych wierszy nie jest samo w sobie sukcesem zapisu.
3. **Anon i projekcja:** brak dostępu do prywatnych tabel, draftów i historii; przed publikacją brak zasobu. Po publikacji anon i B widzą wyłącznie aktualną dozwoloną projekcję A; brak owner_id i prywatnych danych także w zapytaniu bez jawnej listy kolumn. Po nowej publikacji starszy snapshot nie staje się publicznie dostępny przez bezpośrednie ID; po wycofaniu brak danych publicznych. Prawa właściciela do jego historii pozostają.
4. **Cykl życia:** utworzenie → zapis draftu v1 → publikacja P1 → zapis draftu v2 bez zmiany P1 → publikacja P2 → przywrócenie P1 do nowego draftu bez zmiany P2 → jawna publikacja nowego snapshotu → wycofanie. Weryfikować dokładną treść, rewizje, wskaźnik i niezmienność historii. Ponowienie publikacji tej samej rewizji nie duplikuje snapshotów.
5. **Konflikty i atomowość:** dwa równoległe zapisy tej samej rewizji nie gubią danych; publish/save, dwa publish oraz publish/withdraw mają jednoznaczne, udokumentowane rezultaty zgodne z oczekiwaną rewizją/wskaźnikiem. Błąd w transakcji nie pozostawia częściowego snapshotu lub zmienionego wskaźnika. Czytelnik nigdy nie widzi mieszanego dokumentu.
6. **Walidacja i niezmienność:** nieobsługiwana wersja, błędny typ JSONB, dokument ponad limit, pusty publish oraz próba edycji/kasowania snapshotu są odrzucone również poza warstwą Next.js. Próba opublikowania/przywrócenia cudzych lub nieistniejących danych nie zmienia stanu.
7. **Dowody RLS:** pozytywne i negatywne testy API z prawdziwymi sesjami A/B i anon, bez service_role. Izolowane testy SQL/pgTAP z przełączaniem ról i claims mogą uzupełniać dowody polityk, ale są jawnie tak opisane i nie zastępują rzeczywistego Auth/API. Nie logować tokenów, haseł, linków e-mail ani prywatnych dokumentów.
8. **Aplikacja i jakość:** typecheck, lint, Next build, OpenNext build:preview i CI dry-run; istniejące testy Playwright Auth i regresja landing bez osłabiania. W PR testy bazy na izolowanym lokalnym stosie bez sekretów hostowanego projektu; testy hostowane tylko w zaufanym środowisku. Przegląd Supabase advisors i wyjaśnienie/usunięcie problemów wprowadzonych przez podetap. Brak nowych zależności bez potrzeby i aktualizacji pakietów hurtowo.
9. **PREVIEW i raport:** realne testy macierzy oraz cyklu życia na hostowanym dedykowanym projekcie po wdrożeniu integracji, zgodny SHA, noindex/Access i dotychczasowe Auth/landing zachowane. Raport zawiera komendy, exit codes, wersje, środowiska, SHA/migracje i wyniki każdego scenariusza, bez sekretów. Niewykonane testy oznaczyć jako niewykonane z przyczyną. Nie ogłaszać kompletnej izolacji na podstawie builda, HTTP 200 lub testu administratora.

To odbiór techniczny: diagram relacji lub ich tabela, jawna macierz uprawnień i odtwarzalne dowody na rzeczywistym PREVIEW. Nie ma nowego UI do akceptacji wizualnej; nie tworzyć ekranu demonstracyjnego zamiast testów danych. Jeśli infrastruktura blokuje część dowodów, opisać blokadę na tej samej karcie i przedstawić właścicielowi decyzję odbiorową, bez zmieniania zabezpieczeń dla zielonego wyniku.

## 9. Git, wdrożenie, rollback i odbiór

Po wyraźnej akceptacji: „Pomysły” → „Zatwierdzone” → „W realizacji”, aktualny `origin/main`, osobna gałąź implementacji `ms-03-02-owner-site`. Małe commity z ID, jedna karta, brak force-push i nadpisywania cudzych zmian. Migracje i powiązane granty podlegają temu samemu PR co kod. Aktualizować kartę przy zmianie, blokadzie, migracji, PR, wdrożeniu i odbiorze.

Przed merge aktualny main i pozytywne wymagane CI. Akceptacja realizacji tego kontraktu obejmie zastosowanie opisanych migracji tylko w dedykowanym LOCAL/PREVIEW oraz wdrożenie przez istniejącą ścieżkę PREVIEW; nie obejmie produkcji ani zmian infrastruktury poza modelem danych. Dokumentować kolejność migracja → zgodny kod → runtime i sposób zatrzymania niezgodnego wdrożenia. Sprawdzić rollback aplikacji: poprzedni kod Auth ma działać z dodanym schematem, bez odczytu nowych tabel.

Nie usuwać tabel z danymi ani kont w rollbacku. Stosować korektę do przodu lub bezpieczne odebranie nowym operacjom dostępu, przywrócenie zgodnego kodu i zachowanie danych. Destrukcyjny rollback hostowanego schematu wymaga odrębnej decyzji właściciela. Dane testowe usuwać wyłącznie z jednoznacznie oznaczonego, własnego zestawu; nigdy resetem wspólnego projektu.

„Do odbioru” po wdrożeniu i przedstawieniu prawdziwych wyników. „Odebrane” i ACCEPTANCE.md dopiero po decyzji właściciela. Nie przenosić automatycznie akceptacji tego projektu kontraktu na odbiór implementacji. Następny podetap — kontrakt silnika i walidacji dokumentu strony — wymaga oddzielnej zgody.

## 10. Dokumentacja do ponownej weryfikacji przy realizacji

Przy przygotowaniu kontraktu wykorzystano skille Supabase oraz Supabase Postgres Best Practices (RLS, minimalne uprawnienia, FK/indeksy i transakcje). Przed kodowaniem ponownie sprawdzić aktualną dokumentację i zgodność z zastanymi wersjami:

- [Supabase — changelog](https://supabase.com/changelog.md).
- [RLS i role](https://supabase.com/docs/guides/database/postgres/row-level-security).
- [Zabezpieczenie Data API](https://supabase.com/docs/guides/api/securing-your-api).
- [Funkcje bazodanowe i uprawnienia](https://supabase.com/docs/guides/database/functions).
- [Migracje](https://supabase.com/docs/guides/deployment/database-migrations).
- [Testy bazy](https://supabase.com/docs/guides/database/testing).
- [PostgreSQL — ograniczenia](https://www.postgresql.org/docs/current/ddl-constraints.html) oraz [izolacja transakcji](https://www.postgresql.org/docs/current/transaction-iso.html).
