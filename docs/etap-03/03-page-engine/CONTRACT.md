# MS-03-03 — Silnik i walidacja dokumentu strony

Wersja 1.0 — ZATWIERDZONA do realizacji przez właściciela, 23.12.2026. Akceptacja kontraktu nie jest odbiorem implementacji.
Wykonawca: Codex. Karta: https://trello.com/c/yKME5EPs.
Dokumentacja: `docs/etap-03/03-page-engine/`.
Gałąź projektu kontraktu: `docs/ms-03-03-contract`. Przyszła gałąź implementacji: `ms-03-03-page-engine`.
Zależności: odebrane MS-01-01–04, MS-03-01 Auth oraz MS-03-02 model właściciel–strona/RLS.

## 1. Cel i bramka rozpoczęcia

Zbudować wydzielony silnik, który z wersjonowanego, zwalidowanego dokumentu JSONB renderuje stronę one-page. Jeden model i renderer mają stanowić fundament przyszłych szablonów i kreatora. Publikacja musi odrzucać dokument niespełniający minimum biznesowego także przy bezpośrednim wywołaniu Supabase RPC, bez udziału Next.js.

Zakres obejmuje rzeczywisty techniczny podgląd w istniejącej aplikacji Next.js na PREVIEW. Nie oznacza gotowych szablonów POWER/BALANCE/ELITE ani komercyjnego publikowania pod adresem klienta.

Implementacja dopiero po wyraźnym zatwierdzeniu MS-03-03 v1.0 przez właściciela. Przygotowanie dokumentu, karty, commita i roboczego PR nie upoważnia do kodu, migracji, zmian danych ani wdrożenia funkcji. Do akceptacji karta pozostaje „Pomysły”; nie tworzyć testów implementacji ani ACCEPTANCE.md.

Przed realizacją odczytać AGENTS.md, CLAUDE.md, Master Contract, kartę, ten kontrakt, dokumentację i odbiory zależności oraz aktualny Git i schemat bazy. Pracować tylko w `multisport-wix`, na niezależnej gałęzi od aktualnego main, bez nadpisywania równoległej pracy. Użyć dostępnych właściwych skilli Next.js, Supabase/PostgreSQL, bezpieczeństwa, Cloudflare/OpenNext i Playwright; brak skilla nie upoważnia do instalowania przypadkowych pakietów lub zmiany architektury. Wersje i zgodność zależności sprawdzić przed ich dodaniem.

## 2. Dokument biznesowy v1

Koperta bazodanowa `format_version = 1`, rewizja i limit 256 KiB UTF-8 reprezentacji JSONB pozostają z MS-03-02. Wewnątrz dokumentu wprowadzić jawne `schemaVersion: 1`; to wersja treści, nie numer rewizji, publikacji ani planu. Własność, identyfikatory kont, rewizje, status planu i wskaźnik publikacji pozostają poza dokumentem.

Jeden kanoniczny schemat określa dozwolone pola, typy, limity, strukturę i reguły kompletności. Typy TypeScript oraz walidacja zapisu/publikacji muszą być z nim zgodne. Preferować schemat możliwy do wykorzystania w aplikacji i PostgreSQL; jeżeli walidatory są różne, wymagany wspólny korpus testowy z identycznym wynikiem obu, bez ręcznie rozjeżdżających się definicji. Wybór biblioteki/rozszerzenia opisać w raporcie po sprawdzeniu zgodności lokalnego i hostowanego Supabase. Nie pobierać zewnętrznych referencji schematu podczas walidacji.

| Obszar | Reguła v1 |
| --- | --- |
| Działalność | Nazwa 1–100 znaków i krótki opis 1–500; wymagane przy publikacji. Język polski. |
| O mnie/nas | Opcjonalny tekst do 3000 znaków. Brak treści oznacza pominięcie sekcji, bez dopisywania biografii. |
| Oferta | Przy publikacji 1–6 usług; każda nazwa 1–100 i opis 1–1000 znaków. Kolejność z dokumentu, bez dowolnego przestawiania sekcji. |
| Media | Wymagane zdjęcie główne; logo opcjonalne, galeria opcjonalna do 6 zdjęć. Obraz ma jawne odwołanie do zasobu i opis alternatywny do 200 znaków; dekoracyjne logo może mieć pusty alt. Zasady rozwiązywania odwołań w sekcji 4. |
| Kontakt | Przy publikacji przynajmniej jeden poprawny kanał: e-mail przeznaczony do publikacji, telefon lub URL HTTPS. E-mail do 254 znaków, telefon do 32, URL do 2048. Opcjonalny adres/obszar działania do 300 znaków. Nie kopiować e-maila konta Auth. |
| Cennik | Opcjonalne maksymalnie 6 pozycji powiązanych z usługami; kwota całkowita w groszach 0–100000000, waluta wyłącznie PLN, opcjonalna jednostka do 50 znaków. Bez wyliczania podatków i bez wymyślania cen. |
| Wygląd | Zamknięty identyfikator wariantu renderera i klucz koloru z palety Design Systemu. W tym etapie tylko wariant referencyjny; nie zapisywać nazw docelowych szablonów jako już dostępnych. Bez wartości CSS podawanych przez użytkownika. |

Powyższe limity są techniczne, nie stanowią zmiany oferty FREE/PRO. Nazwy pól i dokładną reprezentację referencji usług/mediów utrwalić w schemacie i raporcie; nie dodawać innych funkcji biznesowych. Łańcuchy wymagane nie mogą składać się z białych znaków. Puste opcjonalne sekcje nie są renderowane. Nie obcinać treści po cichu, nie konwertować błędnych typów ani nie usuwać nieznanych pól po to, aby uzyskać pozytywny wynik. Odrzucać nieznane klucze i wersje, nieznane typy sekcji oraz przekroczone limity. Błędy mają stabilny kod i ścieżkę pola; komunikaty po polsku, bez logowania całego payloadu.

Draft może być niekompletny: brak wymaganych biznesowo pól dopuszcza zapis, lecz podane pola nadal muszą mieć poprawny typ, bezpieczną wartość i zachowywać limity. `{}` pozostaje poprawnym początkowym stanem prywatnym. Pełny dokument do publikacji wymaga wersji, wszystkich minimów i rozwiązywalnych mediów. Rozróżnić wynik „poprawny draft” od „gotowy do publikacji”. Nie uzupełniać braków fikcyjną ofertą, kontaktem, zdjęciem lub automatycznie zaznaczoną zgodą.

## 3. Integracja z modelem i walidacja w bazie

Zachować API i niezmienniki MS-03-02: jedna strona na właściciela, prywatny draft, optymistyczne rewizje, atomowe snapshoty, idempotencja, przywracanie do draftu, wycofanie i publiczny odczyt wyłącznie aktualnego snapshotu. Dopuszczone są tylko addytywne migracje niezbędne dla schematu/walidacji i aktualizacje istniejących RPC; nie edytować zastosowanych migracji.

- `site_save_draft` egzekwuje reguły draftu w bazie. `site_publish` pod blokadą sprawdza aktualny dokument według pełnych reguł przed utworzeniem snapshotu i przed ponownym aktywowaniem istniejącego snapshotu. Błąd nie zmienia draftu, historii, numeracji ani wskaźnika. Odmowa musi działać dla surowego RPC zwykłej sesji.
- Przywrócenie obsługiwanej wersji zachowuje reguły draftu i wymaga osobnej publikacji. Nieznana/legacy treść daje kontrolowaną odmowę bez modyfikacji danych; brak automatycznej migracji historii.
- Nie zmieniać ani nie kasować zapisanych wcześniej syntetycznych draftów i niezmiennych snapshotów MS-03-02. Ich strukturalna poprawność nie oznacza poprawności biznesowej. Odczyt właściciela/historii pozostaje możliwy; renderer zgłasza nieobsługiwaną treść. Właściciel może jawnie zapisać nowy poprawny draft. Nie interpretować starego `_test` jako dokumentu strony i nie publikować go ponownie.
- Zachować FORCE RLS, prywatny schemat, ograniczone role bez BYPASSRLS, ustalony search_path, kwalifikację właściciela Auth, kolejność blokad i minimalne granty. Żadnego surowego DML, service_role w aplikacji, zwiększania uprawnień dla przejścia testów lub wyłączania RLS. DDL weryfikować najpierw na odtwarzalnej izolowanej bazie; następnie na dedykowanym PREVIEW.
- Serwerowy adapter Next.js używa istniejącego modułu `src/features/sites`, zweryfikowanej tożsamości i ochrony Origin przy zapisach. GET nie tworzy ani nie zapisuje strony. Odczyty prywatne pozostają no-store i nie trafiają do współdzielonego cache.

## 4. Renderer i bezpieczeństwo treści

Silnik w `src/page-engine` ma przyjmować zwalidowany dokument i kontrolowany resolver mediów, bez zależności od Auth, Supabase, Next request/cookies i danych właściciela. Adapter danych oddzielić od komponentów renderujących. Jeden renderer obsługuje podgląd draftu oraz snapshotu; testowa prezentacja również go używa. Nie tworzyć osobnej makiety udającej działanie silnika.

Stała kolejność sekcji: Hero, O mnie/nas, Oferta, Cennik, Galeria, Kontakt. Renderować dostępne sekcje, bez pustych nagłówków. Hero wykorzystuje rzeczywistą nazwę, opis i zdjęcie; główne wezwanie prowadzi do dostępnego kontaktu. Nagłówek h1 jeden, kolejne poziomy logiczne. Opcjonalne sekcje nie wymuszają dodatkowych treści. Brak fikcyjnych opinii, certyfikatów i statystyk.

Referencyjny wygląd korzysta z istniejących tokenów Design Systemu i własnych komponentów silnika. To techniczna baza dla kolejnych szablonów, nie odbiór projektu POWER/BALANCE/ELITE. Nie importować komponentów strony sprzedażowej, nie zmieniać jej plików, styli, układu ani wspólnych tokenów wpływających na landing. Potrzebne style lokalizować w silniku.

W tym etapie media obsługiwać przez jawny, wersjonowany manifest dozwolonych statycznych zasobów aplikacji i referencje do niego. Manifest ma być wspólny dla walidacji publikacji oraz resolvera; bez możliwości podania dowolnego URL/ścieżki przez RPC. Na PREVIEW użyć materiałów demonstracyjnych z udokumentowanym prawem użycia, bez danych klientów, bez modyfikowania zasobów landing i bez kopiowania ich katalogu. Materiały oznaczyć jako demonstracyjne w otoczeniu podglądu. Nie tworzyć produkcyjnych stron użytkowników z takim zdjęciem. Włączenie przyszłych uploadów/mediów właściciela wymaga osobnego kontraktu i jawnego rozszerzenia obsługiwanych referencji; nie implementować teraz Storage/R2 lub pobierania plików z Internetu.

Treść użytkownika jest zwykłym tekstem, renderowanym z escapingiem React. Zakaz `dangerouslySetInnerHTML`, wykonywania Markdown/HTML/JS/CSS, iframe, skryptów i osadzanych formularzy. Kontakt konstruować z walidowanych wartości; URL tylko HTTPS, bez loginu/hasła, znaków kontrolnych, schematów javascript/data/file i niejawnych protokołów. Linki do nowych okien mają właściwe rel. Nie wykonywać serwerowych fetchy do adresów kontaktowych lub dowolnych mediów użytkownika. Brak sekretów i prywatnych danych w propsach publicznego renderera, HTML, klientowym bundle i logach.

## 5. Rzeczywisty podgląd Next.js / PREVIEW

Udostępnić dwie wąskie powierzchnie technicznego odbioru:

1. `/page-engine` — katalog kilku jawnie syntetycznych przykładów: minimalny poprawny dokument, komplet opcjonalnych sekcji oraz kontrolowane komunikaty błędów. Tylko LOCAL/PREVIEW; poza nimi 404 po stronie serwera. Korzysta z prawdziwego walidatora i renderera, a nie z obrazów gotowych stron. Nie zapisuje danych i nie przyjmuje dowolnego JSON/URL z query.
2. `/app/podglad?source=draft|published` — uwierzytelniony podgląd własnej strony, bez parametru owner/site ID i bez zmiany istniejącego panelu. Osobny ekran z oznaczeniem źródła i rewizji/numeru snapshotu poza dokumentem. Draft czytany wyłącznie jako właściciel. Wariant published pobiera wyłącznie aktualną publiczną projekcję; brak publikacji daje stan „brak publikacji”, bez fallbacku do draftu. Brak strony lub niekompletny/legacy draft daje czytelny stan/diagnostykę, bez tworzenia danych i bez fikcyjnej strony.

To podgląd do odbioru, bez edytora, pól formularza zapisu i przycisków publikuj/przywróć/wycofaj. Cykl danych jest testowany przez istniejące API. Nie tworzyć publicznej trasy odczytującej dowolne drafty, listy stron ani endpointu debug. Nie zmieniać Auth, ustawień Access, DNS, SMTP, planów lub zabezpieczeń w celu umożliwienia demonstracji. Istniejące PREVIEW ma pozostać chronione i noindex.

Cennik/galeria w katalogu demonstrują możliwości schematu, nie uprawnienia planu. Własny podgląd oznaczyć jako techniczny; brak komercyjnej adresacji oraz egzekwowania FREE/PRO nie może być przedstawiony jako gotowa publikacja klienta.

## 6. Wyłączenia i dopuszczone zmiany

Poza zakresem: strona sprzedażowa i jej zasoby/design; docelowe szablony; kreator i pełny dashboard; upload/obróbka obrazów/R2; domeny, slugi, subdomeny i SEO stron klientów; leady i formularze kontaktowe; analityka; AI; płatności i egzekwowanie planów; kasowanie kont/stron i migracja starych treści; produkcyjne wdrożenie. Kontakt w rendererze jest działającym linkiem, nie symulowanym formularzem.

Zmiany ograniczyć do silnika, niezbędnych adapterów sites i nowych tras podglądu, schematu/walidacji/RPC, dedykowanych mediów demonstracyjnych, testów/CI oraz dokumentacji tego podetapu. Minimalna zmiana zależności/konfiguracji jest dopuszczona wyłącznie, gdy wymagana przez ten zakres i bez regresji pozostałej aplikacji. Brak nowych usług płatnych. Konflikt z zakresem lub wymagający zmiany designu zgłosić na tej samej karcie przed kontynuacją zależnych prac.

## 7. Testy i dowody odbioru

| Obszar | Wymagany dowód |
| --- | --- |
| Schemat/walidatory | Poprawny minimalny i pełny dokument, niekompletny draft, puste wymagane pola, granice długości/liczby/rozmiaru, złe typy, klucze, wersje, referencje i protokoły. Ten sam korpus oceniony przez aplikację i bazę; brak różnic. |
| Publikacja przez rzeczywiste API | Zwykła potwierdzona sesja: niepoprawny biznesowo draft nie może zostać opublikowany surowym RPC; stan bazy niezmieniony. Poprawny dokument zapisany, opublikowany i odczytany po przeładowaniu jako ten sam snapshot. Bez administratora/service_role jako dowodu. |
| Cykl i izolacja | A/B/anon: własność i odmowa dostępu do obcego draftu/historii, publicznie tylko aktywny snapshot; zmiana draftu bez zmiany publikacji; restore do draftu, ponowna publikacja, wycofanie; zachowana idempotencja, konflikty, atomowość i niezmienna historia. Pokryć legacy treści bez ich przerabiania. |
| Renderer/bezpieczeństwo | Escaping prób HTML/XSS jako tekstu, odrzucenie niebezpiecznych URL i mediów; brak pustych sekcji, fikcyjnych danych i prywatnych pól w publicznej projekcji/HTML. Brak cache prywatnych odpowiedzi. |
| Playwright | Rzeczywista aplikacja w szerokościach 360, 768 i 1440 px; treść minimalna i pełna, nawigacja klawiaturą, fokus, semantyka, alternatywy obrazów, bez poziomego overflow i poważnych błędów dostępności. Podgląd własnego draftu/publikacji/braku/legacy i odmowa bez sesji. |
| Regresja | Istniejące testy Auth, landing oraz modelu/RLS pozostają zielone; brak zmiany chronionych plików landing potwierdzony diffem. Build, typecheck, lint, Next/OpenNext i Wrangler dry-run pozytywne. |
| Hostowane PREVIEW | Faktyczny deploy i weryfikacja dokładnego SHA, noindex/Access; działające oba podglądy i rzeczywiste dane testowych sesji A/B/anon. Raport odróżnia LOCAL/izolowane CI/host, testy API i UI. Nie deklarować wyniku hosta na podstawie lokalnego testu. |

Konta testowe wyłącznie kontrolowane przez właściciela, bez danych klientów. Hasła i tokeny tylko w bezpiecznym lokalnym wejściu/konfiguracji; nie żądać ich w czacie, nie wpisywać do Git, Trello, raportów, trace lub screenshotów. Dane syntetyczne oznaczone; nie nadpisywać zastanych draftów bez świadomej zgody ich właściciela. Gdy stan współdzielonego PREVIEW uniemożliwia bezpieczny test, odnotować blokadę, zamiast usuwać dane lub omijać ograniczenia.

Nie obniżać asercji, zmieniać fixture tak, aby ominąć sprawdzaną regułę, wyłączać zabezpieczeń lub przedstawiać mocków jako wyników integracyjnych. Uczciwie zapisać wcześniejsze niepowodzenia, poprawki, pominięte kontrole i ograniczenia. Autoryzowany ręczny odbiór Chromium/Auth z MS-03-01 pozostaje ważny; nowe blokady opisywać wyłącznie na podstawie aktualnych faktów.

## 8. Dostarczenie i decyzja właściciela

Po akceptacji kontraktu: implementacja na `ms-03-03-page-engine`, małe commity z ID, PR z opisem rezultatu i testów; aktualizacje tej karty przy rozpoczęciu, zmianie, blokadzie, PR, deploy i odbiorze. Migracje najpierw sprawdzone izolowanie, hostowana historia zgodna z Git. Po pozytywnych kontrolach wdrożyć wyłącznie PREVIEW zgodnie z istniejącym procesem; nie zmieniać produkcji ani nie ponosić kosztów.

Raport `IMPLEMENTATION.md` ma zawierać ostateczny schemat i przykłady syntetyczne, zależności/walidatory, migracje i kompatybilność starszych danych, wyniki/komendy testów, realne URL obu podglądów, SHA/PR/deploy, zakres różnic i instrukcję odtworzenia oraz bezpiecznego wycofania. Rollback nie może usuwać snapshotów ani przywracać możliwości publikacji niezwalidowanej treści; w razie potrzeby publikacja pozostaje zablokowana do naprawy.

Przedstawić działający PREVIEW właścicielowi i przenieść kartę do „Do odbioru”. Odbiór wymaga zgodności technicznej, działania podglądu i akceptacji jego użyteczności przez właściciela; testy ani techniczny wariant referencyjny nie zatwierdzają przyszłych szablonów. Dopiero po wyraźnym odbiorze utworzyć ACCEPTANCE.md i przenieść kartę do „Odebrane”. Nie rozpoczynać ani nie implementować kolejnego kontraktu bez osobnej zgody.
