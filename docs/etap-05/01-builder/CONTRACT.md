# MS-05-01 — Kreator własnej strony: treść, zdjęcie i zapis draftu

Wersja **1.0 — ZATWIERDZONA do realizacji przez właściciela 27.12.2026**. Wykonawca: Codex. Nie jest to odbiór implementacji.
Karta: https://trello.com/c/zi00ORuO. Dokumentacja: `docs/etap-05/01-builder/`.
Gałąź dokumentacji: `docs/ms-05-01-builder-contract`; przyszła implementacja: `ms-05-01-builder`.

**Właściciel zatwierdził MS-05-01 v1.0 w rozmowie 27.12.2026 i polecił kompletną realizację, testy oraz chronione PREVIEW. Zgoda obejmuje wyłącznie opisany zakres; nowe płatne zasoby wymagają osobnej decyzji. Odbiór implementacji pozostaje odrębny.**

## 1. Cel i zależności

Po odebraniu POWER, BALANCE i ELITE kolejna pozycja roadmapy Master Contract to etap 05 — Builder. Klient ma rzeczywiście utworzyć i edytować własną stronę, wgrać swoje zdjęcie, zapisać draft i obejrzeć go w każdym z trzech odebranych szablonów. Odblokowuje to przyciski Dodaj/Edytuj w MS-06-01; nie kończy całego dashboardu.

Źródła obowiązujące przed realizacją: `AGENTS.md`, `docs/MASTER-CONTRACT.md`, kontrakty i odbiory Auth, modelu właściciel–strona oraz trzech szablonów, dokumentacja PREVIEW i kontrakt/raport MS-06-01. Korzystać z istniejącego modelu dokumentu, walidacji, RPC/CAS/RLS i rendererów. MS-03-03 pozostaje Do poprawy; nie oznaczać go jako odebrany ani nie uruchamiać jego ogólnego planu naprawczego.

Istniejący katalog mediów dopuszcza tylko `demo-gym-v1`. Dlatego minimalna obsługa własnego zdjęcia i logo jest częścią tego kontraktu, a nie przyszłą zależnością usprawiedliwiającą atrapę kreatora. Zatwierdzenie obejmie opisane niżej ograniczone rozszerzenie modelu mediów i prywatny magazyn R2. Brak możliwości uruchomienia go bez nowych kosztów jest blokadą do decyzji właściciela, nie zgodą na płatne zasoby lub zamianę zdjęcia na demonstracyjne.

## 2. Przepływ klienta

- Nawigacja dashboardu pozostaje: **Moja strona**, **Kontakty z witryny**. Kreator jest ekranem otwieranym przyciskiem, bez trzeciej pozycji menu.
- `/app/edytuj` wymaga rzeczywistej sesji. Bez strony pokazuje pusty formularz; samo wejście, odświeżenie lub GET nie tworzy rekordu. Pierwsze jawne „Zapisz wersję roboczą” tworzy własną stronę i zapisuje dane. Ponowienie po przerwanym żądaniu nie tworzy drugiej strony; błąd zapisu nie może dać komunikatu o sukcesie.
- Z istniejącą stroną „Edytuj” wczytuje własny draft, również niepełny. Odczyt i zapis identyfikują właściciela z sesji; klient nie wybiera cudzej strony przez URL lub pola formularza.
- Pięć prostych kroków: **Działalność → Oferta → Materiały → Kontakt → Wygląd i podgląd**. Przejścia nie publikują i nie zapisują ukrycie. Jawny zapis draftu dostępny także przed ukończeniem wszystkich kroków, o ile podane pola są poprawne.
- Widoczne stany: niezapisane zmiany, zapis trwa, zapisano, błąd i konflikt nowszej rewizji. Błąd zachowuje wpisane dane. Próba wyjścia z niezapisanymi zmianami ostrzega; nie przechowywać prywatnej treści w URL lub trwałym localStorage.
- Po zapisie powrót do Mojej strony pokazuje rzeczywistą nazwę, status, datę utworzenia i miniaturę. Data publikacji i aktywny snapshot pozostają bez zmian. „Dodaj stronę” staje się „Edytuj stronę”.

## 3. Pola i podgląd

| Krok | Zakres |
| --- | --- |
| Działalność | Nazwa do 100 znaków, krótki opis do 500, opcjonalne O mnie/nas do 3000. Bez osobnego nowego modelu branż. |
| Oferta | 1–6 usług; nazwa do 100 i opis do 1000 znaków. Dodawanie/usuwanie i zmiana kolejności prostymi kontrolkami, bez drag-and-drop. |
| Materiały | Własne zdjęcie główne i opcjonalne logo; upload, podgląd, zamiana, tekst alternatywny do 200 znaków. Zdjęcie główne i jego opis wymagane dla kompletnego dokumentu. Logo można usunąć z draftu. |
| Kontakt | Co najmniej jeden prawdziwy kanał: e-mail, telefon lub witryna HTTPS; opcjonalny obszar działania do 300 znaków. Limity i walidacja zgodne z kanonicznym schematem. |
| Wygląd i podgląd | POWER, BALANCE, ELITE oraz ich istniejące pięć palet. Domyślne zgodne z odebranym katalogiem. Zapis dotyczy draftu; podgląd używa wspólnego renderera. |

Nowa strona nie ma fikcyjnych danych, zdjęcia demo ani losowego szablonu: klient wybiera wygląd. Niepełny draft można zapisać, ale przed pełnym renderowaniem pokazać listę brakujących wymaganych pól z przejściem do odpowiedniego kroku. Nie uzupełniać braków placeholderami firmy. Po zapisaniu kompletnego dokumentu miniatura i pełny podgląd pokazują te same rzeczywiste dane i własne media we wszystkich trzech szablonach. Podgląd wyraźnie określa, że przedstawia zapisany draft; niezapisane zmiany nie mogą być prezentowane jako zapisane.

Brak przycisku „Opublikuj” udającego uruchomienie witryny. Ostatni krok kończy się zapisem i podglądem; publiczny adres i proces publikacji należą do etapu 07. Brak planów biznesowych nie blokuje podstawowej edycji ani trzech szablonów.

Cennik i galeria PRO nie otrzymują w tym podetapie nowych kontrolek lub fikcyjnych uprawnień. Istniejące dane tych pól zachować przy edycji. Zmiana kolejności usług zachowuje ich powiązania z istniejącym cennikiem; usunięcie powiązanej usługi zablokować jasnym komunikatem zamiast usuwać ceny lub przypisywać je innej usłudze. Nie usuwać nieobsługiwanych pól ze starszych poprawnych dokumentów.

## 4. Minimalne media właściciela

- Prywatny R2 przez serwerową obsługę Next.js/Workers. Bez publicznego bucketu, dowolnego zewnętrznego URL, dostępu przeglądarki do kluczy lub uploadu do Git. Odrębność od przyszłej produkcji; żadnych zmian DNS, Access lub produkcyjnych zasobów.
- Zdjęcia JPEG/PNG/WebP, maksymalnie 5 MiB i 20 megapikseli na plik. Weryfikacja rzeczywistego formatu, rozmiaru i wymiarów po stronie serwera; odrzucenie SVG, plików wykonywalnych, uszkodzonych danych i niezgodnego typu. Nie ufać rozszerzeniu/MIME klienta ani używać jego nazwy jako klucza obiektu. Metadane prywatne, w tym EXIF/GPS, usunąć przed udostępnieniem zdjęcia.
- Ograniczony strumień uploadu i limity serwerowe: maksymalnie 20 przechowywanych plików / 100 MiB na właściciela oraz 10 prób uploadu na minutę. Limity muszą działać między instancjami, nie tylko w pamięci jednego Workera. Jawny błąd przekroczenia limitu, bez fikcyjnego sukcesu.
- Minimalny rejestr mediów: niezmienny identyfikator, właściciel, klucz obiektu, zweryfikowany format/wymiary/rozmiar i stan gotowości. Draft przechowuje identyfikator, nie podpisany URL. Zapis gotowego medium jest możliwy przed utworzeniem strony; porzucone uploady podlegają temu samemu limitowi i można je usunąć, jeśli nigdzie nie są użyte.
- Autoryzowany właściciel może odczytywać własne media w edytorze, miniaturze i pełnym podglądzie. B i anon nie mogą odczytać ani nadpisać prywatnego zdjęcia A, także przy znanym identyfikatorze i bezpośrednim wywołaniu API. Odpowiedzi prywatne bez współdzielonego cache.
- Rejestr i referencje izolowane przez RLS oraz serwerową autoryzację; sprawdzanie własności i gotowości odnośników również w operacji bazy zapisującej dokument, nie tylko w formularzu. Zwykłe RPC nie pozwala podstawić cudzego, niegotowego lub nieistniejącego medium.
- Wspólny resolver obsługuje stare zasoby katalogowe i nowe identyfikatory właściciela. Zachować odczyt starych dokumentów, bez migracji zdjęć demo do danych klienta. Rozszerzenie schematu aplikacji i bazy zgodne z jednym korpusem walidacji; nowe addytywne migracje, bez zmieniania zastosowanych plików SQL.
- Zamiana zdjęcia tworzy nowy obiekt, bez nadpisywania poprzedniego. Media użyte w drafcie lub dowolnym snapshotcie nie mogą zostać fizycznie usunięte. Usunięcie z formularza usuwa tylko referencję draftu. Publiczny odczyt może dotyczyć wyłącznie mediów aktywnej publikacji przez istniejącą granicę publicznego odczytu; draft i historia nie stają się publiczne. Ten etap nie uruchamia publicznego adresu witryny.
- Nie zostawiać rekordów „gotowe” po nieudanym uploadzie ani potwierdzać zapisu pliku bez obiektu. Opisać obsługę przerwania i bezpieczne usuwanie osieroconych danych, bez kasowania referencji snapshotów.

## 5. Granice techniczne i zakres zmian

Kod funkcjonalny w `src/features/builder/` i niezbędnej obsłudze mediów; trasy w `src/app`, migracje w `supabase/migrations`, testy w `tests`. Zachować Next.js App Router, TypeScript strict i istniejące biblioteki. Przed implementacją sprawdzić właściwą dokumentację Next.js, Supabase/RLS, Workers/R2 i Playwright oraz dostępne instrukcje developerskie. Nie instalować nowego stosu lub płatnej usługi.

Dozwolone: podpięcie Dodaj/Edytuj, obsługa niepełnego draftu, minimalne rozszerzenie wspólnego modelu/resolvera mediów i serwerowego zapisu oraz proporcjonalne testy. Istniejące kontrolki wyglądu i kreator korzystają z tego samego katalogu i rewizji. Równoległy zapis wyglądu z dashboardu i treści z kreatora musi wykryć konflikt; bez cichego nadpisania nowszych danych.

**Zakaz zmiany strony sprzedażowej, jej komponentów, stylów, układu i zasobów oraz odebranego wyglądu POWER/BALANCE/ELITE.** Nie przepisywać rendererów; dopuszczona wyłącznie konieczna integracja resolvera własnych mediów bez zmiany layoutu i tokenów.

Sesja i właściciel po stronie serwera, kontrola Origin zapisów, zamknięta walidacja pól, CAS i RLS pozostają obowiązkowe. Bez service_role w runtime, osłabiania grantów, wyłączania RLS lub zmiany ochrony Access dla testów. Odrzucać HTML/CSS/JS i niebezpieczne adresy zamiast wykonywać treść. Dane testowe wyłącznie syntetyczne; hasła, tokeny, cookies, prywatne zdjęcia i dane klientów poza Git, Trello, raportami i śladami testów.

**Poza zakresem:** adresacja/slug/subdomena/DNS, publiczny proces publikacji i QR, magazyn/formularz kontaktów i powiadomienia, plany/płatności, galeria/cennik jako nowe funkcje klienta, wizyty, AI, zmiana nawigacji panelu, przebudowa MS-03-03 oraz produkcja. Nie rozpoczynać kolejnego kontraktu.

## 6. Weryfikacja i odbiór

1. Rzeczywiste potwierdzone konto bez strony: wejście bez utworzenia rekordu, wpisanie własnych danych, upload własnego syntetycznego zdjęcia, wybór każdego z trzech szablonów, jawny zapis, powrót do panelu i odświeżenie. Jedna własna strona, poprawne dane/status/daty/miniatura; brak automatycznej publikacji.
2. Niepełny draft: zapis i powrót bez utraty danych, konkretna lista braków bez fikcyjnego renderowania. Pełny dokument: podgląd zgodny z zapisem i wybranym stylem/kolorem, poprawny alt i własne media. Wszystkie 15 par styl/paleta nadal legalne.
3. Edycja, zmiana kolejności usług, zachowanie danych opcjonalnych i powiązań cennika, zmiana zdjęcia/logo, odświeżenie, błędna walidacja, przerwany zapis/upload i ponowienie. Konflikt dwóch kart oraz konflikt z zapisem wyglądu nie gubi danych. Snapshot/historia/aktywna publikacja pozostają niezmienione.
4. Zwykłe A/B/anon w aplikacji i bezpośrednich RPC/API: izolacja strony i mediów, fałszywy właściciel/identyfikator, obcy Origin, nielegalny dokument i referencja, konflikt rewizji, limity uploadu i odrzucane formaty. Testy izolacji nie używają administratora jako dowodu dostępu użytkownika. Próba usunięcia medium użytego w snapshotcie jest odrzucona.
5. Playwright na 360/768/1440 px: cały kreator, błędy/powrót/fokus/klawiatura/axe, bez overflow, zapis i pełny podgląd. Regresje Auth, modelu/RLS, dashboardu, trzech szablonów i landing. Dla UI i mediów stosować syntetyczne obrazy i konta; bez screenshotów/trace z danymi lub sekretami.
6. Obowiązkowo `npm run typecheck`, `npm run lint`, `npm run build`, `npm run build:preview`, `npx wrangler deploy --dry-run --env preview`, `npm run test:sites:validation`, `npm run test:sites:local`, `npm run test:ui`. Istniejące izolowane CI oraz nowe proporcjonalne kontrole kreatora/mediów muszą mieć zapisane wyniki. Polecenia integracyjne uruchamiać tylko w ich przewidzianym izolowanym środowisku.
7. Po pozytywnych wymaganych kontrolach rzeczywiste wdrożenie i `npm run verify:preview` na chronionym PREVIEW, z potwierdzeniem dokładnego SHA i noindex. Test hostowanych API A/B/anon oraz prywatnego przepływu UI przez normalne logowanie Access. Sekrety tylko przez istniejący bezpieczny mechanizm; żadnego przesyłania haseł w czacie. Jeśli automat UI jest blokowany, opisać blokadę, przedstawić jawne scenariusze ręczne i faktyczne wyniki; nie deklarować PASS ani kompletnego automatu.
8. Właściciel otrzymuje działające `/app` i `/app/edytuj`, prywatny pełny podgląd, PR/SHA i raport `IMPLEMENTATION.md` rozdzielający LOCAL, izolowane CI, hostowane API i prywatne UI wraz z ograniczeniami. Ręcznie sprawdza utworzenie i edycję, zdjęcie, zapis po odświeżeniu i podgląd. Testy agenta nie zastępują odbioru.

## 7. Dostarczenie po przyszłej akceptacji

Praca na `ms-05-01-builder` z aktualnego main zawierającego odebrane trzy szablony. Przed zmianami odczytać tę kartę, kontrakt, zależności i stan Git; bez nadpisywania cudzych zmian. Małe commity z MS-05-01. Aktualizować tę samą kartę przy rozpoczęciu, zmianach, blokadzie, PR, wdrożeniu i odbiorze. Brak dostępu do Trello zgłaszać jako blokadę.

Raport obejmuje zmiany, migracje, konfigurację mediów bez sekretów, wyniki, ograniczenia i rollback zachowujący dokumenty oraz obiekty użyte w snapshotach. Nie cofać walidacji do wersji odrzucającej legalnie zapisane nowe media. „Do odbioru” po dostarczeniu dowodów i rzeczywistego PREVIEW; `ACCEPTANCE.md` oraz „Odebrane” dopiero po osobnej decyzji właściciela. Bez produkcji i bez następnego etapu.
