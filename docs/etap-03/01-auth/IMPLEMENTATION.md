# MS-03-01 — realizacja Auth

Data: 21.12.2026. Wykonawca: Codex. Gałąź: ms-03-01-auth.
Karta: https://trello.com/c/j4PvuZWR. Roboczy PR: https://github.com/mdziam78/multisport-wix/pull/26.
Kod i lokalne wyniki: 4139d92da45c8c177a184c08c884af5f19004701.
CI tego kodu: [PREVIEW](https://github.com/mdziam78/multisport-wix/actions/runs/50867831735),
[Auth UI](https://github.com/mdziam78/multisport-wix/actions/runs/50867831860),
[Landing UI](https://github.com/mdziam78/multisport-wix/actions/runs/50867831816).
Są to kontrole PR, nie wdrożenie. Zapis tych odnośników jest osobnym commitem dokumentacji.
Wszystkie trzy kontrole powyższego SHA zakończyły się SUCCESS. Finalny npm ci,
typecheck, lint, Next/OpenNext build i dry-run przeszły w CI; Auth UI wykonało
21 testów bez kont i poczty, a istniejąca regresja landing również przeszła.

**Kod tras zaimplementowany; pełne testy e-mail i sesji oraz zdalne wdrożenie niewykonane. Nie do odbioru.**
Kontrakt v1.0 zatwierdzony przez właściciela. Brak ACCEPTANCE.md i kolejnego kontraktu.

## Kod i bezpieczeństwo

- /rejestracja: rzeczywiste signUp, walidacja klienta/serwera, potwierdzenie hasła, neutralna odpowiedź dla istniejącego konta. Sesja zwrócona bez wymaganego potwierdzenia jest wylogowywana.
- /logowanie: signInWithPassword, polskie błędy, zweryfikowane getClaims i aktualny getUser. Potwierdzony użytkownik trafia do /app; aktywny reset do /ustaw-haslo.
- /odzyskaj-haslo: resetPasswordForEmail i jednakowa odpowiedź niezależna od istnienia konta/dostępności wysyłki. Bez deklarowania dostarczenia przy błędzie.
- /auth/confirm: oficjalny PKCE exchangeCodeForSession, wyłącznie parametr code. Bez next/returnTo/type/token_hash. Rodzaj operacji pochodzi z zabezpieczonego stanu serwera powiązanego ze skrótem dokładnego verifiera SDK. Weryfikacja rzeczywistej tożsamości przed stałym przekierowaniem.
- /ustaw-haslo: formularz tylko z ważnym grantem związanym z aktualnym session_id i id użytkownika. Grant ważny 10 minut. updateUser, zamknięcie przepływu i globalne signOut, powrót do logowania. Błędy linku/kończenia sesji obsługuje /auth/blad.
- /app: minimalne Moje konto, aktualna autoryzacja serwerowa, bez kreatora/dashboardu; wylogowanie przez Server Action, scope local.
- ENERGY: istniejący znak i komponenty, polskie etykiety, autocomplete, focus, pokaż/ukryj hasło, loading i mobile. Hasło 12–128 znaków, wklejanie dozwolone; dodatkowo obowiązują walidacja i rate limits Auth.
- Request-scoped @supabase/ssr, cookies HttpOnly/SameSite=Lax/Secure na PREVIEW. Proxy tylko Auth i /app, odświeżanie i propagacja cookies, no-store/Pragma/Expires. Autoryzacja w stronach i akcjach niezależna od proxy. Publiczne sondy nie czytają cookies użytkownika.
- iron-session 9.1.1 chroni stan przepływu przez AUTH_FLOW_SECRET. Cookie zawiera typ, czas, identyfikatory/digest, nigdy hasła lub tokeny Supabase. Nie jest drugim źródłem tożsamości. Brak własnych tabel sesji/localStorage.
- Stały Origin i cele redirectów. Referrer-Policy strict-origin zachowuje Origin do CSRF bez ujawniania ścieżki/query. Callback wyłączony z development request logging; automatyczne logowanie funkcji serwerowych wyłączone.
- Sekret i dane kontrolowanego konta tylko w ignorowanych .env.local/.dev.vars. Sekret nie występuje w publicznych assets; wartość nie jest raportowana. .env.example zawiera puste zmienne.
- iron-session wymaga Node >=22.13.0; LOCAL i istniejące CI używają 22.19.0. Pozostałe wersje zachowane. Dodano 4 pakiety wynikające z biblioteki, npm zgłosił 0 podatności.
- Synchronizacja z origin/main b929f36 przez merge 754f212. Diff względem tego main dla src/features/landing, src/app/page.tsx i src/app/globals.css pusty. Wspólne zmiany wyłącznie dla konfiguracji Auth/testów/logów/transportu sekretu.
- Brak migracji, profili, tabel biznesowych, uprawnień PRO, Access/DNS/SMTP/planów i produkcji. Nie pobierano kluczy service_role/secret Supabase.

## Zgody i blokada

Właściciel przekazał kontrolowany adres i zgodę na testy. Sprawdzono tylko agregat liczby kont dla tego adresu: 0. Nie odczytywano danych innych użytkowników. Adres i hasła nie trafiają do repozytorium lub raportu.

**Automatyczny przegląd uprawnień odrzucił trwały zapis AUTH_FLOW_SECRET w GitHub Actions Secrets**, uznając zgodę na testy za niewystarczającą dla tej zmiany konfiguracji bezpieczeństwa. Operacja nie została wykonana ani ponowiona inną drogą. Właściciel otrzymał osobne pytanie o zapis sekretu w mdziam78/multisport-wix i przekazanie do istniejącego Workera PREVIEW. Brak odpowiedzi blokuje scalenie/nowe wdrożenie. Lokalna konfiguracja nie zastępuje zgody na konfigurację zdalną.

Dedykowany Supabase multisport-wix, wspólny LOCAL/PREVIEW zgodnie z MS-01-03. Zastany brak własnego SMTP i edycji domyślnych szablonów. Domyślna poczta dopuszcza członków organizacji i ma limit 2 wiadomości/h; dostępność dla wskazanego adresu pozostaje do sprawdzenia. W tej kontynuacji nie wysyłano jeszcze wiadomości; pełny test planowany na PREVIEW bez powtórzenia wysyłki lokalnej.

Wcześniej zapisano i odczytano wyłącznie w tym projekcie:
- Site URL https://multisport-wix-preview.mdziam.workers.dev (wcześniej http://localhost:3000).
- Dokładnie dwa Redirect URLs: http://localhost:3000/auth/confirm oraz https://multisport-wix-preview.mdziam.workers.dev/auth/confirm (wcześniej lista pusta).
- Bez wildcardów i zmian szablonów, SMTP, potwierdzania lub członkostwa organizacji.

Panel wcześniej zgłaszał przekroczenie limitu organizacji z możliwymi ograniczeniami od 01.01.2027. Nie zmieniano planu/innych projektów. PKCE wymaga linku w tym samym profilu i środowisku. Nie stosować administracyjnego generateLink ani zmiany email_confirmed_at zamiast poczty.

## Faktycznie wykonane kontrole

| Kontrola | Wynik |
| --- | --- |
| npm install --save-exact iron-session@9.1.1 | exit 0, 4 pakiety, 0 podatności |
| npm run typecheck | exit 0 |
| npm run lint | exit 0 |
| npm run build:preview, w tym npm run build | exit 0, wszystkie trasy Auth dynamiczne |
| npx wrangler deploy --dry-run | exit 0, bez wdrożenia |
| npx playwright test tests/auth.spec.ts | exit 0, 21 PASS, Chromium LOCAL |
| Świeży lokalny workerd | pięć ekranów Auth 200, /app 307, błędny callback 303 do /auth/blad, no-store/noindex; brak formularza resetu bez grantu |
| Publiczne assets | 0 wystąpień wartości AUTH_FLOW_SECRET |

Testy UI: 360/768/1440, axe WCAG A/AA i 2.1 AA, brak overflow, klawiatura, show/hide password, walidacja serwera bez JS, odrzucenie błędnego cookie/query jako dowodu resetu, zamknięty callback i obcy Origin. Bez pozytywnych sesji lub dostawy e-mail. Wcześniejszy hostowany test potwierdził 400 invalid_credentials (kod c4294be, CI https://github.com/mdziam78/multisport-wix/actions/runs/50860628051); nie zastępuje pełnego Auth.

Pierwszy rozszerzony przebieg: 19 PASS/1 FAIL (ERR_CONNECTION_RESET podczas restartu po edycji configu). Po ustabilizowaniu 21/21 PASS, bez osłabiania zabezpieczeń. Offline aktualizacja lockfile: ENOTCACHED dla opcjonalnego pakietu platformowego; nie uznano jej za npm ci. Zgodność finalnego lockfile sprawdza istniejące CI przez rzeczywiste npm ci. OpenNext ostrzega o Windows i eksperymentalnym Node Proxy; lokalny workerd działa w opisanym zakresie. Nie uruchamiać watchera podczas przebudowy .open-next.

## Testy realnego konta — przygotowane, niewykonane

Osobne tests/auth-live.spec.ts i playwright.auth-live.config.ts, wyłączone z domyślnych testów PR. Kontrolowane konto, rzeczywiste UI i wiadomości Supabase, bez mocków. Trace/screenshot/video wyłączone, hasła nie są używane w logowanych locator.fill. Test oczekuje rzeczywistych linków w ignorowanych .cloudflare/auth-signup-link.txt i .cloudflare/auth-recovery-link.txt, waliduje host/typ/cel i usuwa plik po odczycie. Nie zastępuje linku tokenem administracyjnym.

PREVIEW: AUTH_TEST_BASE_URL wskazuje chroniony URL. Access: istniejące dedykowane poświadczenie w zaufanym środowisku albo AUTH_TEST_MANUAL_ACCESS=1 i --headed z normalnym zalogowaniem właściciela. Drugi kontekst otrzymuje wyłącznie zgodę Access, nigdy sesję aplikacji. Nagłówki Access dodawane tylko do właściwego origin, nie do Supabase.

Do wykonania po blokadzie: prawdziwa rejestracja/potwierdzenie, poprawne/błędne logowanie, dwa konteksty, URL/reload, wylogowanie, reset/nowe hasło/ponowne użycie linku i utrata cookies. Naturalne wygaśnięcie/odświeżenie wymaga rzeczywistego upływu ważności; niewykonane, bez modyfikacji exp lub wyłączania weryfikacji. Nie ma zdalnej weryfikacji SHA za Access ani odbioru właściciela.

## CI i odtworzenie

PR PREVIEW używa fixture bez sekretów/deploya. Nowy workflow Auth UI testuje zbudowaną aplikację Next.js bez kont/połączeń Auth; testy z poświadczeniami osobno. Landing workflow zachowany. verify-preview rozszerzony o Auth, no-store, anonimowe /app, zamknięty callback i Access. Zaufany deploy wymaga zatwierdzonego AUTH_FLOW_SECRET w GitHub Secrets; prepare-preview bez niego przerywa, zamiast publikować niezabezpieczony przepływ.

LOCAL: npm ci, .env.local dedykowanego projektu i losowy serwerowy AUTH_FLOW_SECRET (32+ znaki), npm run dev; osobno npx playwright test tests/auth.spec.ts. Pełny test: npx playwright test -c playwright.auth-live.config.ts, po świadomej konfiguracji konta/odbioru poczty i dostępu do celu.

Rollback przez revert własnych commitów w PR, bez niszczenia kont/bazy i cudzych zmian. Poprzednie Site URL/redirecty podano wyżej. Rotacja AUTH_FLOW_SECRET unieważnia rozpoczęte przepływy, nie hasła; przyszła produkcja wymaga innej wartości i osobnej bazy. Nie ma nowego zdalnego wdrożenia do wycofania.

Źródła: [SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow), [hasła](https://supabase.com/docs/guides/auth/passwords), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Next bezpieczeństwo](https://nextjs.org/docs/app/guides/data-security), [OpenNext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/), [Playwright](https://playwright.dev/docs/auth), [iron-session](https://github.com/vvo/iron-session). Skille: Supabase, Workers best practices, Wrangler; osobnych skilli developerskich Next/Playwright nie było w katalogu, API sprawdzono w dokumentacji i pakietach.
