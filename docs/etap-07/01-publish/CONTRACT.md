# MS-07-01 — Publikacja i adresacja stron klientów

Wersja **1.0 — kompletny kontrakt wykonawczy i decyzje D01–D09 ZATWIERDZONE przez właściciela 29.12.2026.** Nie jest to odbiór implementacji.
Wykonawca: Codex. [Karta Trello](https://trello.com/c/YmAdJqxy).
Właściciel polecił pełną realizację w rozmowie „MS-07-01 — REALIZACJA KONTRAKTU PUBLIKACJI STRON”. PR #43 scalono przed implementacją jako `a6df910f3fe27ae6e82d2bb2342049e2cef6fe02`; gałąź `ms-07-01-publish` utworzono od tego aktualnego main przy czystym katalogu pracy. Osobna zgoda nadal wymagana na konkretne granty kontrolowanych kont PREVIEW.
Dokumentacja: `docs/etap-07/01-publish/`. Projekt na `docs/ms-03-03-audit-ms-07-01`; przyszła gałąź implementacji: `ms-07-01-publish`, od aktualnego main po zgodzie.

## 1. Cel, źródła i bramka rozpoczęcia

Klient ma jawnie opublikować kompletną stronę utworzoną w odebranym kreatorze i otrzymać rzeczywiście działający adres. Zatwierdzony model produktu: **FREE — `https://www.multisport.pl/twojanazwa`; PRO — `https://twojanazwa.multisport.pl`**. Te adresy opisują docelową produkcję, nie deklarują jej obecnej dostępności ani zgody na DNS lub wdrożenie.

Wykorzystać istniejące `sites`, `site_drafts`, `site_publications`, wskaźnik aktywnego snapshotu, RPC/CAS/RLS i `PageRenderer`. Nie budować drugiego modelu publikacji, drugiego dashboardu ani nowego silnika. Dashboard nadal ma dokładnie **Moja strona** i **Kontakty z witryny**. Edycja pozostaje odebranym kreatorem.

Podstawa przed przyszłą realizacją: AGENTS.md, [Master Contract](../../MASTER-CONTRACT.md), ten dokument i karta, [model/RLS i odbiór MS-03-02](../../etap-03/02-owner-site/ACCEPTANCE.md), [audyt MS-03-03](../../etap-03/03-page-engine/REVIEW.md), kontrakty/odbiory POWER/BALANCE/ELITE, [kreator](../../etap-05/01-builder/ACCEPTANCE.md), [kontrakt MS-06-01](../../etap-06/01-client-dashboard/CONTRACT.md), jego aktualny raport i [decyzja FREE/PRO](../../etap-02/08-pricing/CONTRACT.md). MS-03-03 odebrany technicznie osobną decyzją D09, z ograniczeniami opisanymi w [ACCEPTANCE.md](../../etap-03/03-page-engine/ACCEPTANCE.md); nie odbiera to całego MS-06-01. Historyczny PR #35 zamknąć bez scalania. Nie przebudowywać silnika; brakujące dowody A/B/anon są obowiązkowe w MS-07-01.

**Bramka wykonawcza:** właściciel zatwierdził wszystkie decyzje D01–D09 (§10). Przed kodowaniem wymagana końcowa akceptacja tego zapisanego kontraktu i jego obecność w aktualnym main, status karty Zatwierdzone oraz weryfikacja zależności. Nie ma zgody na produkcję, nowe koszty, zmiany DNS, publicznej konfiguracji Cloudflare ani granty na niekontrolowanych kontach. Blokady raportować jawnie.

## 2. Stan istniejący i niezbędne rozszerzenia

Punkt odniesienia projektu: main `7a2b531d2794956562d57b83efe584148b569058`, zawierający odbiór MS-05-01 po PR #42. Istnieją:

- jedna strona na potwierdzonego właściciela, osobny draft i niezmienne snapshoty;
- `site_publish(site, expectedRevision)` z pełną walidacją i idempotencją tej samej rewizji, `site_restore` do draftu, `site_withdraw` z oczekiwanym aktywnym snapshotem, `site_history` oraz anonimowa projekcja `site_current_publication`;
- kanoniczny schemat JS/SQL, pełne minimum biznesowe oraz walidacja referencji mediów właściciela w bazie;
- trzy odebrane style i piętnaście palet, rzeczywiste podglądy, prywatny R2 i odczyt `media_current` ograniczony RLS do mediów aktywnego snapshotu;
- prywatne trasy `/app`, `/app/edytuj`, `/app/podglad`, które nie są publicznymi adresami klienta.

Brakuje komercyjnej adresacji, jej rezerwacji i uprawnień, publicznych tras HTML oraz jawnego cyklu publikacji w UI. Obecne RPC nie stanowią jeszcze egzekwowania przyszłego adresu/planu. Rozszerzenia mają być minimalne i addytywne: rejestr adresów/wariantów i zaufane uprawnienie oraz minimalna centralna konfiguracja reklamy FREE, nie kopia payloadu lub historii. Żadnych zmian zastosowanych migracji i masowego przepisywania starych danych.

Istniejąca publikacja techniczna bez zarezerwowanego adresu nie dostaje go automatycznie. Jej historia i ograniczona projekcja RPC pozostają kompatybilne. Nowe operacje klienta podlegają zatwierdzonym regułom adresacji także przy bezpośrednim RPC, bez możliwości obejścia przez starszy endpoint. Dokładne dostosowanie istniejącego RPC i testów kompatybilności opisać przed migracją; nie usuwać starych snapshotów w celu przejścia testu.

## 3. Adresacja — reguły zatwierdzone

### Slug i normalizacja (D1)

Obowiązujący slug: **3–40 znaków ASCII**, małe `a–z`, cyfry i pojedyncze myślniki wewnątrz; początek i koniec alfanumeryczny, przynajmniej jedna litera. Wspólne reguły dla ścieżki FREE i etykiety subdomeny PRO. Bez kropki, podkreślenia, ukośników, portu, `@`, `%`, białych znaków wewnątrz, znaków kontrolnych, emoji, `xn--` lub dowolnego URL. Nie przyjmować pełnego adresu jako slugu.

UI może zasugerować nazwę: trim, lowercase, jawna transliteracja polskich liter (`ą→a`, `ć→c`, `ę→e`, `ł→l`, `ń→n`, `ó→o`, `ś→s`, `ź/ż→z`), zamiana odstępów na myślnik i scalenie myślników. **Wynik widoczny i potwierdzany przez użytkownika**, bez cichego obcinania lub dopisywania numeru przy kolizji. Inne znaki wymagają poprawy, a nie przypadkowej utraty informacji. Baza i serwer przyjmują wyłącznie postać kanoniczną i stosują identyczne reguły; same sugestie w UI nie rezerwują adresu. Próby podwójnego kodowania, traversal, niepoprawne Unicode i adresy podobne do hosta są odrzucane.

### Unikalność, rezerwacja i nazwy zastrzeżone (D2)

**Jedna globalna przestrzeń slugów FREE/PRO w danym środowisku**. `anna` zarezerwowane przez A nie może trafić do B ani pod ścieżką, ani subdomeną. Ułatwia przyszłą zmianę uprawnienia bez podszycia pod dawny adres. Jedna bieżąca nazwa na stronę; stare aliasy nie są dodatkowymi stronami.

Jawne „Zarezerwuj adres” na istniejącej własnej stronie tworzy trwałą rezerwację w transakcji. GET/sprawdzenie dostępności/niedokończony formularz niczego nie rezerwują. Unikalny indeks/constraint w PostgreSQL rozstrzyga wyścig — wynik sprawdzenia dostępności nie jest gwarancją. Dwie zwykłe sesje A/B rezerwujące jednocześnie ten sam slug: jeden sukces, jedna kontrolowana kolizja bez skutków ubocznych. Serwer nie wysyła do przeglądarki właściciela kolidującej nazwy. Operacja jest ponawialna dla tego samego właściciela i oczekiwanego stanu.

Zablokować co najmniej nazwy tras i infrastruktury: `app`, `api`, `auth`, `logowanie`, `rejestracja`, `odzyskaj-haslo`, `ustaw-haslo`, `page-engine`, `power`, `balance`, `elite`, `design-system`, `p`, `p-pro`, `www`, `multisport`, `admin`, `support`, `pomoc`, `kontakt`, `kontakty`, `cennik`, `szablony`, `mail`, `email`, `smtp`, `ftp`, `cdn`, `assets`, `static`, `media`, `status`, `preview`, `staging`, `test`, `localhost`, `autodiscover`, `wpad`, `robots`, `sitemap`, `favicon`. Lista jest wspólna dla walidacji serwera/DB, wersjonowana i rozszerzalna wyłącznie bez przejęcia istniejącego legalnego adresu. Odrzucać prefiksy techniczne `_`/`.` i wszystkie kolizje z rzeczywistymi trasami/plikami root, w tym `_next`, `.well-known`, robots/sitemap/favicon z rozszerzeniami. Przed implementacją zinwentaryzować aktualne i planowane trasy; ta lista nie zastępuje testu routingu. Landing i jego ścieżka `/` nie zmieniają się.

Do ochrony przed masowym blokowaniem nazw: rezerwacja tylko po potwierdzonym Auth i utworzeniu własnego draftu, jedna bieżąca rezerwacja, limit prób zapisujących na właściciela w bazie (10/min), ograniczony rozmiar i brak publicznego masowego endpointu wyszukiwania. Nie ujawniać listy tenantów.

### Niezmienność slugu i przejście pakietu (D03/D07)

Po pierwszej komercyjnej publikacji slug zostaje trwale przypisany do strony. Blokada w bazie obowiązuje także po withdraw, restore, revoke, zmianie pakietu oraz przy surowym RPC. Nie udostępniać samoobsługowej zmiany opublikowanego kiedykolwiek slugu, listy aliasów slugów, cooldownu 30 dni ani mechanizmu odzyskiwania historycznych nazw. Przed pierwszą publikacją klient może jawnie skorygować swoją rezerwację w atomowej operacji z kontrolą oczekiwanego stanu i unikalności; nie może rezerwować wielu nazw jednocześnie. Szczegóły zwolnienia pierwotnej nieopublikowanej rezerwacji: bez automatycznego przejęcia przy błędzie; zwolnienie wyłącznie w tej samej transakcji skutecznej korekty. Po pierwszej publikacji wyjątkowa zmiana tylko przez operatora na osobną decyzję właściciela produktu; nie budować jej mechanizmu, UI ani polityki starych slugów w tym etapie. Wycofanie nie zwalnia slugu. Usunięcie konta, spory i retencja nazw do osobnego rozstrzygnięcia przed produkcją.

Zmiana FREE↔PRO nie jest zmianą slugu. Przy nadaniu PRO bieżąca publikacja FREE pozostaje w dotychczasowym wariancie do jawnej operacji klienta. Po aktywacji PRO dotychczasowy adres FREE tego samego slugu przekierowuje jednym 308 do aktywnego PRO; tylko dla ważnego uprawnienia i aktywnej publikacji, bez query, łańcuchów i zewnętrznych hostów. Po revoke/wygaśnięciu PRO lub withdraw nieuprawniony adres i media zwracają 404; brak automatycznej migracji lub publikacji FREE. Po jawnej zgodnej publikacji FREE dawny PRO bez uprawnienia nadal 404. Ponowny grant nie aktywuje sam starego adresu; klient świadomie wybiera wariant. Wszystkie operacje chronione transakcją/CAS. Szczegóły §7.

## 4. Cykl publikacji i współbieżność

| Operacja klienta | Wymagana semantyka |
| --- | --- |
| Pierwsza publikacja | Jawny przycisk po zapisie draftu i rezerwacji właściwego adresu. Serwer i baza sprawdzają kompletność, bezpieczną treść, dostępność własnych gotowych mediów, legalny styl/paletę, uprawnienie i adres. Brak zapisanej strony lub niepełny draft: odmowa z listą braków, bez snapshotu i aktywacji. |
| Ponowna publikacja | Osobne potwierdzenie „Opublikuj zmiany”; nowy niezmienny snapshot bieżącej oczekiwanej rewizji. Idempotentne ponowienie tej samej rewizji nie duplikuje historii. Publiczny odczyt przełącza się atomowo; nie składa sekcji z dwóch rewizji. |
| Edycja i zapis wyglądu | Nadal zapisują wyłącznie draft, bez zmiany treści, mediów lub adresu aktywnej publikacji i bez purge niepowiązanych danych. Niezapisane pola nie są publikowane. |
| Wycofanie | Jawne potwierdzenie z oczekiwanym aktywnym snapshotem; `site_withdraw` usuwa aktywny wskaźnik, zachowuje historię, media i adres. Strona i media przestają być dostępne przez publiczną granicę. Ponowienie po wycofaniu jest bezpieczne. |
| Przywrócenie wersji | Właściciel wybiera własny historyczny snapshot i świadomie zastępuje draft przez istniejące `site_restore` z CAS. Aktywna publikacja pozostaje bez zmian. Dopiero osobna jawna publikacja uaktualnionego draftu przywraca treść publicznie. Nieobsługiwane legacy: odmowa bez modyfikacji historii. |

Publikacja nie może domyślnie zapisać brudnego kreatora lub uzupełnić braków fikcyjną ofertą/demo. Pełne minimum z kanonicznego schematu: nazwa/opis, 1–6 kompletnych usług, zdjęcie główne z alt, co najmniej jeden kanał kontaktu i poprawny appearance. Dla nowych stron klienta wymagane własne gotowe zdjęcie; demo i reference pozostają zgodnością historyczną, a nie oferowanym nowym stylem publikacji (D6).

Każda mutacja identyfikuje właściciela z potwierdzonej sesji; Origin, RLS i ograniczone role pozostają obowiązkowe. **Baza egzekwuje uprawnienie/adres/kompletność także przy surowym `site_publish` i starszych publicznych RPC**, nie tylko w nowym handlerze Next. `site_restore` nadal nie publikuje. Mutacja nie może wybierać właściciela przez body/query/Host.

Rozszerzyć istniejące operacje minimalnie o kontrolę oczekiwanego stanu adresu/uprawnienia/aktywnej publikacji tam, gdzie sama rewizja draftu nie wystarcza. Stara karta nie może ponownie aktywować wycofanej publikacji lub zmienić adresu po nowszej decyzji bez wykrycia konfliktu. Nie ignorować oczekiwanego stanu przez opcjonalne parametry domyślne. Dla ponowienia odróżnić tę samą zakończoną operację od nowej decyzji po withdraw. Zastosować jednolitą kolejność blokad: uprawnienie/własna strona/adres/draft/media w uzgodnionym porządku, bez deadlocków z istniejącymi mutacjami mediów. Projekt transakcji i testy wyścigów przed migracją.

Publikacja, zmiana adresu, revoke uprawnienia i withdraw są atomowe w bazie. Błąd nie zostawia osieroconego snapshotu, przejętej nazwy ani komunikatu sukcesu. Konflikt daje stabilny kod/HTTP 409, zachowuje formularz i wymaga pobrania aktualnego stanu, bez automatycznego nadpisania. Zachować limity dokumentu, numerację, paginację historii i złożony FK wskaźnika. Nowy rejestr nie może tworzyć drugiej historii payloadu.

## 5. Publiczny odczyt HTML i mediów

Resolver adresu rozpoznaje wyłącznie zatwierdzony origin środowiska i kanoniczny slug; zwraca jedynie aktywną publiczną projekcję istniejącego modelu. Następnie walidowany dokument trafia do **tego samego `PageRenderer`** co odebrany podgląd. Bez importowania kreatora, właścicielskiego klienta Supabase, cookies sesji lub danych Auth do publicznego renderera. Nie budować oddzielnej makiety publicznej strony. Nie zmieniać rendererów, CSS i palet trzech szablonów ani strony sprzedażowej.

| Stan | Wymagany wynik |
| --- | --- |
| Prawidłowy aktywny adres | 200 z całym aktualnym snapshotem, właściwym stylem, treścią i mediami. Nigdy dane niezapisanego formularza lub draftu. |
| Nieistniejący slug, sama rezerwacja bez publikacji, withdraw, niedozwolony host lub brak uprawnienia do subdomeny | Jednolite 404 bez ujawniania właściciela i przyczyny prywatnego stanu (D4). Nie 200 z placeholderem ani przekierowanie do Auth/draftu. |
| Błąd bazy/R2 lub niespójny aktywny dokument | Kontrolowane 503, bez fallbacku do poprzedniego snapshotu, demo lub draftu; bez cache błędu i bez szczegółów danych w odpowiedzi. |
| Adres FREE po jawnym przejściu na PRO | 308 wyłącznie według §3; przy braku aktywnej publikacji lub ważnego PRO 404. |

FREE jest pojedynczym segmentem root `www.multisport.pl/{slug}`; PRO wyłącznie pojedynczą etykietą `{slug}.multisport.pl` i ścieżką `/`. Nie obsługiwać dowolnych domen klientów, dodatkowych subdomen ani ścieżek jako stron. Canonical kończy się odpowiednio bez końcowego ukośnika FREE i `/` na subdomenie. Akceptowalne normalizacje, np. końcowy slash lub wielkie litery, mogą przekierować tylko do adresu wynikającego z zaufanej konfiguracji i rejestru; zakazane kody/path muszą być odrzucone przed dekodowaniem do niebezpiecznej postaci.

Nie ufać dowolnemu `Host`, `Forwarded`, `X-Forwarded-Host`/`Proto`, query lub `Origin` jako źródłu domeny/canonical. Dokładna allowlista originów środowiska oraz walidacja pojedynczej etykiety, brak portów poza LOCAL; odrzucać userinfo, trailing dot, podwójne sufiksy, wildcard pasujący do nieznanych stref i wiele wartości nagłówka. Nie wysyłać żądań do adresów użytkownika. Nie wysyłać prywatnych cookies między subdomenami; cookies Auth pozostają dla aplikacji, bez szerokiego `Domain=.multisport.pl`. Publiczny render nie odświeża sesji właściciela i nie zawiera panelu lub identyfikatorów prywatnych w HTML/RSC.

### Media

R2 pozostaje prywatny: bez r2.dev, publicznego bucketu i podpisanych trwałych URL do całego obiektu. Wspólny resolver otrzymuje adapter publiczny mapujący referencje na kontrolowaną trasę mediów aktywnej publikacji. Użyć `media_current`/istniejącej granicy, z kontrolą bieżącego adresu i uprawnienia tam, gdzie jest wymagana. Nie używać właścicielskiego `listMedia()` jako publicznego resolvera.

Każdy publiczny odczyt medium musi ponownie potwierdzić, że gotowe medium należy do **aktualnie aktywnego snapshotu danej strony**. Sam znany UUID, posiadanie kiedyś ważnego URL lub wystąpienie w historii nie daje dostępu. Wycofanie/revoke/dezaktywacja adresu zamyka także alternatywną trasę mediów, nie tylko HTML. Zweryfikować istniejące surowe `media_current` i `site_current_publication`, aby starsza granica nie obchodziła zatwierdzonej polityki. Media użyte w innym nadal aktywnym snapshocie tej samej strony pozostają dozwolone; prywatne drafty i nieaktywna historia są niedostępne dla B i anon.

Obiekty nigdy nie są nadpisywane; historia nadal chroni je przed fizycznym usunięciem. `Content-Type` ze zweryfikowanego rejestru, nosniff, ograniczony strumień i bezpieczne błędy. Bez ujawniania bucketu, sekretów, nazw plików klienta i prywatnego rejestru w odpowiedzi publicznej. Brak nowego uploadu, kompresji lub edytora zdjęć w tym etapie. To, co odwiedzający wcześniej pobrał z legalnej publikacji, nie może zostać zdalnie usunięte z jego urządzenia; testujemy odmowę kolejnych żądań.

### SEO i cache (D4/D8)

Podstawowe SEO wyłącznie z aktywnego snapshotu: jeden tytuł oparty na nazwie, description z krótkiego opisu, `lang=pl`, canonical do prawdziwego aktywnego adresu środowiska. Jawne przełączenie wariantu adresu aktualizuje canonical; bez metadata z draftu/Auth i bez nieweryfikowalnych ocen/JSON-LD. Nie dodawać osobnych pól kreatora. Ogólne metadane/oznaczenie platformy w publicznej otoczce nie mogą zmienić odebranych layoutów; oznaczenie i reklama FREE zgodne z §7.

Obowiązuje: **dynamiczny odczyt i `Cache-Control: no-store` dla HTML, odpowiedzi adresacji, mediów, aliasów oraz 404/503**, bez ISR, współdzielonego Data Cache/CDN lub trwałego 308. Publikacja/withdraw/zmiana adresu muszą działać od następnego żądania po commit; nie polegać wyłącznie na lokalnym `cache.delete` w jednym regionie Workera. Sprawdzić również Next client Router Cache i historię przeglądarki; mutacje odświeżają stan dashboardu. Jeśli koszt/wydajność wymusi cache, potrzebny osobny zatwierdzony projekt kluczy `(środowisko, host, slug, aktywny snapshot)`, TTL i skutecznego globalnego unieważniania; brak takiej zgody nie pozwala dodać stale-while-revalidate do prywatnych lub wycofanych mediów. Nagłówki 304/ETag/range nie mogą ominąć sprawdzenia aktywnego stanu.

PREVIEW: niezmiennie Access i `noindex, nofollow` w metadanych i nagłówkach, robots blokujący indeksację. Canonical nie może wskazywać nieistniejącej produkcyjnej strony. Produkcyjne index/follow dopiero po osobnej zgodzie na release; prywatne `/app` i katalogi techniczne nigdy nie są indeksowane.

## 6. Integracja w istniejącym dashboardzie

W Mojej stronie dodać wąski blok publikacji: stan/braki, pole slugu i rezerwacja/korekta przed pierwszą publikacją, jawny wybór uprawnionego wariantu FREE/PRO, jawne **Opublikuj / Opublikuj zmiany**, **Wycofaj publikację**, dostęp do paginowanej historii i **Przywróć do wersji roboczej**. Zachować ostrzeżenia i potwierdzenia skutków, wskaźnik oczekiwanej rewizji oraz dostępność klawiaturą/fokusu. Bez nowej pozycji menu i bez modyfikacji pięciu kroków kreatora.

Statusy z rzeczywistych danych: wersja robocza, opublikowana, opublikowana z nieopublikowanymi zmianami; wycofana publikacja bez publicznego URL aktywnej strony. Widoczna data i numer faktycznie aktywnego snapshotu. Przy brudnym formularzu wyglądu lub otwartym niezapisanym kreatorze publikowany jest tylko jawnie wskazany zapis; przed potwierdzeniem wyjaśnić konieczność zapisu, bez ukrytej mutacji.

**Rzeczywisty adres, Otwórz stronę, Kopiuj adres i QR** pojawiają się wyłącznie dla aktywnej, rozwiązywalnej publikacji z właściwym uprawnieniem. Nie udawać działającego linku dla samej rezerwacji. Kopiowanie ma uczciwy wynik błędu/sukcesu. QR generowany lokalnie z dokładnie tego adresu, bez zewnętrznej usługi i śledzenia; po zmianie adresu zgodny z nowym canonical. Odbiór obejmuje rzeczywiste zdekodowanie QR i otwarcie adresu na właściwym tenantcie, nie tylko obecność obrazka.

Zakaz QR do /app/podglad, katalogów szablonów lub wymyślonej domeny. D08 jawnie doprecyzowuje MS-06-01: testowy QR do rzeczywistej aktywnej projekcji publikacji na chronionym PREVIEW jest dozwolony i oznaczony jako testowy. QR produkcyjny dopiero po uruchomieniu prawdziwego produkcyjnego adresu. Pobieranie QR, kopiowanie i otwarcie muszą działać; test dekodowania, weryfikacja środowiska i właściwego tenanta.

## 7. Uprawnienia, zmiana pakietu i centralny box reklamowy FREE (D05–D07)

### Uprawnienia

Trwały prywatny rejestr FREE/PRO w Supabase poza dokumentem i snapshotem: właściciel/strona, pakiet, źródło, aktor, data nadania i cofnięcia, opcjonalny termin ważności i historia. Nowy klient domyślnie FREE; brak rekordu może oznaczać wyłącznie FREE, a błąd odczytu nie może przyznać uprawnień (odmowa/503). Operator może nadawać PRO czasowo lub bezterminowo i cofać je na podstawie wyraźnej decyzji właściciela produktu. Operacje audytowane, wąska autoryzacja, brak publicznego RPC do grantów, self-upgrade, edytowalnego user_metadata jako źródła, service_role w runtime i dodatkowego panelu operatora. Stripe w etapie 09 zasili ten sam rejestr; nie udawać płatności ani dostępności przyszłych dodatków. Testowe granty izolowane jako fixture; dla rzeczywistych kontrolowanych kont PREVIEW uzyskać osobną zgodę na konkretny grant. A/B testować zwykłymi sesjami, nie administratorem.

Wszystkie trzy odebrane style, 15 palet, własne zdjęcie i logo dostępne w obu pakietach. Nowa komercyjna publikacja wymaga własnego gotowego zdjęcia i jednego z trzech stylów; reference/energy oraz demo pozostają dla zgodności/testów, nie jako nowe komercyjne publikacje. FREE z zawartością pricing/gallery wymagającą PRO: odmowa w bazie i jasny komunikat, bez kasowania draftu, historii lub mediów. PRO może publikować istniejące poprawne dane. Nie budować nowych kontrolek galerii/cennika ani przyspieszać AI/statystyk. Jeżeli po utracie PRO dokument nie spełnia FREE i odebrany kreator nie pozwala go dostosować, zgłosić tę konkretną blokadę do decyzji właściciela; nie usuwać ani nie maskować danych po cichu.

### Zmiana pakietu

Grant PRO odblokowuje uprawnienia; klient jawnie potwierdza przejście na adres PRO z tym samym slugiem. Do tego czasu aktywna publikacja w wariancie FREE nadal jest FREE (w tym branding/box). Po świadomym przełączeniu obowiązuje reguła 308 z §3 i brak reklam. Operacja nie publikuje niezapisanych zmian ani nowszego draftu bez odrębnego jawnego potwierdzenia publikacji. Revoke/wygaśnięcie PRO zamyka nieuprawnioną subdomenę i jej media; nie migruje automatycznie do FREE, nie usuwa danych. Klient jawnie publikuje zgodną wersję FREE. Historia, draft, slug, media, galeria, cennik i przyszłe historyczne statystyki zachowane. Ponowny grant pozwala odzyskać ten sam wariant PRO przez jawną operację, bez automatycznego ponownego udostępnienia. Sprawdzać uprawnienie w bazie w każdej mutacji i odczycie, także starszym RPC; wyścig z revoke nie może udostępnić PRO po cofnięciu. Okresy łaski, rozliczenia i powiadomienia – etap 09.

### Centralnie zarządzany box reklamowy (D06 C+)

Cel: wszystkie strony FREE mogą promować Multisport, Fitguru, Venoos lub inną kampanię zatwierdzoną przez operatora. Jeden responsywny, wyraźnie oznaczony jako reklama box pod właściwą treścią klienta, poza niezmienionym PageRenderer i CSS trzech szablonów. Bez overlay, sticky, popup, ingerencji w CTA klienta i zewnętrznych skryptów. Niewielkie oznaczenie Multisport z linkiem do kreatora pozostaje na FREE niezależnie od kampanii; PRO nie renderuje ani nie pobiera boxu lub brandingu. Dokładną stylistykę dopasować do istniejącego Design Systemu i przedstawić do odbioru właścicielowi (koncepcja nie była zatwierdzeniem pikselowego designu).

Minimalna centralna konfiguracja Supabase niezależna od danych tenantów, draftów i snapshotów: identyfikator kampanii, stan aktywności, grafika, nagłówek, opis, etykieta CTA i docelowy URL HTTPS; umożliwić włączenie, wyłączenie i edycję zaufanemu operatorowi, maksymalnie jedna kampania aktywna globalnie w środowisku, wymuszone transakcyjnie. Audyt aktora, czasu i zmiany; ograniczona operacja operatorska poza runtime, bez dodatkowego panelu. Brak uprawnień zapisu dla zwykłych użytkowników i anon, nawet surowym RPC. Publiczny odczyt tylko bezpiecznych pól aktualnej aktywnej kampanii dla aktywnej publikacji FREE; brak dostępu do metadanych administracyjnych i nieaktywnych kampanii. Właściciel FREE nie może wyłączyć ani zastąpić reklamy. Zmiana kampanii działa od następnego żądania, bez ponownego publish, zmian snapshotów/draftów i bez cache.

Grafika wyłącznie z zatwierdzonych zasobów platformy (istniejące zasoby/repo lub bezpieczny odrębny zakres istniejącego magazynu; bez nowego bucketu i bez dostępu do cudzych zdjęć). Nie używać dowolnego URL obrazu do serwerowego pobierania. Tekst traktować jako plain text, bez HTML/CSS/JS; limity długości i zamknięta walidacja pól w serwerze i bazie. Docelowy URL wyłącznie HTTPS do zatwierdzonych domen kampanii, bez open redirect, javascript/data, userinfo, nieprawidłowych hostów i przekazywania identyfikatorów odwiedzającego. Oznaczenie reklamy, alt, fokus, kontrast i czytelność mobilna obowiązkowe. Bez pikseli śledzących, cookies reklamowych, zewnętrznych skryptów i pomiarów kliknięć/wyświetleń w tym etapie. Jeśli brak aktywnej kampanii, niepoprawna konfiguracja lub odrębna awaria źródła reklamy: brak boxu, zwykłe oznaczenie FREE, bez blokowania prawidłowej strony i bez fallbacku do starej reklamy; raportować błąd techniczny bez danych klientów. Awaria źródła samej publikacji nadal 503.

Kampania testowa wyłącznie syntetyczna lub jawnie zatwierdzona przez właściciela; bez samowolnego uruchamiania rzeczywistych kampanii. Panel kampanii, rotacja, harmonogram, statystyki reklam, sprzedaż powierzchni i reklamy partnerów zewnętrznych są poza MS-07-01 (proponowany przyszły MS-09-04, bez zgody na implementację).

## 8. PREVIEW i przyszła produkcja (D8)

Obecna infrastruktura: `https://multisport-wix-preview.mdziam.workers.dev`, chroniona Access; prywatny bucket `multisport-wix-preview-media` i dedykowany Supabase. Nie zakładać, że dowolne `{slug}.multisport.pl` lub subdomena workers.dev jest skierowana do aplikacji. W tym zadaniu nie sprawdzano możliwości DNS/SSL ani nie tworzono zasobów.

Zgodnie z D08, po końcowej akceptacji wykonawczej uruchomić na obecnym chronionym hoście dedykowane projekcje **`/p/{slug}` (FREE) i `/p-pro/{slug}` (PRO)**, jawnie oznaczone w dashboardzie jako **adres testowy PREVIEW**. Są odczytem aktywnej publikacji, nie aliasem `/app/podglad`; niezalogowany w aplikacji odwiedzający za prawidłowym Access dostaje wyłącznie publiczną projekcję. Rzeczywiście działający adres testowy i jego metadane nigdy nie są przedstawiane jako produkcyjny URL. Rozdzielić originy, rejestry/rezerwacje i dane między środowiskami; rezerwacja PREVIEW nie blokuje nazwy przyszłego klienta w produkcji.

**Ograniczenie:** ścieżka `/p-pro/{slug}` nie dowodzi działania docelowej subdomeny PRO, DNS, certyfikatu lub routingu Host na Cloudflare. Prawdziwy Host sprawdzić w izolowanym Next/Workers przez zatwierdzone lokalne domeny testowe; wynik pozostaje izolowany. Hostowany test docelowego kształtu PRO jest **BLOCKED** bez istniejącego zweryfikowanego hosta testowego lub osobno zatwierdzonej konfiguracji domeny/Access/SSL. Nie oznaczać całej hostowanej adresacji PRO jako PASS po teście ścieżki. Jeśli właściciel wymaga pełnego hostowanego testu subdomen w MS-07-01, trzeba najpierw uzgodnić konkretną infrastrukturę PREVIEW i osobną zgodę na jej konfigurację. Nie używać do tego produkcyjnych domen klientów.

D08 dopuszcza QR wyłącznie do rzeczywistej aktywnej projekcji publikacji PREVIEW jako test; żaden QR do prywatnego podglądu lub fikcyjnej produkcji. Hostowane rzeczywiste subdomeny pozostają BLOCKED i obowiązkową bramką przed produkcją, nie blokadą odbioru MS-07-01 w zatwierdzonym zakresie PREVIEW. Produkcyjny QR/URL poza wdrożeniem.

Do odbioru technicznego: dokładny SHA Workera, realne URL dashboardu, strony i mediów, Access/noindex, odrębne macierze LOCAL/izolowane CI/hostowane API/prywatne UI/odczyt publicznej projekcji. Anon oznacza brak sesji aplikacji, nie obejście Access. Żadnych nowych płatnych zasobów, DNS lub produkcji.

## 9. Bezpieczeństwo, testy i kryteria odbioru przyszłej realizacji

Wyłącznie kontrolowane, potwierdzone konta A/B i syntetyczne treści/obrazy; żadnych danych klientów. Anon bez Auth, normalna ochrona Access. Poświadczenia przez bezpieczne lokalne wejście, nie w czacie, Git, Trello, argumentach CLI, screenshotach lub trace. Administracja bazy służy wyłącznie odtworzeniu izolowanej infrastruktury/uprawnienia, nigdy jako dowód RLS zwykłego użytkownika.

| Obszar | Wymagany dowód |
| --- | --- |
| Slugi i routing | Ten sam korpus aplikacja/DB: granice 3/40, normalizacja i potwierdzenie wyniku, znaki polskie, case, whitespace, myślniki, kropki, Unicode/punycode, `%2f`, podwójne kodowanie, `..`, zastrzeżone nazwy, rzeczywiste trasy i pliki. A/B równocześnie rezerwują to samo; idempotencja, atomowa korekta przed pierwszą publikacją, odmowa zmiany slugu po pierwszej publikacji także po withdraw/revoke/restore i surowym RPC, brak przejęcia obcego. |
| Publikacja | Niepełny dokument, nielegalny styl/paleta, obce/niegotowe/brakujące medium, brak adresu i uprawnienia: odmowa także surowym RPC, stan bazy bez zmian. Pełny dokument: jawny publish, odświeżenie, anonimowy odczyt dokładnie aktywnego snapshotu, idempotencja. |
| Aktualizacja i historia | Zapis treści/appearance/nowego zdjęcia nie zmienia aktywnej publikacji. Ponowny publish zmienia całość atomowo. Restore własnego snapshotu tylko do draftu, następnie osobna publikacja; nieobsługiwane legacy daje odmowę. Brak UPDATE/DELETE historii, porównanie snapshotów przed/po migracji i testach. |
| Wycofanie i adresy | Withdraw zamyka HTML/media/aliasy; rezerwacja zachowana, brak fallbacku. Ponowienie, ponowna jawna publikacja i przywrócenie sprawdzone. Przełączenie FREE/PRO nie zmienia slugu ani ukrycie draftu; FREE→PRO 308 bez łańcuchów/open redirect, revoke/withdraw i nieuprawniony PRO 404; ponowny grant nie reaktywuje sam publikacji. |
| Izolacja | Zwykłe A/B/anon: własny draft, rezerwacje, historia, uprawnienia i media; obce identyfikatory/body/query/Host nie zmieniają właściciela. Brak DML, poprawne FORCE RLS/role/granty. Anon dostaje jedynie aktywną projekcję i jej media; nie prywatną listę stron. |
| Uprawnienia | FREE nie przyznaje sobie PRO przez user_metadata, JWT pola klienta, formularz, RPC lub query. Rzeczywisty grant operatora, odczyt i revoke sprawdzone zwykłą sesją. Wygaśnięcie/revoke podczas publish/read/race daje zatwierdzoną odmowę bez ujawnienia przez starszą projekcję. Bez atrap płatności. |
| Reklama FREE | Jedna aktywna kampania; zwykły A/B i anon nie zmieniają konfiguracji; włączenie/edycja/wyłączenie operatora działa od kolejnego żądania bez zmian draftu/snapshotu. FREE z boxem lub samą stopką, PRO bez obu także w HTML/RSC i żądaniach zasobów. Błędne URL/HTML/grafika, wyścig aktywacji, awaria kampanii, mobilność, fokus/axe, brak śledzenia; przełączenie pakietu i revoke zgodne z D07. |
| Media | Gotowe własne obrazy wszystkich trzech stylów; zgadywany UUID draftu/innego tenanta/historycznego medium odrzucony. Po zmianie snapshotu i withdraw stary URL nie omija aktywnego wskaźnika, także z ETag/range/innym endpointem. Historia zachowuje fizyczny obiekt i blokuje delete. |
| XSS i hosty | Escaping w HTML/RSC, metadanych i linkach; próby HTML/skryptów i niebezpieczne URL są odrzucane lub bezpiecznym tekstem, nigdy wykonane. Host poisoning, Forwarded/X-Forwarded-Host, zły suffix/port/ścieżka, obca domena i wielowartościowe nagłówki nie tworzą canonical/redirect/QR. Brak SSRF i szerokich cookies. |
| Konflikty | Zapis/zapis, publish/save, publish/publish, publish/withdraw, zmiana adresu/publish, revoke/publish, zmiana adresu A/B i restore/save. Kontrolowany konflikt zamiast lost update; ta sama operacja idempotentna, brak reaktywacji po nowszym withdraw przez stare żądanie. |
| Cache i SEO | Rozgrzany odczyt HTML/mediów/aliasów, następnie publish/przełączenie wariantu/withdraw/revoke: następne żądanie nie pokazuje starej treści ani zdjęcia. Brak współdzielenia cache tenantów/originów i prywatnych odpowiedzi, negatywny cache nie ukrywa nowej publikacji. Canonical/title/description z aktualnego snapshotu/adresu, preview noindex/Access. |
| UI i QR | Rzeczywisty Next i zwykłe potwierdzone sesje: rezerwacja, publish/update/withdraw/restore, odświeżenie, status/daty/link/kopiowanie, błędy z zachowaniem formularza. Zdekodowany QR prowadzi do właściwej aktywnej strony dopuszczonego środowiska, nigdy prywatnego podglądu. Brak publikacji = brak QR. |
| Trzy szablony | Ten sam dokument i własne media przez POWER/BALANCE/ELITE. Regresja 15 palet, porównanie z odebranym podglądem, brak zmian rendererów/CSS/palet i landing potwierdzony diffem. |
| Playwright i regresja | 360/768/1440, klawiatura/fokus, axe/kontrast, brak overflow dla cyklu publikacji i stron; Auth, dashboard (2 pozycje), kreator, model/RLS, media, landing i renderery. Środowiska z rzeczywistymi Auth/PostgreSQL/Workers/R2, nie mocki zamiast integracji. |
| Build i migracje | `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build:preview`, `npx wrangler deploy --dry-run --env preview`, generator `--check`, walidacja i istniejące testy integracyjne/UI w ich izolowanym środowisku. Addytywne migracje sprawdzone najpierw izolowanie, zgodność historii hosta i brak zmian zastanych snapshotów. |
| Hostowane PREVIEW | Po pozytywnych wymaganych kontrolach: realny deploy wyłącznie PREVIEW i verify dokładnego SHA/Access/noindex; hostowane API A/B/anon oraz prywatny UI przez normalne Access. Obowiązkowo pełna aktualna macierz A/B/anon silnika z mediami: draft/snapshot/restore/withdraw, konflikt, brak fallbacku i izolacja (D09). Nie zaliczać testów zablokowanych; ponowić bez osłabiania Access. Osobno dowód realnego adresu/mediów/reklamy oraz izolowanego Host; hostowana subdomena BLOCKED do bramki przedprodukcyjnej D08. |

Raport dla każdej kontroli podaje środowisko, SHA, komendę/scenariusz, wynik **PASS / FAILED / BLOCKED / NOT RUN**, datę i ograniczenia. Nie zastępować aktualnego hosta wynikiem innego SHA, katalogu lub izolowanego CI. Historia nieudanych prób pozostaje. Ręczne sprawdzenie właściciela nie zamienia niedziałającego automatu w PASS. Nie osłabiać RLS, Origin, Access, walidacji lub asercji dla pozytywnego wyniku.

## 10. Rejestr zatwierdzonych decyzji 29.12.2026

| ID | Wariant | Rozstrzygnięcie |
| --- | --- | --- |
| MS-07-D01 | C | Slug 3–40 ASCII, litera obowiązkowa, lowercase, pojedyncze myślniki, jawna sugestia transliteracji PL i potwierdzenie. |
| MS-07-D02 | C | Wspólna przestrzeń FREE/PRO danego środowiska, jedna jawna rezerwacja po drafcie, atomowa unikalność i nazwy zastrzeżone, 10 prób/min. |
| MS-07-D03 | A | Slug niezmienny po pierwszej publikacji; wyjątek operatorski poza MVP. Bez samoobsługowej zmiany po publikacji, bez cooldownu i odzyskiwania aliasów slugów. |
| MS-07-D04 | C | 404/503, no-store HTML/mediów/aliasów/błędów, SEO produkcji i noindex PREVIEW. |
| MS-07-D05 | C | Trwały rejestr FREE/PRO, operator audytowany, grant terminowy/bezterminowy, przyszły Stripe bez przebudowy, brak panelu i płatności teraz. |
| MS-07-D06 | C+ | Serwer/DB egzekwują pakiety; FREE jeden centralny box reklamowy i oznaczenie Multisport, brak aktywnej kampanii = sama stopka. PRO bez obu. Własne media i 3 style; legacy tylko kompatybilność. |
| MS-07-D07 | C | Automatyczne rozpoznanie uprawnień, jawna zmiana wariantu adresu, FREE→PRO przekierowanie, revoke/wygaśnięcie zamyka PRO bez utraty danych; jawny powrót FREE i ponowna aktywacja PRO. |
| MS-07-D08 | C | Chronione /p i /p-pro, testowe QR do aktywnej projekcji, izolowany Host. Realne hostowane subdomeny obowiązkowo przed produkcją; bez DNS i nowych zasobów. |
| MS-07-D09 | C | Osobny odbiór techniczny MS-03-03 z ograniczeniami, legacy zachowane, zamknąć #35 bez merge, pełne brakujące hostowane A/B/anon w MS-07-01; start po zapisaniu i akceptacji kompletnego kontraktu. |

Nie zmieniać zatwierdzonych wariantów. Drobne doprecyzowania wykonawcze: korekta rezerwacji wyłącznie przed pierwszą publikacją; przełączenie pakietu zachowuje opublikowany wariant do jawnej operacji; awaria samej reklamy nie blokuje zdrowej strony. Są to interpretacje techniczne do weryfikacji przy końcowej akceptacji, nie zgoda na rozszerzenie produktu. Polityka wyjątkowej zmiany operatorskiej slugu i zwalniania nazw, produkcyjna infrastruktura oraz komercyjne rozliczenia wymagają osobnych decyzji. Nie uruchamiać ich w tym kontrakcie.

## 11. Granice i dostarczenie po przyszłej zgodzie

Zakres przyszłej realizacji ogranicza się do publikacji/adresacji, zatwierdzonego rejestru uprawnień, minimalnego centralnego boxu reklamowego FREE, bezpiecznego odczytu i mediów, wymaganej integracji dashboardu oraz testów. **Poza zakresem:** nowe funkcje kreatora, zmiany designu landing lub trzech szablonów, formularze/lead/contact inbox i e-mail, Stripe/płatności/fikcyjne subskrypcje, statystyki, AI, własne domeny, CRM, nowa nawigacja, produkcja i nowe płatne zasoby. Nie odbierać całego MS-06-01. Szczegóły dalszych etapów nie są implementowane.

Po zatwierdzeniu: sprawdzić aktualny Git, kartę, kontrakt i zależności; zachować cudze zmiany; małe commity z MS-07-01, jeden podetap na tej karcie. Aktualizować Trello przy rozpoczęciu, zmianie, blokadzie, PR, deploy i przekazaniu do odbioru. Brak dostępu do Trello jest blokadą procesu. Nie scalać bez decyzji właściciela ani nie wdrażać automatycznie niezatwierdzonego projektu.

Przy realizacji użyć istniejącego stosu i wersji potwierdzonych w lockfile, właściwych instrukcji Next.js/Supabase/PostgreSQL/Workers/R2/Playwright i aktualnych oficjalnych dokumentacji. Nie instalować nowego stosu lub przypadkowych generatorów. Aktualne źródła sprawdzone przy projekcie: [Next bezpieczeństwo danych](https://nextjs.org/docs/app/guides/data-security), [Metadata API](https://nextjs.org/docs/app/api-reference/functions/generate-metadata), [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html), [blokady](https://www.postgresql.org/docs/17/explicit-locking.html), [R2 binding](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/), [prywatność/publiczne buckety](https://developers.cloudflare.com/r2/buckets/public-buckets/), [Workers Cache API](https://developers.cloudflare.com/workers/runtime-apis/cache/), [Playwright Auth](https://playwright.dev/docs/auth). Nie zakładać nowej wersji PostgreSQL na podstawie adresu `/current`; obowiązuje rzeczywista wersja projektu. W projekcie użyto skilli Supabase PostgreSQL best practices i Workers best practices. Dokumentacja dostawcy wyznacza mechanikę, a nie zastępuje decyzji D1–D9.

Przyszły `IMPLEMENTATION.md`: zmiany i niezmienniki, migracje/granty/zgodność, uprawnienia i procedura operatora bez sekretów, decyzje adresacji, prawdziwe wyniki czterech środowisk, PR i dokładny SHA/deploy, działające adresy oraz znane ograniczenia. Bezpieczny rollback musi zachować rezerwacje/aliasy, dokumenty/snapshoty, RLS i obiekty R2; awaria zamyka nowe mutacje lub publiczny odczyt, nie przywraca starego kodu omijającego adres/uprawnienie, nie oddaje nazw i nie publikuje draftów. Przywracanie danych nie oznacza cofania zastosowanych migracji lub usuwania historii.

Przedstawić działający PREVIEW właścicielowi. „Do odbioru” dopiero z dowodami i jawnym rozstrzygnięciem blokad; pełnej hostowanej adresacji nie nazywać ukończoną: rzeczywisty host subdomenowy jest odrębną bramką przedprodukcyjną D08. `ACCEPTANCE.md` i „Odebrane” wymagają osobnego wyraźnego odbioru. Samo przygotowanie lub scalenie tego projektu nie uruchamia implementacji, produkcji ani kolejnego etapu.
