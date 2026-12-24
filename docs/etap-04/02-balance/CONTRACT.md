# MS-04-02 — Szablon BALANCE, palety i wybór w pulpicie

Wersja 1.0 — ZATWIERDZONA do realizacji przez właściciela, 23.12.2026. Nie jest to odbiór implementacji.
Wykonawca: Codex. Karta: https://trello.com/c/d5QDCpcl.
Dokumentacja: `docs/etap-04/02-balance/`.
Gałąź kontraktu: `docs/ms-04-02-balance-contract`. Przyszła gałąź realizacji: `ms-04-02-balance`.

**Właściciel wyraźnie zatwierdził MS-04-02 v1.0 i kompletną realizację w rozmowie 23.12.2026: „Zatwierdzam kontrakt MS-04-02 v1.0 — Szablon BALANCE, palety i wybór w pulpicie. Przystąp do jego kompletnej realizacji”. Zakres pozostaje bez zmian. Odbiór BALANCE wymaga osobnej decyzji właściciela.**

## 1. Cel i zależności

Dodać drugi rzeczywisty szablon one-page BALANCE i jego pięć palet do istniejącego silnika oraz umożliwić klientowi wybór POWER ↔ BALANCE w Mojej stronie. Te same zapisane dane biznesowe mają być renderowane w dwóch różnych kompozycjach; zmiana stylu nie zmienia treści firmy.

Kolejność wynika z Master Contract: POWER, BALANCE, ELITE, jedna karta na szablon. MS-04-01 POWER został odebrany przez właściciela 23.12.2026; dowód w `docs/etap-04/01-power/ACCEPTANCE.md`. Wykorzystać istniejący katalog szablonów/palet, zapis wyglądu, renderer, model własności i dashboard, bez budowania równoległego systemu.

Przed realizacją odczytać AGENTS.md, Master Contract, ten kontrakt, obie karty, kontrakt/raport/odbiór POWER, raport MS-06-01 i odbiory Auth/MS-03-01, modelu/RLS/MS-03-02 oraz infrastruktury. Sprawdzić aktualny Git i schemat bazy. Pracować na niezależnej gałęzi od main; nie nadpisywać równoległej pracy. Nie zmieniać statusu nieodebranego MS-03-03 ani nie uruchamiać jego ogólnego planu poprawek.

## 2. Rzeczywisty BALANCE

Kierunek wizualny: naturalny, spokojny, minimalistyczny, zgodny z BALANCE w studiu MS-02-07. Jasne, ciepłe powierzchnie, stonowane akcenty, spokojna hierarchia typografii i więcej oddechu. Pełny layout one-page musi mieć własną kompozycję Hero, rytm sekcji i styl elementów; nie może być POWER z inną nazwą lub podmienionym kolorem. Studio jest referencją marketingową, a pełny szablon podlega osobnemu odbiorowi właściciela na PREVIEW.

| Obszar | Wymaganie |
| --- | --- |
| Treść | Rzeczywista nazwa, opis, oferta, zdjęcia i kontakt z dokumentu; bez wpisanej na sztywno firmy, biografii i przykładowego hasła. |
| Sekcje | Hero, O mnie/nas, Oferta, Kontakt; opcjonalne Cennik i Galeria zgodnie z Master i istniejącym modelem. Puste sekcje pomijane. |
| Kontakt | CTA prowadzi do dostępnego rzeczywistego kanału kontaktu. Nie dodawać formularza udającego wysłanie wiadomości. |
| Motyw | Własny korzeń i lokalne tokeny BALANCE, bez dziedziczenia wyglądu ENERGY lub POWER. Panel nadal może korzystać z ENERGY. |
| Dane i media | Wspólny model i zaufany resolver mediów używany przez POWER; bez kopiowania dokumentów na potrzeby szablonu i bez automatycznej podmiany zdjęcia. |
| Responsywność | Działający layout mobilny i desktopowy, poprawna semantyka, klawiatura/fokus i kontrast WCAG AA. |

Nie dodawać fikcyjnych opinii, certyfikatów lub statystyk. Dane syntetyczne służą wyłącznie oznaczonemu katalogowi i testom, nigdy zastępowaniu brakujących danych klienta.

## 3. Pięć palet

Zamknięty katalog BALANCE: **Szałwia (`sage`), Morski (`teal`), Lawenda (`lavender`), Terakota (`terracotta`), Granat (`navy`)**. Domyślna Szałwia. Kierunek kolorów zgodny ze studiem; kolory tekstów, tła i fokusu muszą spełniać kontrast we wszystkich paletach. Wartości pochodzą z zaufanej definicji, nie z dowolnego CSS lub koloru przesłanego przez klienta.

Rejestr, typy, walidacja aplikacji i bazy dopuszczają tylko poprawne pary: POWER z jego pięcioma odebranymi paletami oraz BALANCE z powyższymi. `reference/energy` pozostaje obsługiwane dla dotychczasowych dokumentów, bez przedstawiania go jako trzeciego komercyjnego szablonu. ELITE nie jest dostępny w tym etapie.

## 4. Wybór i zapis w Mojej stronie

1. Rozszerzyć istniejącą sekcję wyglądu o dwa rzeczywiście dostępne szablony POWER i BALANCE. Wybór aktualizuje listę palet wybranego szablonu.
2. Przy przełączeniu szablonu ustawić w niezapisanym formularzu jego domyślną paletę: POWER/Limonka lub BALANCE/Szałwia. Nie zachowywać nielegalnej pary z poprzedniego szablonu. Nie wykonywać zapisu samym przełączeniem opcji.
3. Utrzymać rozróżnienie bieżącego zapisu i niezapisanych ustawień. Dopiero „Zapisz wygląd” zapisuje appearance własnego draftu, z oczekiwaną rewizją, zweryfikowaną tożsamością, ochroną Origin i RLS. Właściciel/strona pochodzą z sesji i istniejącego modelu, nie z formularza lub query.
4. Zapis musi przetrwać odświeżenie, odświeżać miniaturę i pełny podgląd. Wszystkie używają tego samego renderera wybranego na podstawie zapisanego dokumentu. Bez bitmapy lub osobnej makiety udającej stronę.
5. Zmiana POWER ↔ BALANCE lub palety nie zmienia pozostałej treści, mediów, właściciela, historii i aktywnej publikacji. Nie wywołuje automatycznej publikacji. Konflikt rewizji nie nadpisuje nowszej edycji.
6. Nie tworzyć strony ani dokumentu demonstracyjnego przy GET. Dla konta bez strony zachować obecny stan; Dodaj/Edytuj nadal zależą od kreatora. Nawigacja pozostaje dokładnie Moja strona oraz Kontakty z witryny.

Odebrany POWER i jego pięć palet nie mogą zmienić wyglądu ani zachowania przez dodanie BALANCE. Dopuszczone są tylko niezbędne rozszerzenia wspólnego katalogu, wyboru renderera, walidacji i zapisu oraz testów. Bez odrębnego backendu wyglądu lub nowego modelu własności.

## 5. Dane, zgodność i granice zakresu

Rozszerzyć zamknięty schemat o BALANCE i jego palety; wspólny korpus ma potwierdzić identyczne wyniki aplikacji i PostgreSQL. Jeżeli potrzebna jest zmiana bazy, zastosować nową addytywną migrację dopiero po izolowanych testach. Nie edytować zastosowanych migracji, nie zmieniać grantów dla przejścia testów i nie wyłączać RLS. Zachować odczyt dotychczasowych dokumentów, draftów i niezmiennych snapshotów. Nie przepisywać danych bez jawnej operacji właściciela.

Media demonstracyjne wyłącznie z istniejącego zaufanego katalogu i z prawem użycia, bez domyślnego uzupełniania brakującego zdjęcia. Upload/R2 i media właściciela pozostają odrębnym etapem. Sekrety i dane klientów poza kodem, Git, Trello, raportami i śladami testów.

**Poza zakresem:** ELITE, kreator/edycja treści, uploady, adresacja/publiczny URL/QR, formularz i wiadomości, plany/płatności, statystyki, AI i produkcja. Nie rozpoczynać żadnej z tych funkcji. **Nie modyfikować strony sprzedażowej, jej komponentów, stylów, układu ani zasobów.** MS-06-01 nadal pozostaje częściowo zablokowany pozostałymi zależnościami; odbiór BALANCE nie jest odbiorem całego dashboardu lub MS-03-03.

## 6. Testy i kryteria odbioru

- BALANCE rzeczywiście różni się kompozycją i stylem od POWER. Właściciel może porównać oba na tym samym dokumencie minimalnym i pełnym; nie zmieniają się nazwa, opisy, usługi, ceny, zdjęcia lub kontakt.
- Pięć palet BALANCE działa i zapisuje się. Wybór szablonu resetuje paletę w formularzu do właściwej domyślnej; przed zapisem nie zmienia draftu. Po zapisie odświeżenie, miniatura i pełny podgląd pokazują właściwy motyw.
- Zapis POWER → BALANCE → POWER sprawdzony przez rzeczywiste formularze Next.js i zwykłe potwierdzone sesje. Aktywna publikacja pozostaje niezmieniona; snapshot BALANCE po jawnej operacji API zachowuje wygląd także po dalszej zmianie draftu. Testy nie dodają przycisku publikacji poza zakresem.
- Bezpośrednie RPC i aplikacja odrzucają nieznany szablon, nielegalną parę palety, obcego właściciela, brak sesji i konflikt rewizji bez skutków ubocznych. Macierz A/B/anon bez admina/service_role jako dowodu izolacji. Zachowane starsze wersje i historia.
- Playwright: wszystkie pięć palet BALANCE w 360/768/1440 px, brak overflow, axe, klawiatura/fokus, pełny i minimalny dokument oraz wybór/zapis w dashboardzie. Regresja pięciu odebranych palet POWER, Auth, landing, dashboardu i modelu/RLS.
- Pozytywne typecheck/lint/Next/OpenNext build i dry-run. Rzeczywisty deploy i weryfikacja dokładnego SHA na chronionym PREVIEW, z zachowaniem Access/noindex. Raport odróżnia LOCAL, izolowane CI, hostowane API i UI; niewykonanych kontroli nie oznaczać PASS.
- Katalog BALANCE na LOCAL/PREVIEW używa prawdziwego renderera i syntetycznych oznaczonych dokumentów; poza tymi środowiskami 404. Właściciel otrzymuje realny URL katalogu, Mojej strony i pełnego podglądu oraz odbiera wygląd i działanie wszystkich pięciu palet.

## 7. Dostarczenie po akceptacji

Realizacja na `ms-04-02-balance`, małe commity z ID i bieżące aktualizacje tej karty przy rozpoczęciu, zmianach, blokadzie, PR, deploy i odbiorze. W IMPLEMENTATION.md zapisać palety, sposób integracji, zgodność danych/migracji, wyniki i ograniczenia, SHA/PR/deploy, URL oraz rollback bez usuwania historii i cofania schematu unieważniającego legalnie zapisane dokumenty.

Karta „Do odbioru” dopiero po działającym PREVIEW i dowodach. ACCEPTANCE.md i „Odebrane” dopiero po wyraźnym odbiorze właściciela. Nie rozpoczynać ELITE ani kolejnego kontraktu bez osobnego polecenia. Zatwierdzenie kontraktu upoważnia wyłącznie do opisanego zakresu BALANCE i chronionego PREVIEW, bez produkcji.
