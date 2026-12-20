# Supabase — MS-01-02

Dedykowany projekt `multisport-wix` służy obecnie wyłącznie LOCAL. Konfiguracja
aplikacji: `.env.local` (ignorowany przez Git), wzór: `.env.example`.
Instrukcja i dowody: [ACCEPTANCE.md](../docs/etap-01/02-supabase/ACCEPTANCE.md).

Brak tabel produktu, migracji i logowania w tym podetapie. Gdy zatwierdzony
podetap będzie wymagał schematu, migracje SQL trafią do `supabase/migrations`
(nazwy generowane przez CLI). Nie tworzymy pustych katalogów ani migracji.
Każda przyszła tabela w schemacie udostępnionym przez API musi mieć RLS oraz
uprawnienia i polityki wynikające z zatwierdzonego modelu dostępu.

Decyzja właściciela w MS-01-03 (2026-12-20, „tak-wspólny”): LOCAL i PREVIEW
korzystają ze wspólnego projektu deweloperskiego `multisport-wix`, z osobnymi
konfiguracjami aplikacji. Przyszłe PRODUCTION wymaga oddzielnego projektu/bazy.
Nie używać rzeczywistych danych klientów w LOCAL/PREVIEW.
Zmienne `NEXT_PUBLIC_*` są utrwalane
podczas builda — każdy przyszły deployment wymaga osobnego builda z właściwą
konfiguracją. Nie promować artefaktu LOCAL/PREVIEW do produkcji.

Projekt hostowany już istnieje; nie inicjalizowano lokalnego stosu Docker/CLI
ani nie zapisano identyfikatorów połączenia w repozytorium. Przyszłe polecenia
link/migrate wymagają sprawdzenia docelowego projektu i zakresu podetapu.
