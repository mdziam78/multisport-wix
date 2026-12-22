# MS-03-01 — odbiór Auth / fundament aplikacji v1.0

Data odbioru: 22.12.2026. Status: ODEBRANE przez właściciela.
Kontrakt: [CONTRACT.md](CONTRACT.md). Wyniki i konfiguracja: [IMPLEMENTATION.md](IMPLEMENTATION.md).
Karta: https://trello.com/c/j4PvuZWR.

## Decyzja właściciela

Właściciel po testach rzeczywistego PREVIEW oświadczył w rozmowie:

> odbieram zablokowane etapy, pod kilkudziesięciu minutach działa, chromium nie blokuje odbioru

Decyzję zapisano jako formalny odbiór MS-03-01, którego dotyczy ta rozmowa i karta. Właściciel uznał pozytywne testy ręczne, w tym działanie po oczekiwaniu, za wystarczającą podstawę odbioru mimo opisanych ograniczeń automatyzacji. Blokada Chromium nie wstrzymuje odbioru. Nie zmieniano zabezpieczeń w celu uzyskania tej decyzji.

## Odebrana aplikacja

PREVIEW: https://multisport-wix-preview.mdziam.workers.dev/logowanie.
Kod aplikacji: 8ae31c8501ad42302b97b2f81b7e702625902a09, scalony [PR #26](https://github.com/mdziam78/multisport-wix/pull/26).
[Wdrożenie i weryfikacja runtime — SUCCESS](https://github.com/mdziam78/multisport-wix/actions/runs/50873699831).
[PR #27](https://github.com/mdziam78/multisport-wix/pull/27) uzupełnia dokumentację, odbiór i przygotowany test naturalnego wygaśnięcia; nie zmienia kodu aplikacji ani landing.

Właściciel potwierdził na PREVIEW:

- rejestrację i rzeczywiste potwierdzenie adresu z wiadomości Supabase;
- logowanie, dostęp do /app i zachowanie sesji po odświeżeniu;
- wylogowanie i odmowę ponownego wejścia do /app bez logowania;
- reset przez rzeczywisty e-mail, nowe hasło, odrzucenie starego hasła i ponownie użytego linku;
- osobne logowanie w zwykłym Chrome i incognito oraz niezależność lokalnego wylogowania;
- ciągłość sesji po oczekiwaniu i odświeżeniu strony.

Automatyczne kontrole kodu: npm ci, typecheck, lint, Next/OpenNext build i dry-run — pozytywne CI; 21 testów Auth UI oraz istniejąca regresja landing — PASS. Dokładne komendy, środowiska i odnośniki są w IMPLEMENTATION.md.

## Zachowane ograniczenia dowodów

Pełny automatyczny Playwright LIVE zatrzymano przed rejestracją na logowaniu do Cloudflare Access w Chromium. Nie uzyskał wyniku PASS. Nie wykonano odrębnego automatycznego dowodu odnowienia tokenu po faktycznym exp ani utraty cookies rzeczywistej potwierdzonej sesji. Ręczny test oczekiwania potwierdza ciągłość działania; nie odczytywano tokenu użytkownika ani jego exp. Wyników ręcznych nie przedstawia się jako automatycznych. Właściciel odbiera etap ze świadomością ograniczeń opisanych przed jego decyzją; nie pozostają one blokadą odbioru.

Odbiór dotyczy wyłącznie MS-03-01 i PREVIEW. Nie obejmuje produkcji, integracji CTA landing ani rozpoczęcia kolejnego kontraktu. Nie zmieniono komponentów, stylów ani układu strony sprzedażowej. Nie przekazano dodatkowych sekretów.
