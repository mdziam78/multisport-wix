# MS-01-03 — Środowisko PREVIEW

Data: 2026-12-20. Wykonawca: Codex.
Karta: https://trello.com/c/V16o3Smy.
Gałąź: `ms-01-03-preview`, baza `b37e072`.
Status: ZABLOKOWANE — konfiguracja i build gotowe; wdrożenie aplikacji i test
automatyzacji oczekują na dedykowane poświadczenia Cloudflare oraz zakres
`workflow` lokalnego tokenu GitHub.

## Zależności i decyzje

MS-01-01 i MS-01-02 odebrane przez właściciela. PR #2 (`c93ad2d`) scalony
jako `2bd55f7`, formalny odbiór wypchnięty jako `b37e072`. Pełne scalenie
potwierdzone; gałąź MS-01-02 usunięta lokalnie i zdalnie. Przed rozpoczęciem
MS-01-03 `main` identyczny z `origin/main` (0/0), drzewo robocze czyste.

Właściciel zatwierdził wspólny Supabase `multisport-wix` dla LOCAL + PREVIEW
(odpowiedź „tak-wspólny”). Zastępuje to założenie o oddzielnych projektach
LOCAL/PREVIEW z dokumentacji MS-01-02. Przyszłe PRODUCTION wymaga odrębnej bazy
i konfiguracji. Nie zmieniano danych/schematu Supabase, nie tworzono zasobów
Supabase ani nie pobierano kluczy uprzywilejowanych.

## Zgodność technologiczna

Next.js 16.5.3, React i istniejące zależności aplikacji zachowane.
`@opennextjs/cloudflare` 1.21.2 akceptuje Next.js `>=16.5.2`; build adaptera
ukończony bez flagi pozwalającej na niewspieraną wersję. Wrangler 4.176.0,
`nodejs_compat`, compatibility date `2026-12-20`.

Cloudflare zaleca obecnie vinext dla nowych aplikacji. Nie migrowano:
kontrakt wymaga rzeczywistego Next.js. Sprawdzony CLI `cf` 1.2.0 odrzuca
OpenNext (komunikat „OpenNext builds are not supported by cf”). Zgodnie
z oficjalną instrukcją adaptera zastosowano Wrangler; `cf` usunięto.
Nie zmieniono frameworka ani architektury.

Dodano override Terser 5.51.4, ponieważ adapter wprowadzał podatną wersję
przechodnią (GHSA-6jpm-p5cq-9q44). Po poprawce npm raportuje 0 podatności.

Źródła zweryfikowane 2026-12-20:

- [Cloudflare OpenNext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)
- [OpenNext setup](https://opennext.js.org/cloudflare/get-started)
- [Cloudflare CI/CD](https://developers.cloudflare.com/workers/ci-cd/)
- [workers.dev i Access](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
- [CLI cf](https://developers.cloudflare.com/cf/projects/)
- [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)

## Konfiguracja

- Worker `multisport-wix-preview`, adres docelowy:
  https://multisport-wix-preview.mdziam.workers.dev.
- `wrangler.jsonc`: osobny Worker PREVIEW, bez routes/custom domains,
  brak zmian DNS `multisport.pl`. Wyłączone alternatywne Version URLs.
- Bez R2, KV, D1, Durable Objects, kolejek, Images i płatnych dodatków
  obserwowalności. Nie aktywowano subskrypcji ani planów. Istniejące konto
  Workers ma model standard; stosuje się istniejące limity konta.
- `open-next.config.ts`: oficjalny adapter, domyślne nieaktywne cache/ISR.
- `scripts/prepare-preview.mjs`: tylko URL i publishable key do ignorowanego
  `.cloudflare/preview-secrets.json`; commit do `preview-build.json`.
- `scripts/deploy-preview.mjs`: wdraża z tym SHA, `--strict`, sekrety z JSON;
  brak kluczy w argumentach i repozytorium. Obie zmienne Supabase zapisane
  jako zaszyfrowane GitHub Secrets. Token API Cloudflare tylko w kroku deploy.
- `APP_ENV=preview` i `APP_GIT_SHA`: identyfikacja środowiska i kodu.
- `/api/preview/status`: wyłącznie PREVIEW, dynamiczny, `no-store`; zwraca
  środowisko, commit i ogólny wynik sondy Data API. Nie ujawnia konfiguracji
  ani błędów. Lokalnie bez `APP_ENV=preview` zwraca 404.
- Sonda ma ograniczenia opisane w MS-01-02: rozpoznaje PGRST205 dla celowo
  nieistniejącej relacji, nie potwierdza uprawnień przyszłych tabel.
- `robots.txt`: `Disallow: /`; X-Robots-Tag noindex/nofollow/noarchive/nosnippet
  w Next.js i `_headers` statycznych zasobów Workers. Access jest właściwą
  ochroną dostępu; robots nie stanowi mechanizmu autoryzacji.
- Wygląd i kod ekranu startowego niezmienione. Diagnostyka MS-01-02 pozostaje
  wyłącznie w development. Endpoint infrastrukturalny nie dodaje ekranu/UI.

## Dostęp i automatyzacja

Utworzono Workera i aplikację Cloudflare Access przypisaną do całego Workera,
z polityką tylko dla właściciela (konto Cloudflare), sesja 8 h. Nie zmieniano
polityk innych produktów. Właściwa aplikacja Next.js jeszcze niewdrożona.

Workflow `.github/workflows/preview.yml`: PR → typecheck/lint/build/dry-run,
push do main → te same kontrole, deploy i test chronionego URL. Akcje
checkout/setup-node przypięte SHA, `contents: read`, bez utrwalania tokenu Git.
PR nie dostaje sekretów Supabase/Cloudflare; build używa fikcyjnej konfiguracji
bez połączenia. Początkowa gałąź `ms-01-03-preview` służy wyłącznie do testu
wdrożenia infrastruktury przed scaleniem; należy usunąć ją z triggera po teście.

`scripts/verify-preview.mjs`: odrzucenie anonimowego dostępu, odczyt strony,
robots i statusu po Access, noindex, brak kluczy/URL bazy, zgodność wdrożonego
commita z GitHub SHA oraz rzeczywista sonda Data API.

Blokada: lokalne CLI nie jest zalogowane; konektor Cloudflare OAuth nie
obsługuje tworzenia tokenów API. Właściciela poproszono o zapis dedykowanego
`CLOUDFLARE_API_TOKEN` w GitHub Secrets (Workers Scripts Edit, Account Settings
Read, wyłącznie konto projektu, bez DNS). Nie wykorzystywano tokenów innych
produktów. Automatyczna kontrola odrzuciła próbę utworzenia tokenu Access
na 90 dni do testów CI, wymagając wyraźnej zgody na odbiorcę i zakres;
poproszono właściciela o tę zgodę. Bez tokenów nie deklarujemy udanego deploya.

GitHub dodatkowo odrzucił push pliku workflow: lokalny OAuth nie ma zakresu
`workflow`. Właściciela poproszono o `gh auth refresh -h github.com -s workflow`.
Plik workflow pozostaje w osobnym lokalnym commicie do wypchnięcia po uzyskaniu
zakresu. PR roboczy udostępnia pozostałe pliki implementacji i dowody;
nie jest to pełny PR gotowy do scalenia/odbioru. Odrzucony początkowy push
nie uruchomił CI. Nie obchodzono braku uprawnień do zapisania workflow.

## Uruchomienie i weryfikacja

LOCAL: `npm ci`, konfiguracja `.env.local` według MS-01-02, `npm run dev`.
PREVIEW: `npm run build:preview`, `npm run deploy:preview` przy dedykowanym
tokenie Cloudflare. W CI robi to workflow. `npm run verify:preview` wymaga
poświadczenia Access i oczekiwanego `GITHUB_SHA`.

- Ponowne build/typecheck/lint MS-01-02 przed scaleniem: OK.
- Build Next.js i adaptera OpenNext z finalną konfiguracją Wrangler: OK.
- `npm run cf:typegen`: OK, typy wygenerowane w ignorowanym `.cloudflare`.
- LOCAL http://localhost:3000: HTTP 200, zachowany ekran i rzeczywista
  diagnostyka development potwierdzająca połączenie.
- Lokalny workerd (`wrangler dev`, port 8787): `/`, `/robots.txt`,
  `/api/preview/status` HTTP 200, noindex; status zwraca commit i
  `supabaseDataApi: available`. Ekran bez diagnostyki development.
  Proces testowy 8787 zatrzymano; Next.js na 3000 pozostawiono.
- `wrangler deploy --dry-run`: pakowanie OK, gzip około 972 KiB,
  bez tworzenia zasobów. Typecheck i lint finalnej konfiguracji: OK.
- Zdalny workers.dev: anonimowo HTTP 302 do Cloudflare Access;
  to potwierdzenie ochrony Workera, jeszcze nie działającej aplikacji Next.js.
- Zdalny deploy, rzeczywiste testy Access i automatyzacji: jeszcze oczekiwane.

Nie oznaczać jako Do odbioru przed rzeczywistym uruchomieniem i weryfikacją.
Nie wdrażano PRODUCTION, nie rozpoczynano MS-01-04.
