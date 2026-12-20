# Supabase — MS-01-02

Dedykowany projekt `multisport-wix` służy obecnie wyłącznie LOCAL. Konfiguracja
aplikacji: `.env.local` (ignorowany przez Git), wzór: `.env.example`.
Instrukcja i dowody: [ACCEPTANCE.md](../docs/etap-01/02-supabase/ACCEPTANCE.md).

Brak tabel produktu, migracji i logowania w tym podetapie. Gdy zatwierdzony
podetap będzie wymagał schematu, migracje SQL trafią do `supabase/migrations`
(nazwy generowane przez CLI). Nie tworzymy pustych katalogów ani migracji.
Każda przyszła tabela w schemacie udostępnionym przez API musi mieć RLS oraz
uprawnienia i polityki wynikające z zatwierdzonego modelu dostępu.

LOCAL, PREVIEW i PRODUCTION muszą mieć oddzielne projekty/bazy i konfiguracje.
PREVIEW i PRODUCTION nie zostały utworzone ani połączone. Nie kopiować do nich
danych klientów ani konfiguracji LOCAL. Zmienne `NEXT_PUBLIC_*` są utrwalane
podczas builda — każdy przyszły deployment wymaga osobnego builda z właściwą
konfiguracją. Nie promować artefaktu LOCAL do innego środowiska.

Projekt hostowany już istnieje; nie inicjalizowano lokalnego stosu Docker/CLI
ani nie zapisano identyfikatorów połączenia w repozytorium. Przyszłe polecenia
link/migrate wymagają sprawdzenia docelowego projektu i zakresu podetapu.
