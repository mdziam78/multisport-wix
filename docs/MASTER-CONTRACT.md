# MULTISPORT MASTER CONTRACT v1.0
Data: 2026-12-20 | Status: ZATWIERDZONY przez właściciela 2026-12-20. MS-00-01 odebrany.
## Produkt
Multisport.pl to prosty generator one-page pozyskujących kontakty dla mikroprzedsiębiorców sportu i fitness. Nie jest uniwersalnym edytorem stron ani CRM. Silnik niezależny od branży, wydzielony moduł, bez osobnego mikroserwisu. Jedna strona na firmę i jeden właściciel w MVP; język polski, PLN. Cel UX: publikacja w mniej niż 5 minut, nie gwarancja.
## Zakres MVP
- Kreator: działalność, oferta, materiały, kontakt, wygląd/publikacja. Minimum danych: nazwa, krótki opis, 1–6 usług, zdjęcie główne, co najmniej jeden kanał kontaktu. Logo i dodatkowe zdjęcia opcjonalne.
- Sekcje: Hero, O mnie/nas, Oferta, Kontakt; opcjonalnie Cennik i Galeria (do 6 zdjęć). Brak pustych sekcji, fikcyjnych opinii, dyplomów, statystyk i placeholderów na publicznych stronach.
- Trzy szablony POWER, BALANCE, ELITE; wspólny model danych i komponenty, mobile first. Użytkownik wybiera styl i kolor, nie projektuje layoutu.
- Panel: Moja strona, Edytuj, Kontakty, Statystyki, Ustawienia. Formularze zapisują lead i powiadamiają właściciela e-mailem. Podstawowe SEO i statystyki. AI wspiera tekst na podstawie faktów, nie generuje kodu. Ręczna edycja zawsze dostępna.
- Publikacja na subdomenie; wersja darmowa i jeden abonament płatny, ceny do odrębnego zatwierdzenia. Własne domeny i integracje Fitfind/Fitguru poza MVP.
- Zakaz: drag-and-drop, własny HTML/CSS, blog, podstrony, sklep, rezerwacje, CRM, system opinii, wielojęzyczność, zarządzanie pracownikami.
## Architektura
Next.js App Router, TypeScript strict, Tailwind/shadcn, Supabase PostgreSQL/Auth/RLS od początku, GitHub, docelowo Cloudflare Workers/R2, Stripe. Innowatt AI/Communication Gateway opcjonalne, nie blokują MVP. Wersje i kompatybilność sprawdzić w odpowiednich podetapach; nie tworzyć zasobów płatnych bez zgody. Zero Lovable.
Jeden silnik renderuje walidowany JSONB; osobne wersje robocze i niezmienne publikacje, jawna operacja publikacji oraz możliwość przywrócenia. Publiczny odczyt wyłącznie opublikowanych danych; prywatne dane i leady izolowane przez RLS i autoryzację serwerową. Sekrety wyłącznie w konfiguracji środowiska; brak danych klientów w repozytorium i preview. Formularze: walidacja, ograniczenie nadużyć, prywatność. Płatności: zweryfikowane, idempotentne webhooki. Szczegóły w kontraktach podetapów.
## Governance – obowiązkowe
1. Wszystkie pliki projektu, dokumentacja, testy, raporty i robocze artefakty wyłącznie w katalogu multisport-wix. Nie tworzyć projektów sąsiednich ani kopii plików. Standardowe cache narzędzi nie są plikami projektu.
2. Kod według funkcjonalności (src/app, src/features, src/page-engine, src/brands, src/lib, src/components); dokumentacja według etapów: docs/etap-NN/NN-nazwa/CONTRACT.md i ACCEPTANCE.md. Migracje w supabase/migrations, testy w tests, CI w .github/workflows. Nie tworzyć pustych lub zbędnych katalogów i raportów.
3. Jedna karta Trello = jeden podetap. Tablica: https://trello.com/b/4tj0BMKZ/multisport-page-builder . Listy: Pomysły, Zatwierdzone, W realizacji, Zablokowane, Do odbioru, Do poprawy, Odebrane.
4. Przed kodowaniem: zatwierdzona karta, zakres, wyłączenia, zależności, wykonawca, kryteria odbioru i ścieżka kontraktu. Aktualizacja karty przy rozpoczęciu, każdej istotnej zmianie, blokadzie, commicie/PR, wdrożeniu i odbiorze. Historia poprawek na tej samej karcie. Brak dostępu do Trello = blokada procesu, zgłosić właścicielowi. Nie deklarować synchronizacji bez wykonania.
5. Next.js działa od pierwszego podetapu. LOCAL, stałe PREVIEW oraz oddzielne PRODUCTION. Każdy wizualny podetap wdrożony do preview i przedstawiony właścicielowi; nie zastępować działającej aplikacji makietą ani testem agenta. Właściciel akceptuje wygląd, użyteczność i funkcje; techniczne podetapy na podstawie dowodów. Nie oznaczać jako Odebrane bez właściwego odbioru.
6. Równoległość wyłącznie przy rozłącznych zakresach i spełnionych zależnościach. Bez samowolnej rozbudowy, zmiany architektury lub zaakceptowanego designu. Zmiany zakresu wymagają decyzji właściciela. Git: małe commity z ID karty, bez duplikatów i sekretów.
7. Testy automatyczne proporcjonalne do ryzyka: build/typecheck, kluczowe ścieżki E2E, izolacja tenantów, publikacja, formularze i płatności. Testy nie zastępują odbioru. Nie publikować produkcyjnie bez zgody; przed komercjalizacją sprawdzić prawa do marki i obowiązki prywatności.
## Roadmapa
00 Governance; 01 Foundation (Next.js, Supabase, Preview, Design System); 02 Auth; 03 Page Engine; 04 Templates (osobna karta na każdy); 05 Builder; 06 Dashboard; 07 Publish; 08 Leads; 09 Business; 10 Release. Dalsze podetapy zatwierdzać przed realizacją. Strona sprzedażowa otrzyma własny podetap przed release.
## Odbiór
Każdy podetap: dowód build/testów odpowiednich do zakresu, ścieżka/URL preview dla UI, commit/PR, aktualna karta, brak niezatwierdzonych zmian. Status faktyczny, nie deklarowany. Master Contract nie upoważnia do produkcyjnego wdrożenia ani ponoszenia kosztów.
