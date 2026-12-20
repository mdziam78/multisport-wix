# MS-01-04 – Design System / ENERGY
Status: kierunek zatwierdzony do próbnej implementacji przez właściciela 20.12.2026 („wydaje się grać, próbujmy”). Nie jest to odbiór wizualny.
Karta: https://trello.com/c/1WvvQREi
Zależności: odebrane MS-01-01 i MS-01-03. Wykonawca: Claude Code (proponowany).
## Cel
Wspólny, lekki, premium interfejs SaaS dla mikroprzedsiębiorcy: jasny, sportowy, czytelny, bez nadmiaru dekoracji. Mobile first. MULTISPORT UI oddzielone od przyszłych motywów PAGE ENGINE UI (POWER, BALANCE, ELITE); nie implementować tych szablonów teraz.
## Paleta ENERGY
Tokeny semantyczne CSS, nie powielane wartości w komponentach:
- primary #C5F82A, hover #B2E51D; tekst na primary #171717
- foreground #171717, muted #737373, background #F8F9F5, surface #FFFFFF, border #E5E7EB
- success #16A34A, warning #D97706, error #DC2626; dostosować odcienie tekstu i obramowania w stanach do kontrastu WCAG AA, nie używać koloru jako jedynego nośnika informacji.
## Typografia i layout
Nowoczesna, wyrazista bezszeryfowa typografia z pełnym zestawem polskich znaków; proponowana Manrope lub istniejący zgodny font, wybór i uzasadnienie pokazać w preview. Nie wprowadzać zewnętrznych żądań fontów w runtime. Hierarchia nagłówków, czytelny tekst, skala odstępów oparta o 4/8 px, lekkie karty z subtelnymi zaokrągleniami. Ikony Lucide. Bez dark mode. Tailwind/shadcn zgodnie z Master Contract, sprawdzić istniejące zależności przed instalacją; tylko potrzebne komponenty.
## Zakres jednego podetapu
W docelowym Next.js zbudować wielokrotnie używalne tokeny i komponenty oraz chroniony widok /design-system na LOCAL i PREVIEW:
DS-01 paleta; DS-02 typografia; DS-03 przyciski (primary, secondary, ghost, destructive, disabled, loading); DS-04 pola formularza (input, textarea, select, checkbox, etykiety, pomoc, błąd); DS-05 karty; DS-06 statusy i komunikaty; DS-07 minimalna nawigacja demonstracyjna; DS-08 dialog z obsługą klawiatury i focus; DS-09 funkcjonalne animacje/interakcje z prefers-reduced-motion; DS-10 responsywność.
Na ekranie pokaż wszystkie elementy w kontekście krótkiego przykładu (np. karta strony trenera, przykładowe pole nazwy i CTA), bez udawania działającego kreatora lub logowania. Dane demonstracyjne jasno oznaczone. Zachować istniejący ekran startowy, dodać link deweloperski do katalogu komponentów tylko w LOCAL/PREVIEW. Trasa katalogu niedostępna w PRODUCTION (404), nie tylko ukryty link. Nie osłabiać Access ani noindex.
## Poza zakresem
Brak logowania, panelu klienta, strony sprzedażowej, kreatora, szablonów publicznych, migracji Supabase, zmian infrastruktury, produkcji, dark mode. Nie wymyślać nowego logo. Bez osobnej aplikacji lub statycznej makiety.
## Realizacja i odbiór
Przed pracą odczytać AGENTS.md, CLAUDE.md i MASTER-CONTRACT.md, potwierdzić stan main, utworzyć gałąź ms-01-04-design-system i zaktualizować kartę. Kod w src/components/ui i właściwych katalogach Next.js, bez duplikatów. Sprawdzić build, typecheck, lint, interakcje klawiaturą i kontrasty, widoki 360/768/1440 px, brak poziomego przewijania. Udokumentować wynik, PR i commit. Ponieważ PREVIEW aktualizuje się po scaleniu do main, dopuszczalne scalenie po pozytywnych kontrolach wyłącznie w celu udostępnienia do odbioru (bez publikacji produkcyjnej); nie zmieniać workflow ani omijać Access. Potwierdzić wdrożony SHA i działającą trasę. Karta „Do odbioru” dopiero po dostępności rzeczywistego widoku na PREVIEW. Uwagi właściciela realizować w tej samej karcie; ostateczne „Odebrane” tylko po jego akceptacji. Nie rozpoczynać kolejnego podetapu.
