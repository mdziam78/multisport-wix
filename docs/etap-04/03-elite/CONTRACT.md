# MS-04-03 — Szablon ELITE, palety i wybór w pulpicie

Wersja 1.0 — ZATWIERDZONA do realizacji przez właściciela, 24.12.2026. Nie jest to odbiór implementacji.
Wykonawca: Codex. Karta: https://trello.com/c/DHs11K54.
Dokumentacja: `docs/etap-04/03-elite/`.
Gałąź kontraktu: `docs/ms-04-03-elite-contract`. Przyszła gałąź realizacji: `ms-04-03-elite`.

**Właściciel wyraźnie zatwierdził MS-04-03 v1.0 w rozmowie 24.12.2026: „Zatwierdzam kontrakt MS-04-03 v1.0 — Szablon ELITE, palety i wybór w pulpicie. Przystąp do jego kompletnej realizacji”. Zakres pozostaje bez zmian; osobny odbiór rezultatu przez właściciela nadal wymagany.**

## 1. Cel i zależności

Dodać trzeci rzeczywisty szablon one-page ELITE i pięć palet do istniejącego silnika. W Mojej stronie klient wybiera POWER, BALANCE lub ELITE; wszystkie renderują ten sam model treści firmy. ELITE jest nazwą stylu, nie uprawnieniem PRO — zgodnie z Master trzy szablony są dostępne w obu planach. Nie implementować w tym etapie systemu planów lub płatności.

Etap wynika z planu POWER → BALANCE → ELITE, jedna karta na szablon. POWER jest odebrany; BALANCE odebrano w zakresie aktualnego kodu, z ograniczeniami dowodów zapisanymi w jego ACCEPTANCE.md. Nie przedstawiać niewykonanych wcześniejszych kontroli jako PASS ani nie zmieniać zakresu tych odbiorów.

Przed realizacją odczytać AGENTS.md, Master Contract, ten kontrakt i kartę, kontrakty/raporty/odbiory POWER i BALANCE, raport MS-06-01 i odbiory Auth, modelu/RLS oraz infrastruktury. Sprawdzić stan Git, dostępność przyjętych zmian w aktualnym main i historię schematu dedykowanego Supabase. Brakujące zależności uzgodnić bez odtwarzania lub duplikowania istniejącej implementacji. Pracować na niezależnej gałęzi od main, bez nadpisywania równoległej pracy.

## 2. Rzeczywisty ELITE

Kierunek zgodny z ELITE w studiu MS-02-07: elegancki, prestiżowy, profesjonalny; ciemne głębokie powierzchnie, subtelne akcenty, uporządkowana typografia i oszczędne dekoracje. Własna kompozycja Hero, rytm sekcji i styl elementów muszą odróżniać go od POWER oraz BALANCE. Nie wystarczy zmiana nazwy lub palety istniejącego layoutu. Studio marketingowe jest referencją, a pełny szablon podlega wizualnemu odbiorowi właściciela na PREVIEW.

| Obszar | Wymaganie |
| --- | --- |
| Treść | Nazwa, opisy, usługi, ceny, zdjęcia i kontakt z dokumentu; bez sztywno wpisanej firmy lub hasła demonstracyjnego. |
| Sekcje | Hero, O mnie/nas, Oferta, Kontakt; opcjonalne Cennik i Galeria zgodnie z Master i istniejącym modelem. Puste opcjonalne sekcje pomijane. |
| Kontakt | CTA prowadzi do dostępnego rzeczywistego kanału. Bez formularza udającego wysłanie wiadomości. |
| Motyw | Osobny korzeń i lokalne tokeny ELITE; bez narzucania wyglądu przez ENERGY, POWER lub BALANCE. ENERGY pozostaje w otoczeniu panelu. |
| Dane i media | Wspólny dokument i zaufany resolver mediów; bez kopii treści na potrzeby szablonu i bez automatycznej zmiany zdjęcia. |
| Responsywność | Rzeczywisty layout mobilny i desktopowy, poprawna semantyka, klawiatura/fokus i kontrast WCAG AA. |

Nie dodawać fikcyjnych opinii, certyfikatów, statystyk lub dopisywanej biografii. Katalog i testy używają wyraźnie oznaczonych danych syntetycznych, bez zastępowania nimi braków strony klienta.

## 3. Pięć palet

Zamknięty katalog ELITE: **Złoto (`gold`), Błękit (`sky`), Bordo (`burgundy`), Szmaragd (`emerald`), Kość słoniowa (`ivory`)**. Domyślna Złoto. Kierunek kolorów zgodny ze studiem; teksty, tła, przyciski i fokus muszą zachować kontrast we wszystkich paletach, także przy jasnym akcencie Kości słoniowej. Wartości pochodzą z zaufanych definicji, nie z dowolnego CSS lub kolorów przesłanych przez klienta.

Rozszerzyć istniejący wspólny katalog szablonów/palet, typy i walidację o ELITE. Dopuszczać tylko legalne pary; kolor z innego szablonu nie staje się automatycznie poprawny. Dziesięć odebranych palet POWER/BALANCE oraz `reference/energy` dla dotychczasowych dokumentów zachować bez zmian. Wariant referencyjny nie jest czwartym komercyjnym szablonem.

## 4. Wybór i zapis w Mojej stronie

1. Rozszerzyć istniejący wybór o trzy rzeczywiście dostępne szablony. Nie tworzyć osobnego panelu lub backendu wyglądu. Nawigacja pozostaje dokładnie Moja strona oraz Kontakty z witryny.
2. Przełączenie szablonu aktualizuje dostępne palety i ustawia jego domyślną w niezapisanym formularzu: POWER/Limonka, BALANCE/Szałwia, ELITE/Złoto. Nie przenosić nielegalnej pary i nie zapisywać przez samo przełączenie.
3. Rozróżniać zapisany wygląd i niezapisane ustawienia. Dopiero „Zapisz wygląd” zmienia appearance własnego draftu, z oczekiwaną rewizją, zweryfikowaną sesją, Origin i RLS. Strona/właściciel pochodzą z sesji i istniejącego modelu, nie z formularza lub query.
4. Zapis przetrwa odświeżenie i aktualizuje rzeczywistą miniaturę oraz pełny podgląd. Wszystkie używają tego samego renderera wybranego według zapisanego dokumentu, bez bitmap lub osobnej makiety.
5. Zmiana szablonu lub koloru nie zmienia treści, mediów, właściciela, historii i aktywnej publikacji. Nie wywołuje automatycznej publikacji. Konflikt rewizji nie nadpisuje nowszej edycji.
6. GET nie tworzy ani nie zapisuje strony lub przykładowego dokumentu. Stan klienta bez strony pozostaje zgodny z obecnym dashboardem; Dodaj/Edytuj nadal zależą od kreatora.

Odebrane wygląd i zachowanie POWER/BALANCE muszą pozostać bez zmian. Dopuszczone są tylko niezbędne rozszerzenia katalogu, wyboru renderera, walidacji, wspólnych kontrolek i zapisu oraz testów. Nie przepisywać dwóch gotowych szablonów w ramach refaktoryzacji.

## 5. Dane, zgodność i wyłączenia

Rozszerzenie schematu o legalne pary ELITE weryfikować wspólnym korpusem aplikacji i bazy. Jeżeli potrzebna jest zmiana PostgreSQL, wyłącznie nową addytywną migracją po pozytywnych wymaganych kontrolach izolowanych. Zachować odczyt dotychczasowych wersji, drafty i niezmienne snapshoty; bez automatycznej konwersji zapisanych danych. Nie edytować zastosowanych migracji, nie zwiększać grantów dla przejścia testów i nie wyłączać RLS. Zachować istniejące role, własność, CAS i jawne operacje publikacji/przywracania.

Media demonstracyjne tylko z istniejącego zaufanego katalogu i z prawem użycia. Nie uzupełniać brakującego zdjęcia automatycznie. Upload/R2 i media właściciela pozostają odrębnym etapem. Sekrety i dane klientów poza kodem, Git, Trello, raportami i śladami testów.

**Poza zakresem:** kreator/edycja treści, uploady, publiczny adres i QR, formularz/magazyn wiadomości, plany/płatności, statystyki, AI i produkcja. **Zakaz zmian strony sprzedażowej, jej komponentów, stylów, układu i zasobów.** Nie uruchamiać ogólnego planu poprawek MS-03-03 i nie zmieniać jego odbioru.

ELITE zamyka zakres trzech szablonów z etapu 04 po jego odrębnym odbiorze. Nie oznacza ukończenia całego produktu ani MS-06-01: edytor, adresacja/QR, kontakty i uprawnienia/statystyki pozostają dalszymi zależnościami wymagającymi osobnych decyzji właściciela.

## 6. Testy i kryteria odbioru

- Trzy rzeczywiście różne szablony można porównać na tym samym minimalnym i pełnym dokumencie. Nazwa, opisy, usługi, ceny, zdjęcia i kontakt zachowują dane źródłowe. Puste opcjonalne sekcje są pomijane.
- Wszystkie pięć palet ELITE działa i zapisuje się. Przełączenia w dowolnym kierunku ustawiają prawidłowe domyślne bez zapisu; po zapisie odświeżenie, miniatura i pełny podgląd odpowiadają draftowi.
- Rzeczywiste formularze Next.js i potwierdzone sesje sprawdzają cykl POWER → ELITE → BALANCE → POWER oraz zapisy pięciu palet ELITE. Nie zmienia się reszta treści lub aktywny snapshot. Snapshot ELITE po jawnej operacji istniejącego API zachowuje wygląd mimo dalszej zmiany draftu; test nie dodaje przycisku publikacji poza zakresem.
- Aplikacja i surowe RPC odrzucają nieznane identyfikatory, nielegalne pary, obcą stronę, brak sesji, obcy Origin przy zapisach aplikacji i konflikt rewizji bez skutków ubocznych. Rzeczywiste A/B/anon; admin/service_role nie jest dowodem izolacji. Zachowana historia i starsze dokumenty.
- Playwright: pięć palet ELITE w 360/768/1440 px, minimalny/pełny dokument, axe, klawiatura/fokus, brak overflow i rzeczywisty zapis/podgląd. Regresja pięciu palet POWER i pięciu BALANCE, dashboardu, Auth, landing i modelu/RLS.
- Typecheck, lint, Next/OpenNext build i dry-run pozytywne. Rzeczywisty deploy i weryfikacja dokładnego SHA na chronionym PREVIEW, z zachowaniem Access/noindex. Raport osobno opisuje LOCAL, izolowane CI, hostowane API i prywatne UI. Brakujących kontroli nie oznaczać PASS ani nie zastępować testem admina, katalogu lub innego środowiska.
- Katalog ELITE na LOCAL/PREVIEW używa prawdziwego renderera i oznaczonych danych syntetycznych; poza tymi środowiskami 404. Właściciel otrzymuje realny URL katalogu, panelu i pełnego podglądu oraz odbiera wygląd i działanie wszystkich pięciu palet. Testy nie zastępują odbioru.

## 7. Dostarczenie po przyszłej akceptacji

Praca na `ms-04-03-elite`, małe commity z ID i bieżące aktualizacje tej karty przy rozpoczęciu, zmianach, blokadzie, PR, deploy i odbiorze. Raport IMPLEMENTATION.md opisuje integrację, palety, wersje/migracje, wyniki i ograniczenia, SHA/PR/deploy, URL oraz bezpieczny rollback bez usuwania historii i unieważniania legalnie zapisanych wariantów.

„Do odbioru” po działającym PREVIEW i dowodach; ACCEPTANCE.md i „Odebrane” dopiero po wyraźnym odbiorze właściciela. Zatwierdzenie upoważnia do opisanego zakresu ELITE i chronionego PREVIEW. Nie rozpoczynać kolejnego etapu bez osobnego polecenia.
