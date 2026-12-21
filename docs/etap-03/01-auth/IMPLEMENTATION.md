# MS-03-01 — stan realizacji

Data: 21.12.2026. Wykonawca: Codex.
Karta: https://trello.com/c/j4PvuZWR.
Gałąź: `ms-03-01-auth`, baza `63f78175328aa9554e28dcbe0ec448e70734f0ce`.
Commit kodu i opisanych testów: `c4294be6346c3779239be7dec5f29330052c99b4`.
Roboczy [PR #26](https://github.com/mdziam78/multisport-wix/pull/26).
[CI kodu — PASS](https://github.com/mdziam78/multisport-wix/actions/runs/50860628051):
npm ci, typecheck, lint, build:preview i dry-run. Deploy i weryfikacja zdalna
zgodnie z istniejącym workflow nie wykonują się dla PR. Zapis tego wyniku
stanowi kolejny commit wyłącznie dokumentacyjny.

**Implementacja częściowa, zablokowana przed pełnym Auth. Nie do odbioru.**
Nie utworzono ACCEPTANCE.md i nie wdrożono tej wersji na zdalne PREVIEW.
Właściciel zatwierdził kontrakt v1.0 oraz realizację, nie odebrał aplikacji.

## Wykonane

- Odczyt AGENTS.md, CLAUDE.md, Master Contract, kontraktu i odbiorów MS-01-02/03/04;
  aktualny origin/main pobrany przed utworzeniem osobnej gałęzi.
- Formularz `/logowanie`, prawdziwa akcja Supabase signInWithPassword,
  walidacja klienta i serwera, bezpieczny polski błąd, loading i przełącznik widoczności hasła.
- Dynamiczne `/app`: minimalne „Moje konto”, aktualny getUser i zweryfikowane
  getClaims, wymóg potwierdzonego adresu, akcja wylogowania.
  Pozytywne logowanie/wylogowanie czeka na konto testowe; nie deklarujemy ich odbioru.
- Request-scoped klienci SSR, cookies HttpOnly/SameSite=Lax i Secure na PREVIEW.
  Auth korzysta z akcji serwerowych; istniejący klient przeglądarkowy nie jest używany.
  Auth jawnie włącza `useSession`; istniejące sondy publiczne domyślnie nie
  odczytują cookies użytkownika, nie odświeżają jego sesji i nie zapisują cookies.
  Proxy odświeża sesję, propaguje cookies do żądania i odpowiedzi, stosuje no-store,
  Pragma i Expires także przy przekierowaniach. Nie zastępuje kontroli w stronie/akcji.
- Matcher wyłącznie Auth i `/app`. Zero zmian `src/features/landing`,
  `src/app/page.tsx`, globalnych stylów, komponentów współdzielonego UI i CTA landing.
- ENERGY i istniejący znak marki odtworzony w osobnym układzie Auth,
  bez edycji komponentu brandingu strony sprzedażowej.
- Nie dodano tabel, migracji, profili ani danych biznesowych. Nie pobierano kluczy
  secret/service_role, nie wyłączano potwierdzenia, nie zmieniano Access/DNS/planów.

## Rzeczywista konfiguracja hostowanego Supabase

Odczyt panelu dedykowanego projektu `multisport-wix`: brak własnego SMTP,
domyślne szablony, edycja szablonów wymaga własnego SMTP. Nie wysyłano
wiadomości na przypadkowy adres i nie próbowano obchodzić ograniczeń.
Domyślna poczta dopuszcza członków organizacji; potrzebny kontrolowany adres testowy.
Panel ostrzega o przekroczeniu limitu organizacji i możliwych ograniczeniach
od 01.01.2027. Decyzja o planie/pozostałych projektach należy do właściciela.

Zapisane i ponownie odczytane ustawienia wyłącznie tego projektu:

- Site URL: `https://multisport-wix-preview.mdziam.workers.dev`
  (wcześniej `http://localhost:3000`).
- Dokładnie dwa Redirect URLs: `http://localhost:3000/auth/confirm` oraz
  `https://multisport-wix-preview.mdziam.workers.dev/auth/confirm`
  (wcześniej lista pusta). Brak wildcardów.
- Szablony, SMTP i ustawienia potwierdzania pozostawione bez zmian.

Planowany przepływ: oficjalny PKCE z domyślnymi wiadomościami i code exchange,
bez mieszania z token_hash. Wymaga otwarcia linku w tym samym profilu przeglądarki
i środowisku, w którym zaczęto rejestrację/reset. Stan rozpoczętego odzyskiwania
i późniejsze uprawnienie do zmiany hasła muszą być zabezpieczone po stronie
serwera i związane ze zweryfikowaną sesją. Sam query param lub niesygnowany
marker cookie nie będą podstawą autoryzacji.

## Blokady i brakujące uzgodnienia

W rozmowie zadano pytania, na które nie otrzymano jeszcze odpowiedzi:

1. Kontrolowany adres do rejestracji, potwierdzenia i resetu; przy domyślnym SMTP
   musi należeć do członka organizacji. Potrzebna również możliwość odczytu
   wiadomości przez właściciela lub autoryzowany kanał testowy.
2. Kontrakt §3 wymaga uzgodnienia wspólnych zmian przed edycją. Oczekuje zgoda
   na techniczne zmiany `package.json`/lockfile, `.env.example`, konfiguracji
   Playwright, workflow oraz skryptów przygotowania/weryfikacji PREVIEW.
   Plan: przypięta biblioteka zabezpieczająca stan przepływu (`iron-session`),
   osobny `AUTH_FLOW_SECRET` poza Git, testy bez sekretów w PR oraz zaufane testy
   hostowanego Auth. Żaden z tych plików nie został na tym etapie zmieniony.

Bez odpowiedzi nie kończyć resetu na podstawie niezabezpieczonego markera,
nie udawać wysyłki, nie kupować SMTP ani nie wyłączać potwierdzenia e-maila.

## Wyniki kontroli częściowej wersji

Wyniki odnoszą się do powyższego zakresu, **nie do całego kontraktu**:

| Kontrola | Wynik |
| --- | --- |
| `npm ci` | exit 0, 708 pakietów, 0 podatności; ostrzeżenia istniejących peer dependencies ESLint; około 19 min |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 |
| `npm run build` | exit 0; `/app` i `/logowanie` dynamiczne |
| `npm run build:preview` | exit 0, Next 16.5.3 / OpenNext 1.21.2 |
| `npx wrangler deploy --dry-run` | exit 0, brak wdrożenia |
| `npx playwright test tests/auth.spec.ts` | exit 0, **7 PASS**, Chromium, LOCAL |
| Lokalny workerd na 8787 | `/logowanie` 200 i poprawny h1/noindex/no-store; `/app` 307 do `/logowanie`, no-store; `/` 200 |

Playwright: trzy szerokości 360/768/1440, brak overflow, axe WCAG 2 A/AA i 2.1 AA
bez wykrytych naruszeń, klawiatura i focus, przełączanie widoczności hasła,
walidacja z wyłączonym JavaScript, dwa niezależne **anonimowe** konteksty,
odrzucenie nieprawidłowego cookie, bezpieczny błąd logowania i brak zewnętrznego
przekierowania dla podanego `next`. Rzeczywisty hostowany Auth odpowiedział
HTTP 400 `invalid_credentials` na syntetyczne dane; brak mocków.
To nie jest test izolacji dwóch zalogowanych użytkowników.

Pierwsze próby testu natywnego formularza wykryły, że `Referrer-Policy: no-referrer`
usuwa Origin potrzebny do CSRF Next. Zastosowano `strict-origin`, który zachowuje
Origin i nie ujawnia ścieżki/query w refererze; bez zmian kontroli CSRF.
Poprawiono także selektor alertu, który wcześniej obejmował announcer Next.
Nie uznano nieudanych przebiegów za sukces. Pierwsze `npm ci` z sandboxa
odmówiło zapisu standardowego cache; powtórzenie z autoryzowanym dostępem przeszło.

OpenNext ostrzega o Windows i eksperymentalnej obsłudze Node middleware.
Pakowanie i opisany odczyt w rzeczywistym lokalnym workerd działają;
odświeżanie zalogowanej sesji i zdalne PREVIEW nadal wymagają testów.
Uruchomiony watcher lokalnego Wranglera podczas kolejnego builda widział
przejściowo brakujące pliki `.open-next`. Nie jest to pozytywny test;
runtime należy uruchamiać po zakończeniu builda, bez równoległego nadpisywania
jego artefaktów. Procesy testowe są zatrzymywane po weryfikacji.

Niewykonane: rejestracja, potwierdzenie, poprawne logowanie, reset i nowe hasło,
zużyte/błędne/wygasłe linki, odświeżenie/wygasanie zalogowanej sesji,
wylogowanie i ponowne wejście, dwa zalogowane konteksty, pełne testy UI wszystkich
tras oraz hostowane przepływy za Access. Powiązanie SHA z nowym zdalnym wdrożeniem
nie istnieje, ponieważ nie wykonano deploya tej częściowej wersji.

## Powtórzenie i wycofanie

LOCAL: istniejące `.env.local`, `npm ci`, `npm run dev`, drugi terminal:
`npx playwright test tests/auth.spec.ts`. Test negatywny łączy się z dedykowanym
Auth i zużywa limit prób; nie wykonuje rejestracji ani wysyłki.
Artefakty Playwright pozostają w ignorowanym `test-results/`.

Wycofanie kodu: odwrócić własny commit przez PR; nie usuwać cudzych zmian.
Ustawienia Supabase można odtworzyć do wartości „wcześniej” wymienionych powyżej.
Nie usuwać kont i nie resetować bazy. Nie ma wdrożenia tej wersji do wycofania.

## Źródła sprawdzone 21.12.2026

- [Supabase changelog](https://supabase.com/changelog.md)
- [Oficjalny SSR i cookies](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- [Hasła](https://supabase.com/docs/guides/auth/passwords) i [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow)
- [SMTP](https://supabase.com/docs/guides/auth/auth-smtp) i [limity](https://supabase.com/docs/guides/auth/rate-limits)
- [Next Proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy) i [bezpieczeństwo danych](https://nextjs.org/docs/app/guides/data-security)
- [Cloudflare OpenNext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/)
- [Playwright Auth](https://playwright.dev/docs/auth)
- [iron-session](https://github.com/vvo/iron-session) — rozważana biblioteka, jeszcze niezainstalowana.

Zastosowano skille Supabase, Workers best practices i Wrangler. W dostępnym
katalogu nie znaleziono osobnych skilli developerskich Next.js/Playwright;
API zweryfikowano w oficjalnej dokumentacji i zainstalowanych pakietach.
