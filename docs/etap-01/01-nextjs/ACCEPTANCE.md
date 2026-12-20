# Odbiór MS-01-01 – Inicjalizacja Next.js

- Data: 2026-12-20
- Karta: https://trello.com/c/y6qfDsqM
- Wykonawca: Claude Code
- Decyzja właściciela (2026-12-20): „odbieram MS-01-01, scal PR”.
- Wynik: ODEBRANE — odbiór techniczny na podstawie dowodów poniżej.
- Commit aplikacji: f16744e; PR: https://github.com/mdziam78/multisport-wix/pull/1, scalony do `main` jako 089df48.
- Następny podetap: MS-01-02 – Konfiguracja Supabase (start wyłącznie na polecenie właściciela).

## Wersje (stabilne, przypięte w package.json i package-lock.json)

| Pakiet | Wersja |
| --- | --- |
| next | 16.5.3 |
| react, react-dom | 19.3.1 |
| typescript | 5.9.3 (`strict: true`) |
| tailwindcss, @tailwindcss/postcss | 4.3.3 |
| eslint / eslint-config-next | 10.17.0 / 16.5.3 |
| @types/node / @types/react / @types/react-dom | 22.20.8 / 19.3.4 / 19.3.0 |
| Node.js (lokalnie) / npm | 22.19.0 / 10.9.3; wymagane `>=20.9.0` |

Konfiguracja odpowiada oficjalnemu szablonowi `create-next-app` 16.5.3 (`app-tw-empty`, TypeScript) z katalogiem `src/`. Szablon przeniesiono ręcznie, bo generator nadpisałby istniejące `AGENTS.md` i `README.md`.

## Zakres zrealizowany

- Next.js App Router (`src/app`), TypeScript strict, alias `@/*` → `src/*`.
- Podstawowy ekran startowy `/` (`lang="pl"`), bez docelowego designu.
- `package-lock.json`, `.gitignore` (m.in. `.env*`, `.next/`), brak sekretów i plików `.env`.
- Skrypty: `dev`, `build`, `start`, `lint`, `typecheck` (`next typegen && tsc --noEmit`).
- `next.config.ts`: `agentRules: false` i `experimental.agentUpgrade: false` — `next dev` domyślnie dopisuje własne bloki do `AGENTS.md`; wyłączone, aby dokument governance zmieniał tylko właściciel.

Poza zakresem (bez zmian): logowanie, szablony, kreator, Supabase (MS-01-02), preview (MS-01-03), design system (MS-01-04).

## Weryfikacja (2026-12-20)

- `npm run typecheck` — OK, exit 0.
- `npm run lint` — OK, exit 0, brak ostrzeżeń.
- `npm run build` — OK, exit 0; trasy `/` i `/_not-found` statyczne.
- `npm audit --omit=dev` — 0 podatności.
- `npm run dev` → http://localhost:3000 — HTTP 200, nagłówek „Multisport”, tekst „Aplikacja Next.js działa.”; sprawdzone w przeglądarce (Playwright).
- `next start` (build produkcyjny) — `/` HTTP 200, nieistniejąca ścieżka HTTP 404.
- Konsola przeglądarki: jedyny błąd to 404 `/favicon.ico` — projekt nie ma jeszcze favicony (decyzja wizualna, poza zakresem).

## Zgodność z docelową infrastrukturą

- Cloudflare: `@opennextjs/cloudflare` 1.21.2 wymaga `next >=16.5.2` — 16.5.3 spełnia. Adaptera nie instalowano. Do decyzji w MS-01-03: Cloudflare zaleca dla nowych projektów vinext (reimplementacja API Next.js na Vite); Master Contract wymaga rzeczywistego Next.js, więc domyślnie OpenNext.
- Supabase: aplikacja nie zawiera jeszcze klienta; `@supabase/ssr` współpracuje z App Router — konfiguracja w MS-01-02.

## Uruchomienie lokalne

```
npm install
npm run dev
```

Następnie otworzyć http://localhost:3000. Preview publiczne nie istnieje (MS-01-03).
