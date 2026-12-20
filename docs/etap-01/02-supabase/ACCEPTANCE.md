# MS-01-02 — Konfiguracja Supabase

Data: 2026-12-20. Wykonawca: Codex.
Karta: https://trello.com/c/uYRZseAg.
Status: ODEBRANE — odbiór techniczny przez właściciela 2026-12-20.
Decyzja właściciela: „Potwierdzam odbiór techniczny MS-01-02 – Konfiguracja Supabase.”
Commit implementacji: `c93ad2d95e1b7b4922ddd74a024c322fae88bc97`.
PR: https://github.com/mdziam78/multisport-wix/pull/2 — scalony do main
jako `2bd55f7a580a56faab1a5431da9fdec7ebc67df3` po ponownym build,
typecheck i lint (wszystkie exit 0). GitHub nie raportował statusów CI ani
uruchomień Actions dla PR; automatyzacja stanowi zakres MS-01-03.
Gałąź: `ms-01-02-supabase`, baza: `1395fdb`.

## Zależność i Git

Właściciel potwierdził odbiór MS-01-01 w poleceniu rozpoczęcia prac.
Po `git fetch origin --prune` lokalny `main` i `origin/main` identyczne
(`git rev-list --left-right --count`: `0 0`), drzewo robocze czyste.
`git merge-base --is-ancestor ms-01-01-nextjs origin/main`: exit 0;
brak commitów gałęzi poza main i brak różnic plików aplikacji.
Lokalną gałąź usunięto przez `git branch -d`; zdalna była już usunięta
(potwierdzone przez fetch i `git ls-remote --heads origin ms-01-01-nextjs`).

## Konfiguracja i izolacja

Znaleziono istniejący, dedykowany projekt `multisport-wix`, utworzony
2026-12-20, region `eu-west-1`, status `ACTIVE_HEALTHY`, PostgreSQL 17.
Nie użyto innych baz ani nie utworzono nowych zasobów/płatnych usług.
Projekt służy wyłącznie bieżącemu LOCAL. Schemat `public`: 0 tabel;
nie zmieniano schematu, ustawień Auth ani danych.

- `@supabase/ssr` 0.12.7, `@supabase/supabase-js` 2.120.1,
  `server-only` 0.0.1: wersje przypięte, lockfile w Git.
- `src/lib/supabase/client.ts`: oficjalny `createBrowserClient`.
- `src/lib/supabase/server.ts`: oficjalny `createServerClient`, nowa instancja
  na żądanie, `await cookies()`, adapter `getAll`/`setAll`, fetch `no-store`.
  Moduł oznaczony `server-only`.
- `config.ts`: bezpieczny błąd bez wartości konfiguracji; tylko klucz
  publishable, HTTPS (HTTP dopuszczone tylko na loopback).
- `.env.example`: puste wartości. `.env.local`: lokalny URL i klucz
  publishable pobrane wyłącznie z dedykowanego projektu; ignorowane przez Git.
  Nie pobierano kluczy secret/service_role ani hasła bazy.
- `supabase/README.md`: zasady migracji i przyszłej izolacji. Brak pustych
  katalogów. Migracje powstaną w `supabase/migrations`, gdy będą potrzebne.

PREVIEW i PRODUCTION wymagają osobnych projektów/baz i osobnych konfiguracji.
Nie zostały utworzone ani wdrożone. Każde środowisko wymaga osobnego builda
z właściwymi `NEXT_PUBLIC_*`; artefaktów LOCAL nie należy promować między nimi.
Brak danych klientów w projekcie/repozytorium. Przyszłe tabele udostępnione
przez API wymagają RLS, uprawnień i polityk zatwierdzonego modelu dostępu.

## Uruchomienie i diagnostyka

1. `npm ci` (PowerShell z blokadą skryptów: `npm.cmd ci`).
2. Skopiuj `.env.example` do `.env.local` i wpisz URL oraz aktywny klucz
   publishable z dedykowanego projektu. Nie wpisuj klucza uprzywilejowanego.
3. `npm run dev`, otwórz http://localhost:3000.

Istniejący nagłówek, tekst i klasy ekranu zachowane. Dodano tylko linię
`Supabase: połączenie potwierdzone.` / `Supabase: połączenie niedostępne.`
w `NODE_ENV=development`. Wynik jest liczony na serwerze przy żądaniu,
z limitem 5 sekund i bez cache. Klient przeglądarkowy jest przygotowany
do późniejszego użycia; ekran nie przesyła konfiguracji do przeglądarki.

Sonda używa klienta serwerowego i zapytania `select * limit 0` do zarezerwowanej,
celowo nieistniejącej relacji `__ms_connection_probe__`. Wyłącznie kod
PostgREST `PGRST205` potwierdza dotarcie z kluczem do cache schematu Data API.
Zwykły 404, odrzucony klucz, błąd konfiguracji lub timeout nie oznacza sukcesu.
Nie tworzyć relacji o tej nazwie. To test dostępności Data API, a nie odczytu
rekordów, transakcji SQL czy uprawnień przyszłego modelu. Połączenie z samą
bazą dodatkowo sprawdzono niezależnym, rzeczywistym zapytaniem SQL.

OpenAPI root wymaga w tym projekcie klucza secret; nie poszerzano uprawnień
diagnostyki, aby go pobierać. Sonda nie ujawnia URL, kluczy, tokenów ani
szczegółowych błędów w HTML/logach.

## Wyniki weryfikacji

- Supabase SQL: `select 1 as connection_ok` → `1`; liczba tabel public → `0`.
- Rzeczywiste wywołania fabryk `createBrowserClient` i `createServerClient`
  z oficjalnego SSR SDK → oczekiwany `PGRST205`. Test SDK wykonany w Node,
  nie jest to test interakcji klienta w przeglądarce ani sesji Auth.
- Błędny publishable key → brak pozytywnej diagnozy.
- Walidacja konfiguracji: poprawna przyjęta; brak klucza, klucz secret i HTTP
  poza localhost odrzucone. Wszystkie sprawdzenia zakończone exit 0.
- `npm run build`: exit 0, `/` i `/_not-found` nadal statyczne.
- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0.
- Instalacja npm: 0 podatności; ostrzeżenia peer zależności ESLint 10
  w istniejącym `eslint-config-next` (bez zmiany zakresu MS-01-01).
- LOCAL HTTP `/`: 200, zachowany nagłówek, rzeczywisty wynik
  `połączenie potwierdzone`; brak klucza publishable i identyfikatora projektu
  w odpowiedzi HTML.
- `.next/server/app/index.html`: brak `Supabase:` w buildzie produkcyjnym.
- `next start --port 3001`: `/` HTTP 200, zachowany nagłówek, brak
  diagnostyki, klucza i identyfikatora projektu; nieistniejąca ścieżka HTTP 404.
  Tymczasowy proces produkcyjny zatrzymano; LOCAL na 3000 nadal HTTP 200
  i `połączenie potwierdzone`.
- `git check-ignore .env.local`: plik ignorowany; `.env.example` nieignorowany.
- `git diff --check`: OK. Przed commitem kontrola śledzonych/staged plików
  pod kątem wartości lokalnej konfiguracji i kluczy: 28 plików, 0 trafień.

## Ograniczenia i dalsze etapy

Nie implementowano logowania, rejestracji, resetu hasła, profili, organizacji,
modelu danych, silnika, kreatora, szablonów, Stripe, AI ani PREVIEW.
Obsługa odświeżania sesji w Proxy oraz nagłówki cache odpowiedzi z cookies
muszą powstać razem z Auth, przed jego użyciem. Adapter `setAll` wymaga
kontekstu pozwalającego na zapis cookies (Route Handler/Server Action);
nie ukrywa błędów zapisu w Server Components. Ten podetap nie obsługuje sesji.
Brak migracji oznacza, że nie ma jeszcze polityk RLS do testowania.

Podetap techniczny przedstawiony do odbioru przez dowody i localhost;
publiczne preview pozostaje wyłączone zgodnie z poleceniem właściciela.
Właściciel odrębnie zlecił MS-01-03 po odbiorze tego podetapu.
