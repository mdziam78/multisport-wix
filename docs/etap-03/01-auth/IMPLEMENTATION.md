# MS-03-01 — realizacja Auth

Data: 21.12.2026. Wykonawca: Codex. Gałąź: ms-03-01-auth.
Karta: https://trello.com/c/j4PvuZWR. Roboczy PR: https://github.com/mdziam78/multisport-wix/pull/26.
Aktualny wariant bez dodatkowego sekretu: 15b32098004ada0ef712bfdd5584b7630a47d178.
PR #26 scalono wyłącznie do PREVIEW jako 8ae31c8501ad42302b97b2f81b7e702625902a09.
[Wdrożenie i weryfikacja SUCCESS](https://github.com/mdziam78/multisport-wix/actions/runs/50873699831):
realne trasy Auth, Access, no-store/noindex, anonimowe /app, zamknięty callback,
Data API i dokładnie powyższy SHA. Działające /logowanie, /rejestracja,
/odzyskaj-haslo, /ustaw-haslo pod https://multisport-wix-preview.mdziam.workers.dev.
CI wariantu bez sekretu: [PREVIEW](https://github.com/mdziam78/multisport-wix/actions/runs/50873096730),
[Auth UI](https://github.com/mdziam78/multisport-wix/actions/runs/50873096807),
[Landing UI](https://github.com/mdziam78/multisport-wix/actions/runs/50873096710) — wszystkie SUCCESS.
Historyczny kod wariantu z dodatkowym sekretem: 4139d92da45c8c177a184c08c884af5f19004701.
CI tego kodu: [PREVIEW](https://github.com/mdziam78/multisport-wix/actions/runs/50867831735),
[Auth UI](https://github.com/mdziam78/multisport-wix/actions/runs/50867831860),
[Landing UI](https://github.com/mdziam78/multisport-wix/actions/runs/50867831816).
Są to kontrole PR, nie wdrożenie. Zapis tych odnośników jest osobnym commitem dokumentacji.
Wszystkie trzy kontrole powyższego SHA zakończyły się SUCCESS. Finalny npm ci,
typecheck, lint, Next/OpenNext build i dry-run przeszły w CI; Auth UI wykonało
21 testów bez kont i poczty, a istniejąca regresja landing również przeszła.

**PREVIEW wdrożone i sprawdzone technicznie. Automatyczny test LIVE zatrzymany na bramce Access; logowanie w Chromium odrzucone przez dostawcę jako niebezpieczne. W Chrome właściciela odczytano rzeczywiste /app z potwierdzonym adresem. Pełny test i odbiór niewykonane.**
Kontrakt v1.0 zatwierdzony przez właściciela. Brak ACCEPTANCE.md i kolejnego kontraktu.

## Kod i bezpieczeństwo

- /rejestracja: rzeczywiste signUp, walidacja klienta/serwera, potwierdzenie hasła, neutralna odpowiedź dla istniejącego konta. Sesja zwrócona bez wymaganego potwierdzenia jest wylogowywana.
- /logowanie: signInWithPassword, polskie błędy, zweryfikowane getClaims i aktualny getUser. Potwierdzony użytkownik trafia do /app; aktywny reset do /ustaw-haslo.
- /odzyskaj-haslo: resetPasswordForEmail i jednakowa odpowiedź niezależna od istnienia konta/dostępności wysyłki. Bez deklarowania dostarczenia przy błędzie.
- /auth/confirm: oficjalny PKCE exchangeCodeForSession, wyłącznie parametr code. Bez next/returnTo/type/token_hash. Rodzaj operacji wyznacza podpisane AMR uzyskane przez getClaims po rzeczywistej wymianie kodu i aktualnym getUser. Akceptowane wyłącznie świeże recovery albo email/signup, pozostałe metody są odrzucane.
- /ustaw-haslo: formularz wyłącznie dla aktualnego, potwierdzonego użytkownika ze zweryfikowanym AMR recovery i znacznikiem czasu nie starszym niż 10 minut. updateUser i globalne signOut, powrót do logowania. Odświeżanie tokenu nie przedłuża świeżości wpisu AMR. Brak lub nieobsługiwany format AMR oznacza odmowę, bez fallbacku do query, cookie, OTP lub zwykłego logowania.
- /app: minimalne Moje konto, aktualna autoryzacja serwerowa, bez kreatora/dashboardu; wylogowanie przez Server Action, scope local.
- ENERGY: istniejący znak i komponenty, polskie etykiety, autocomplete, focus, pokaż/ukryj hasło, loading i mobile. Hasło 12–128 znaków, wklejanie dozwolone; dodatkowo obowiązują walidacja i rate limits Auth.
- Request-scoped @supabase/ssr, cookies HttpOnly/SameSite=Lax/Secure na PREVIEW. Proxy tylko Auth i /app, odświeżanie i propagacja cookies, no-store/Pragma/Expires. Autoryzacja w stronach i akcjach niezależna od proxy. Publiczne sondy nie czytają cookies użytkownika.
- Jedynym źródłem tożsamości i dowodem rodzaju uwierzytelnienia jest Supabase. Nie ma dodatkowego cookie stanu, klucza aplikacji, własnych tabel sesji ani localStorage. Uproszczenie opiera się na oficjalnej dokumentacji JWT Claims Reference: amr.method recovery i email/signup oraz timestamp. Nie korzysta z user_metadata ani niezaufanego SDK redirectType.
- Stały Origin i cele redirectów. Referrer-Policy strict-origin zachowuje Origin do CSRF bez ujawniania ścieżki/query. Callback wyłączony z development request logging; automatyczne logowanie funkcji serwerowych wyłączone.
- Dane kontrolowanego konta pozostają w ignorowanym .env.local. Nie są przekazywane do GitHub ani zapisywane w raportach. Niepotrzebny wygenerowany klucz usunięto z lokalnej konfiguracji i artefaktu transportu; nie został zapisany zdalnie.
- Usunięto iron-session i jego 3 zależności; package.json, lockfile, .env.example, prepare-preview i konfiguracja sekretów workflow są ponownie zgodne z main. Brak nowych zależności, podniesienia wersji Node i dodatkowego sekretu do wdrożenia. npm zgłosił 0 podatności.
- Synchronizacja z origin/main b929f36 przez merge 754f212. Diff względem tego main dla src/features/landing, src/app/page.tsx i src/app/globals.css pusty. Wspólne zmiany wyłącznie dla konfiguracji Auth/testów/logów/transportu sekretu.
- Brak migracji, profili, tabel biznesowych, uprawnień PRO, Access/DNS/SMTP/planów i produkcji. Nie pobierano kluczy service_role/secret Supabase.

## Zgody i blokada

Właściciel przekazał kontrolowany adres i zgodę na testy. Sprawdzono tylko agregat liczby kont dla tego adresu: 0. Nie odczytywano danych innych użytkowników. Adres i hasła nie trafiają do repozytorium lub raportu.

Historycznie automatyczny przegląd uprawnień odrzucił trwały zapis AUTH_FLOW_SECRET w GitHub Secrets. Właściciel następnie zabronił przekazywania sekretów i polecił kontynuować. Operacja nie została wykonana ani ponowiona inną drogą. Wymaganie dodatkowego klucza całkowicie usunięto, zamiast uzyskiwać lub przekazywać go innym kanałem. Zwykła sesja bez podpisanego, świeżego recovery nadal nie uprawnia do resetu. Zakaz właściciela pozostaje w mocy; nie jest to prośba o jego zmianę.

Dedykowany Supabase multisport-wix, wspólny LOCAL/PREVIEW zgodnie z MS-01-03. Zastany brak własnego SMTP i edycji domyślnych szablonów. Domyślna poczta dopuszcza członków organizacji i ma limit 2 wiadomości/h; dostępność dla wskazanego adresu pozostaje do sprawdzenia. Automatyczny test uruchomiono na PREVIEW, ale zatrzymano przed wysyłką wiadomości na etapie bramki Access. Wysyłka nie jest powtarzana lokalnie.

Wcześniej zapisano i odczytano wyłącznie w tym projekcie:
- Site URL https://multisport-wix-preview.mdziam.workers.dev (wcześniej http://localhost:3000).
- Dokładnie dwa Redirect URLs: http://localhost:3000/auth/confirm oraz https://multisport-wix-preview.mdziam.workers.dev/auth/confirm (wcześniej lista pusta).
- Bez wildcardów i zmian szablonów, SMTP, potwierdzania lub członkostwa organizacji.

Panel wcześniej zgłaszał przekroczenie limitu organizacji z możliwymi ograniczeniami od 01.01.2027. Nie zmieniano planu/innych projektów. PKCE wymaga linku w tym samym profilu i środowisku. Nie stosować administracyjnego generateLink ani zmiany email_confirmed_at zamiast poczty.

## Faktycznie wykonane kontrole

| Kontrola | Wynik |
| --- | --- |
| npm uninstall iron-session | exit 0, usunięto 4 pakiety, 0 podatności |
| npm run typecheck | exit 0 |
| npm run lint | exit 0 |
| npm run build:preview, w tym npm run build | exit 0, wszystkie trasy Auth dynamiczne |
| npx wrangler deploy --dry-run | exit 0, bez wdrożenia |
| npx playwright test tests/auth.spec.ts | exit 0, 21 PASS, Chromium LOCAL |
| Świeży lokalny workerd | pięć ekranów Auth 200, /app 307, błędny callback 303 do /auth/blad, no-store/noindex; brak formularza resetu bez grantu |
| Publiczne assets | 0 wystąpień wartości AUTH_FLOW_SECRET |

Testy UI: 360/768/1440, axe WCAG A/AA i 2.1 AA, brak overflow, klawiatura, show/hide password, walidacja serwera bez JS, odrzucenie błędnego cookie/query jako dowodu resetu, zamknięty callback i obcy Origin. Bez pozytywnych sesji lub dostawy e-mail. Wcześniejszy hostowany test potwierdził 400 invalid_credentials (kod c4294be, CI https://github.com/mdziam78/multisport-wix/actions/runs/50860628051); nie zastępuje pełnego Auth.

Pierwszy rozszerzony przebieg: 19 PASS/1 FAIL (ERR_CONNECTION_RESET podczas restartu po edycji configu). Po ustabilizowaniu 21/21 PASS, bez osłabiania zabezpieczeń. Offline aktualizacja lockfile: ENOTCACHED dla opcjonalnego pakietu platformowego; nie uznano jej za npm ci. Zgodność finalnego lockfile sprawdza istniejące CI przez rzeczywiste npm ci. OpenNext ostrzega o Windows i eksperymentalnym Node Proxy; lokalny workerd działa w opisanym zakresie. Nie uruchamiać watchera podczas przebudowy .open-next.

## Testy realnego konta — częściowa obserwacja, brak pełnego wyniku

Osobne tests/auth-live.spec.ts i playwright.auth-live.config.ts, wyłączone z domyślnych testów PR. Kontrolowane konto, rzeczywiste UI i wiadomości Supabase, bez mocków. Trace/screenshot/video wyłączone, hasła nie są używane w logowanych locator.fill. Właściciel otwiera rzeczywistą wiadomość w tym samym oknie testowym. Agent nie kopiuje linków do czatu/plików ani nie zapisuje tokenów. Test czeka na wynik rzeczywistego callbacku, nie zastępuje linku tokenem administracyjnym.

PREVIEW: AUTH_TEST_BASE_URL wskazuje chroniony URL, AUTH_TEST_MANUAL_ACCESS=1 i --headed wymagają normalnego zalogowania właściciela do Access osobno w obu kontekstach. Test nie kopiuje cookies między kontekstami ani nie pobiera/przekazuje tokenów Access.

Przebieg LIVE zatrzymano przed rejestracją: właściciel zgłosił odrzucenie logowania w Chromium jako niebezpiecznego i zalogował się we własnym Chrome. Nie obchodzono odmowy i nie kopiowano cookies/profilu. Narzędzie browser access host jest niedostępne; odczyt natywnego okna Chrome potwierdził rzeczywisty URL PREVIEW /app i ekran „Moje konto” z potwierdzonym adresem. Właściciel otrzymał pytanie o przebieg rejestracji/potwierdzenia; sam odczyt nie stanowi dowodu pozostałych scenariuszy.

Właściciel następnie potwierdził w rozmowie: „Tak, rejestracja i link potwierdzający zadziałały”. Rejestracja i rzeczywiste potwierdzenie e-maila na PREVIEW mają wynik pozytywny ręcznego testu właściciela. Nie jest to wynik automatycznego Playwright. Przekazano kolejny zestaw: odświeżenie sesji, wylogowanie/odmowa /app i ponowne logowanie; odpowiedź oczekiwana. W poniższej liście rejestracja/potwierdzenie nadal pozostają niewykonane automatycznie.

Właściciel odpowiedział „wszystko działa” na powyższy trzyczęściowy zestaw: zachowanie sesji po odświeżeniu, wylogowanie wraz z odmową dostępu do /app oraz ponowne logowanie. Wszystkie trzy scenariusze mają wynik pozytywny ręcznego testu na PREVIEW. Następnie przekazano test resetu przez rzeczywistą wiadomość: nowe hasło, odrzucenie starego hasła i ponownego użycia linku; wynik oczekiwany. Nie uznano tego potwierdzenia za odbiór całego kontraktu ani za dowód naturalnego wygaśnięcia lub izolacji niezależnych kontekstów.

Na zestaw resetu właściciel odpowiedział „działa”: rzeczywista wiadomość resetu, zmiana hasła, logowanie nowym hasłem, odrzucenie starego hasła i ponownie użytego linku mają wynik pozytywny ręcznego testu PREVIEW. Automatyczny LIVE pozostaje niewykonany. Przekazano sprawdzenie dwóch niezależnych kontekstów Chrome zwykły/incognito: brak przejęcia sesji i lokalne wylogowanie bez zakończenia drugiej sesji; wynik oczekiwany. Naturalnego wygaśnięcia nadal nie sprawdzono.

Właściciel potwierdził „działa” również dla dwóch kontekstów: zwykły Chrome/incognito, wymagane osobne logowanie aplikacyjne oraz zachowanie sesji incognito po wylogowaniu w zwykłym Chrome. To pozytywny ręczny test niezależności sesji tego samego konta, nie izolacji przyszłych danych biznesowych. Około 20:55 CET przekazano test ciągłości: pozostawienie okna incognito i reload po co najmniej 65 minutach od ostatniego logowania. Wynik oczekiwany. Bez odczytu faktycznego exp tokenu taki test nie stanowi samodzielnego dowodu odnowienia po wygaśnięciu. Automatyczny test oparty o zweryfikowany exp nadal jest zablokowany przed logowaniem.

Do wykonania: prawdziwa rejestracja/potwierdzenie, poprawne/błędne logowanie, dwa konteksty, URL/reload, wylogowanie, reset/nowe hasło/ponowne użycie linku i utrata cookies. Rozszerzony test naturalnego wygaśnięcia odczytuje czas z faktycznego getClaims, czeka do exp+2 s i sprawdza odnowienie cookies przez aplikację oraz ponowny reload. Nie zmienia tokenu, expires_at, polityki projektu ani weryfikacji. Usunięcie sesji w teście dotyczy tylko cookies Supabase; niezależna bramka Access pozostaje aktywna. Zapisany test ma maksymalnie 2 h z czasem ręcznych kroków; TTL powyżej 70 min jest raportowany jako wymagający dłuższego rzeczywistego oczekiwania. Żaden wynik tego testu nie został jeszcze uznany za PASS. Odbiór właściciela niewykonany.

## CI i odtworzenie

PR PREVIEW używa fixture bez sekretów/deploya. Nowy workflow Auth UI testuje zbudowaną aplikację Next.js bez kont/połączeń Auth; testy z poświadczeniami osobno. Landing workflow zachowany. verify-preview rozszerzony o Auth, no-store, anonimowe /app, zamknięty callback i Access. Wdrożenie używa istniejącej ścieżki infrastrukturalnej; nie dodaje sekretów ani uprawnień.

LOCAL: npm ci, istniejące .env.local dedykowanego projektu, npm run dev; osobno npx playwright test tests/auth.spec.ts. Pełny test: npx playwright test -c playwright.auth-live.config.ts --headed, po świadomej konfiguracji kontrolowanego konta, ręcznego odbioru poczty i normalnego dostępu Access.

Rollback przez revert własnych commitów w PR lub poprzednią zweryfikowaną wersję istniejącego Workera, bez niszczenia kont/bazy i cudzych zmian. Poprzednie Site URL/redirecty podano wyżej. Przyszła produkcja wymaga osobnej bazy i konfiguracji. Wdrożenie bieżące wyłącznie PREVIEW.

Źródła: [SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [PKCE](https://supabase.com/docs/guides/auth/sessions/pkce-flow), [hasła](https://supabase.com/docs/guides/auth/passwords), [SMTP](https://supabase.com/docs/guides/auth/auth-smtp), [Next bezpieczeństwo](https://nextjs.org/docs/app/guides/data-security), [OpenNext](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/), [Playwright](https://playwright.dev/docs/auth), [iron-session](https://github.com/vvo/iron-session). Skille: Supabase, Workers best practices, Wrangler; osobnych skilli developerskich Next/Playwright nie było w katalogu, API sprawdzono w dokumentacji i pakietach.
