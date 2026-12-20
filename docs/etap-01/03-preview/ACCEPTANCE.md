# MS-01-03 — Środowisko PREVIEW

Data: 2026-12-20. Wykonawca: Codex.
Karta: https://trello.com/c/V16o3Smy.
Gałąź: `ms-01-03-preview`, baza `b37e072`.
Status: DO ODBIORU — aplikacja rzeczywiście wdrożona, automatyzacja i ochrona
zweryfikowane. Formalny odbiór MS-01-03 przez właściciela jeszcze oczekiwany.
PR: https://github.com/mdziam78/multisport-wix/pull/3.
PREVIEW: https://multisport-wix-preview.mdziam.workers.dev.
Wdrożony commit: `cb18dc8acac2b6a0650fa8d7fdff7349b3178252`.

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
z polityką dla właściciela (konto Cloudflare), sesja 8 h. Właściciel odrębnie
zlecił utworzenie tokenu Access do testów GitHub Actions. Token ma osobną
politykę Service Auth wyłącznie w tej aplikacji; nie daje dostępu do panelu
Cloudflare ani innych produktów. Wygasa 2027-03-20T19:24:57Z (90 dni).
Poświadczenia zapisane jako PREVIEW_ACCESS_CLIENT_ID i
PREVIEW_ACCESS_CLIENT_SECRET w GitHub Secrets. Przed wygaśnięciem właściciel
musi odnowić token, uaktualnić oba sekrety i politykę oraz unieważnić stary.
Nie zmieniano polityk innych produktów.

Workflow `.github/workflows/preview.yml`: PR → typecheck/lint/build/dry-run,
push do main → te same kontrole, deploy i test chronionego URL. Akcje
checkout/setup-node przypięte SHA, `contents: read`, bez utrwalania tokenu Git.
PR nie dostaje sekretów Supabase/Cloudflare; build używa fikcyjnej konfiguracji
bez połączenia. Początkowy trigger gałęzi `ms-01-03-preview` posłużył do
rzeczywistego testu build/deploy/weryfikacji przed scaleniem; po sukcesie
usunięto go. Finalna konfiguracja: automatyczne wdrożenia tylko po push main
(w tym scaleniu PR), dodatkowo ręczne workflow_dispatch. PR uruchamia kontrole
bez wdrożenia. Podetap nie upoważnia do samodzielnego scalenia PR #3.

`scripts/verify-preview.mjs`: odrzucenie anonimowego dostępu, odczyt strony,
robots i statusu po Access, noindex, brak kluczy/URL bazy, zgodność wdrożonego
commita z GitHub SHA oraz rzeczywista sonda Data API. Do 10 prób co 3 sekundy
obsługuje propagację nowej wersji; każda próba musi przejść pełne kontrole,
w tym zgodność commita. Stara wersja nie jest uznawana za sukces.

Wcześniejsze blokady usunięte przez właściciela: CLOUDFLARE_API_TOKEN dodany
do GitHub Secrets, zakres GitHub workflow przyznany, token Access odrębnie
autoryzowany. Nie wykorzystywano tokenów innych produktów. Początkowy push
workflow odrzucony z powodu zakresu nie uruchomił CI; po przyznaniu zakresu
plik został prawidłowo wypchnięty i znajduje się w PR.

Pierwsze próby CI ujawniły problem przekazywania opisu wersji ze spacjami,
konflikt `--strict` z tymczasowym Workerem utworzonym przez agenta przez API
oraz krótką propagację poprzedniej wersji 503. Poprawiono argument opisu;
potwierdzono zawartość tymczasowego Workera przed pierwszym nadpisaniem;
po pierwszym deployu przywrócono `--strict` i zweryfikowano aktualizację.
Test propagacji nadal wymaga dokładnego commita. Obecnie brak blokad.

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
- [Pełny automatyczny deploy i test](https://github.com/mdziam78/multisport-wix/actions/runs/50669802598):
  sukces dla `cb18dc8`. npm ci, typecheck, lint, build Next/OpenNext,
  dry-run, deploy z `--strict`, test chronionego PREVIEW — OK.
- [Kontrole PR dla wdrożonego kodu](https://github.com/mdziam78/multisport-wix/actions/runs/50669807567):
  typecheck, lint, build i dry-run; bez dostępu do sekretów i bez deploya.
- Zdalny `/`: HTTP 200 po Access, zachowany ekran, brak diagnostyki development.
  `/robots.txt`: HTTP 200, Disallow: /. Wszystkie trasy mają noindex.
- Zdalny `/api/preview/status`: HTTP 200, środowisko preview, oczekiwany
  commit i `supabaseDataApi: available`; bez kluczy i URL Supabase.
- Zdalny dostęp anonimowy do strony i CSS: HTTP 302 do Access;
  błędny token dla statusu: HTTP 401. CSS po Access: HTTP 200 i noindex.
- Cloudflare API potwierdza: workers.dev włączone, alternatywne Version URLs
  wyłączone, zmienne Supabase typu secret_text, compatibility date zgodna.
- Kontrola repozytorium: brak wartości lokalnej konfiguracji/sekretów;
  tymczasowy lokalny plik transportu tokenu Access usunięty po testach.

Automatyzację faktycznie przetestowano na push gałęzi infrastrukturalnej,
tym samym jobem, który po scaleniu działa na main. PR #3 jeszcze niescalony,
więc run po jego scaleniu do main nie mógł dotąd wystąpić. Końcowy commit
dokumentacji i usunięcia triggera bootstrap nie zmienia wdrożonej aplikacji;
API status identyfikuje faktycznie wdrożony commit powyżej.

Rollback: w Cloudflare Workers wybrać poprzednią zweryfikowaną wersję tego
Workera (lub odwrócić commit na main przez PR). Nie dotykać produkcji ani baz
innych produktów. Klucze API Cloudflare i token testowy Access rotuje właściciel
w GitHub Secrets; utrata tokenu Access blokuje test CI, nie otwiera PREVIEW.

Nie wdrażano PRODUCTION, nie zmieniano DNS multisport.pl, nie rozpoczynano
MS-01-04. Odbiór właściciela pozostaje odrębną decyzją.
