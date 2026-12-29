# MS-06-01 — Pulpit klienta / prosty dashboard

Wersja 1.0 — zatwierdzona do realizacji przez właściciela, 23.12.2026. Nie jest to odbiór implementacji.
Wykonawca: Codex. Karta: https://trello.com/c/4RBdcRqw.
Dokumentacja: `docs/etap-06/01-client-dashboard/`.
Gałąź dokumentacji: `docs/ms-06-01-dashboard-contract`. Przyszła gałąź implementacji: `ms-06-01-client-dashboard`.

**Właściciel wyraźnie zatwierdził kontrakt i realizację w rozmowie 23.12.2026. Zakres v1.0 pozostaje bez zmian.**

## 1. Cel

Stworzyć prosty dashboard zalogowanego klienta z dokładnie dwiema pozycjami nawigacji:

1. **Moja strona**
2. **Kontakty z witryny**

Dashboard korzysta z istniejącego logowania. Klient widzi wyłącznie własną stronę, kontakty i statystyki. Zgodnie z bieżącą decyzją właściciela Edytuj jest przyciskiem, a statystyki elementem ekranu Moja strona; nie dodawać osobnych pozycji Edytuj, Statystyki lub Ustawienia.

## 2. Moja strona

Jeżeli klient ma stronę, ekran zawiera:

| Element | Działanie |
| --- | --- |
| Nazwa strony | Wyświetlenie zapisanej nazwy. |
| Status | Wersja robocza, opublikowana lub opublikowana z nieopublikowanymi zmianami. |
| Data utworzenia | Rzeczywista data utworzenia strony. |
| Data publikacji | Data aktualnej publikacji; przed publikacją „Nie opublikowano”. |
| Wybrany szablon | Nazwa szablonu oraz możliwość zmiany spośród dostępnych szablonów. |
| Wybrana kolorystyka | Aktualna paleta oraz możliwość jej zmiany w ramach wybranego szablonu. |
| Miniatura strony | Rzeczywisty podgląd własnej strony, zgodny z zapisanym szablonem, kolorystyką i treścią. |
| Przycisk „Edytuj stronę” | Przejście do edycji własnej strony. |
| Kod QR | Kod prowadzący do rzeczywistego publicznego adresu opublikowanej strony. |
| Statystyki odwiedzin — PRO | Liczba odwiedzin własnej strony, pochodząca z rzeczywistych danych. |

Zmiana szablonu lub kolorystyki zapisuje ustawienia wersji roboczej i aktualizuje miniaturę. Nie publikuje zmian automatycznie. Opublikowana strona zmienia się dopiero po jawnej publikacji.

Przed publikacją kod QR nie jest generowany. Nie może prowadzić do panelu, prywatnego podglądu ani technicznego PREVIEW.

W pakiecie FREE statystyki odwiedzin pozostają niedostępne, z krótką informacją „Dostępne w PRO”.

## 3. Klient bez strony

Ekran „Moja strona” pokazuje:

- komunikat „Nie masz jeszcze strony”;
- przycisk **„Dodaj stronę”**, prowadzący do rozpoczęcia tworzenia strony.

Nie wyświetla fikcyjnej miniatury, dat, statystyk ani kodu QR. Samo otwarcie dashboardu nie tworzy strony w bazie.

## 4. Kontakty z witryny

Druga pozycja dashboardu wyświetla wiadomości otrzymane przez formularz własnej witryny.

Lista zawiera:

- datę otrzymania;
- nazwę nadawcy, jeżeli została podana;
- podane dane kontaktowe;
- możliwość odczytania pełnej wiadomości.

Przy braku wiadomości: **„Nie masz jeszcze kontaktów z witryny”**.

Bez CRM, etapów sprzedaży, tagów, automatyzacji i wysyłania odpowiedzi z dashboardu.

## 5. Wygląd i obsługa

Prosty, czytelny interfejs zgodny z zaakceptowanym Design Systemem panelu Multisport. Działanie na telefonie i komputerze, obsługa klawiaturą oraz czytelne stany ładowania, błędu i braku danych.

**Strona sprzedażowa, jej komponenty, style i układ pozostają bez zmian.**

## 6. Granice zakresu i zależności

Kontrakt obejmuje dashboard oraz podłączenie opisanych funkcji do rzeczywistych danych.

Nie obejmuje budowy kreatora, projektowania szablonów, systemu płatności, rozbudowanej analityki ani dodatkowych pozycji panelu.

Przed implementacją należy potwierdzić dostępność: edytora/tworzenia strony, działających szablonów i palet, publicznego adresu strony, wiadomości formularza, informacji o pakiecie oraz pomiaru odwiedzin. Braki należy wskazać jako zależności do rozstrzygnięcia — **bez atrap i samowolnego rozszerzania kontraktu**.

Obowiązują AGENTS.md i Master Contract, z zakresem nawigacji doprecyzowanym przez bieżącą decyzję właściciela w punkcie 1. Nie zmieniać statusu nieodebranego MS-03-03 ani nie rozpoczynać jego poprawek w ramach tego dokumentu. Do akceptacji tego kontraktu karta pozostaje „Pomysły”; nie tworzyć kodu, migracji, testów implementacji ani ACCEPTANCE.md.

## 7. Kryteria odbioru

- Dashboard ma dokładnie dwie uzgodnione pozycje.
- Wszystkie wyświetlane dane są rzeczywiste.
- Zmiana szablonu i kolorystyki zapisuje się, przetrwa odświeżenie i aktualizuje miniaturę.
- Zmiana draftu nie zmienia automatycznie opublikowanej strony.
- Przyciski dodania i edycji prowadzą do właściwych działających ekranów.
- QR otwiera właściwą publiczną stronę.
- Statystyki są dostępne wyłącznie dla PRO; uprawnienie sprawdza również serwer.
- Kontakty i dane strony są izolowane między klientami.
- Testy obejmują brak strony, draft, publikację, zmianę wyglądu, FREE/PRO, wiadomości oraz izolację dwóch kont.
- Gotowy dashboard działa na rzeczywistym PREVIEW i zostaje przedstawiony właścicielowi do odbioru.

**Implementacja może rozpocząć się dopiero po wyraźnej akceptacji właściciela tego kontraktu. Kolejny kontrakt wymaga osobnej zgody.**


## Doprecyzowanie właściciela — MS-07-D08 C, 29.12.2026
Zakaz QR do prywatnego podglądu i technicznych katalogów pozostaje. W zatwierdzonym zakresie MS-07-01 dopuszczony jest oznaczony jako testowy QR wyłącznie do rzeczywiście aktywnej projekcji publikacji na chronionym PREVIEW (`/p/{slug}`, `/p-pro/{slug}`). Nie stanowi dowodu działania produkcyjnych domen ani zgody na produkcję. Produkcyjny QR tylko do rzeczywistego aktywnego publicznego adresu. Pozostałe warunki kontraktu bez zmian; cały MS-06-01 nadal nieodebrany.
