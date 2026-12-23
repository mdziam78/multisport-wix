# MS-04-01 — Szablon POWER, palety i integracja z pulpitem

Wersja 1.0 — zatwierdzona do realizacji przez właściciela, 23.12.2026. Nie jest to odbiór implementacji.
Wykonawca: Codex. Karta: https://trello.com/c/N8WZrOVF.
Dokumentacja: `docs/etap-04/01-power/`.
Gałąź projektu kontraktu: `docs/ms-04-01-power-contract`. Przyszła gałąź implementacji: `ms-04-01-power`.

**Właściciel wyraźnie zatwierdził v1.0 i kompletną realizację w rozmowie 23.12.2026. Zakres kontraktu pozostaje bez zmian; odbiór rezultatu wymaga osobnej decyzji.**

## 1. Dlaczego ten etap jest pierwszy

Raport MS-06-01 potwierdza brak edytora, rzeczywistych szablonów/palet, publicznego adresu, kontaktów, źródła FREE/PRO i pomiaru wizyt. Obecny schemat dokumentu dopuszcza tylko `reference/energy`. Nie da się więc rzetelnie zapisać wyboru POWER ani jego kolorystyki, nawet po dodaniu kontrolek w dashboardzie.

Pierwszy etap dostarcza rzeczywisty POWER i zapis jego wyglądu w istniejącym modelu strony. Umożliwi pokazanie w Mojej stronie pierwszego dostępnego szablonu, zmianę kolorystyki oraz zgodną miniaturę. To również podstawa dla następnych szablonów i edytora.

**MS-04-01 nie odblokuje całego MS-06-01.** Po nim nadal potrzebne są: pozostałe szablony BALANCE/ELITE, tworzenie/edycja treści i media właściciela, publiczna adresacja i publikacja dla QR, formularz i wiadomości oraz wiarygodne uprawnienia FREE/PRO i pomiar wizyt. Ich szczegółowych kontraktów teraz nie tworzyć. Kolejność dalszych prac uzgadnia właściciel; każdy szablon ma osobną kartę zgodnie z Master Contract.

## 2. Zależności i zasady

- Przed realizacją odczytać AGENTS.md, Master Contract, ten kontrakt, kartę, dokumentację MS-06-01 oraz odebranych Auth/MS-03-01, modelu/RLS/MS-03-02 i infrastruktury PREVIEW.
- MS-03-03 jest nieodebrany. Jego dostępność techniczna nie jest dowodem odbioru. Ten kontrakt po zatwierdzeniu upoważnia wyłącznie do zmian schematu, walidacji i renderowania niezbędnych dla POWER oraz zapisu wyglądu; nie do realizacji całego wcześniejszego planu poprawek. Nie zmieniać statusu odbioru MS-03-03.
- Użyć istniejącego modelu: jedna strona na właściciela, prywatny draft, rewizje, niezmienne snapshoty, RLS i jawna publikacja. Bez nowego systemu własności i bez service_role w aplikacji.
- Przed zmianami potwierdzić Git i aktualny schemat dedykowanego Supabase. Pracować na niezależnej gałęzi od main, bez nadpisywania równoległej pracy.

## 3. Rzeczywisty szablon POWER

Zbudować jeden rzeczywisty renderer one-page POWER, zasilany dokumentem strony. Kierunek wizualny wynika ze studia MS-02-07: dynamiczny sportowy charakter, kontrastowe ciemne/jasne powierzchnie, mocna typografia i wyraźny akcent. Studio marketingowe jest referencją wyglądu, nie gotowym silnikiem. Pełny układ POWER podlega odbiorowi właściciela na PREVIEW.

| Element | Wymaganie |
| --- | --- |
| Nagłówek i Hero | Nazwa/ewentualne logo, rzeczywiste zdjęcie i krótki opis z dokumentu; CTA prowadzi do dostępnego kontaktu. Bez sztywno wpisanej firmy TEAMFIT lub przykładowego hasła. |
| Sekcje | Hero, O mnie/nas, Oferta, Kontakt; opcjonalne Cennik i Galeria zgodnie z modelem i limitami Master. Puste opcjonalne sekcje pomijane. |
| Treść | Dowolna poprawna treść biznesowa obsługiwanego schematu; bez fikcyjnych opinii, certyfikatów, statystyk lub dopisywania oferty. |
| Responsywność | Działający layout mobilny i desktopowy, czytelna typografia, klawiatura i kontrast WCAG AA. |
| Wspólne dane | Ten sam model treści i mechanizm odczytu draftu/snapshotu. Bez oddzielnych kopii oferty dla palet lub szablonów. |
| Motyw | Własne tokeny POWER pod korzeniem strony. ENERGY może obsługiwać pulpit i kontrolki, ale nie może narzucać wyglądu strony klienta. |

Renderer musi rzeczywiście używać zapisanego identyfikatora szablonu i palety. Dopuścić minimalny rejestr dostępnych szablonów/palet, wystarczający do dołożenia następnych rendererów bez przepisywania pól działalności i oferty. W tym etapie dostępny jest tylko POWER; nie reklamować BALANCE/ELITE jako działających i nie udawać trzech stylów przez zmianę nazwy tego samego layoutu.

## 4. Pięć kolorystyk POWER

Udostępnić palety POWER odpowiadające istniejącemu studiu: **Limonka, Niebieski, Fiolet, Koral, Grafit**. Domyślna: Limonka. Przenieść kierunek kolorystyczny do osobnych definicji silnika bez importowania lub modyfikowania komponentów i CSS landing. Kolory tekstu/tła i fokus muszą zachować kontrast we wszystkich paletach.

W dokumencie zapisuje się stabilny identyfikator palety z zamkniętego katalogu. Nie przyjmować własnego CSS, kodu HTML lub dowolnych wartości kolorów od klienta. Nieznany szablon lub paleta muszą zostać odrzucone również przy bezpośrednim wywołaniu API.

## 5. Zapis i integracja z MS-06-01

- W sekcji wyglądu Mojej strony pokazać nazwę POWER, wybór dostępnego szablonu i pięć kolorystyk. Dla strony w dotychczasowym wariancie referencyjnym umożliwić jawną zmianę na POWER; bez automatycznej zmiany przy wejściu do panelu. Gdy dostępny jest tylko jeden szablon, wskazać to uczciwie; pełny wybór między trzema pojawi się po ich osobnych realizacjach.
- Właściciel zatwierdza zmianę wyglądu przyciskiem zapisu. Zapis trafia do jego rzeczywistego draftu, przetrwa odświeżenie i aktualizuje miniaturę oraz pełny prywatny podgląd. Niezapisane ustawienia nie mogą być przedstawiane jako zapisane.
- Zmiana wyglądu nie zmienia treści, mediów, właściciela ani aktualnej publikacji. Wymaga oczekiwanej rewizji; konflikt nie nadpisuje nowszej edycji. Publikacja pozostaje osobną jawną operacją.
- Serwer ustala właściciela z istniejącej zweryfikowanej sesji; zapisy chronione Origin i RLS. Brak identyfikatora właściciela z formularza lub query. Rola klienta nie dostaje bezpośredniego DML.
- Dla konta bez strony nie tworzyć strony ani przykładowej oferty automatycznie. Dodaj/Edytuj pozostają zależne od przyszłego kreatora; ten etap nie udaje ich działania.
- Miniatura i pełny podgląd używają tego samego rzeczywistego renderera POWER i zapisanych danych. Nie zastępować ich bitmapą lub niezależną makietą.

Dopuszczone są tylko niezbędne zmiany w obrębie wyglądu dashboardu, jego adapterów i testów. Nawigacja nadal ma dokładnie Moja strona oraz Kontakty z witryny. Pozostałe blokady MS-06-01 pozostają opisane i nie uzyskują statusu PASS dzięki temu etapowi.

## 6. Schemat, media i zgodność

Rozszerzyć wersjonowany model i walidację po stronie aplikacji oraz bazy, aby legalnie przechowywały POWER i jego palety. Zmiany bazy wyłącznie nowymi migracjami, najpierw sprawdzonymi na izolowanym Supabase. Nie edytować zastosowanych migracji, nie wyłączać RLS i nie osłabiać walidacji publikacji.

Zachować odczyt dotychczasowych dokumentów i historii; nie przepisywać snapshotów ani istniejących draftów bez jawnej operacji właściciela. Zasady obsługi wersji opisać w raporcie. Wspólny korpus testowy musi potwierdzić zgodność walidacji aplikacji i bazy.

Do odbioru POWER używać wyłącznie oznaczonych danych syntetycznych i zaufanych, legalnych statycznych materiałów. Brakującego zdjęcia nie uzupełniać automatycznie. Nie implementować teraz uploadu, R2 ani dowolnego pobierania zdjęć z URL użytkownika. Media właściciela pozostają odrębną zależnością przed użyciem komercyjnym.

## 7. Wyłączenia

Bez BALANCE/ELITE, pełnego kreatora/edytora, uploadów, komercyjnych adresów i DNS, kodu QR, formularza leadowego/magazynu wiadomości, planów/płatności, statystyk, AI i produkcji. Sekcja Kontakt pokazuje rzeczywiste podane kanały kontaktu; nie dodawać formularza, który udaje wysyłanie wiadomości.

**Zakaz modyfikacji strony sprzedażowej, jej komponentów, stylów, układu i zasobów.** Nie uruchamiać całego planu napraw MS-03-03 i nie oznaczać MS-06-01 jako ukończonego.

## 8. Kryteria odbioru

1. Rzeczywisty POWER renderuje różne poprawne dokumenty firmy; żadna treść oferty nie jest wpisana na sztywno w komponentach szablonu.
2. Wszystkie pięć palet rzeczywiście zmienia wygląd; zapis jest trwały, a miniatura i pełny podgląd odpowiadają zapisowi.
3. Ten sam zapisany dokument renderowany z draftu i snapshotu ma zgodną treść oraz ustawienia. Zmiana draftu nie zmienia aktywnej publikacji.
4. Nieznane identyfikatory, obcy właściciel, brak sesji i konflikt rewizji są odrzucane bez skutków ubocznych; dwie rzeczywiste tożsamości A/B i anon potwierdzają izolację.
5. Testy obejmują starszą obsługiwaną wersję, zapis appearance w JS/RPC, pełny cykl zapisu/odświeżenia, brak strony i poprawne pominięcie pustych sekcji. Bez admina/service_role jako dowodu RLS.
6. Playwright sprawdza realny Next.js: pięć palet w 360/768/1440 px, brak overflow, działanie klawiatury, kontrasty, podgląd i zapis. Regresje dashboardu, Auth, landing i modelu stron pozostają pozytywne.
7. Typecheck, lint, Next/OpenNext build i dry-run pozytywne; wdrożony PREVIEW ma potwierdzony SHA i zachowane Access/noindex. Raport odróżnia LOCAL, izolowane CI i hostowane testy; brakujące kontrole nie są oznaczane jako PASS.
8. Właściciel ogląda rzeczywisty POWER i pięć kolorystyk na PREVIEW oraz akceptuje ich wygląd i działanie. Dopiero wtedy odbiór tego etapu; nie stanowi on odbioru pozostałych szablonów, MS-03-03 lub całego MS-06-01.

## 9. Dostarczenie po przyszłej akceptacji

Praca na `ms-04-01-power`, małe commity z ID i bieżące aktualizacje tej karty przy rozpoczęciu, zmianie, blokadzie, PR i odbiorze. Raport IMPLEMENTATION.md: model/wersje, palety, migracje, wyniki i ograniczenia, PR/commity, realne URL PREVIEW oraz bezpieczny rollback bez usuwania historii i otwierania niezwalidowanej publikacji. Sekrety i dane klientów poza Git, Trello i raportem.

Właściciel osobno zatwierdza ten kontrakt i później odbiera rezultat. Do zgody nie tworzyć kodu, migracji, testów implementacji ani ACCEPTANCE.md. Nie rozpoczynać kolejnego kontraktu bez polecenia.
