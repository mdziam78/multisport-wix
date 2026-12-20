# multisport-wix
Prosty generator stron one-page dla mikroprzedsiębiorców. Next.js + TypeScript + Supabase, bez Lovable.
- [Master Contract](docs/MASTER-CONTRACT.md)
- [Zasady agentów](AGENTS.md)
- [Tablica Trello](https://trello.com/b/4tj0BMKZ/multisport-page-builder)

Stan: MS-01-01 i MS-01-02 odebrane — Next.js i dedykowany Supabase działają lokalnie.
MS-01-03 odebrany: [chronione PREVIEW](https://multisport-wix-preview.mdziam.workers.dev)
oraz [konfiguracja i dowody](docs/etap-01/03-preview/ACCEPTANCE.md).

MS-01-04 / ENERGY: [katalog komponentów](https://multisport-wix-preview.mdziam.workers.dev/design-system)
w chronionym PREVIEW, [wyniki weryfikacji](docs/etap-01/04-design-system/ACCEPTANCE.md).
Odbiór wizualny zatwierdzony przez właściciela 20.12.2026 — podetap odebrany.
Lokalnie katalog: http://localhost:3000/design-system.

Uruchomienie lokalne (Node.js >= 20.9): `npm ci`, skopiuj `.env.example` do `.env.local` i uzupełnij konfigurację dedykowanego projektu, `npm run dev`, następnie http://localhost:3000. Instrukcja i dowody: [MS-01-02](docs/etap-01/02-supabase/ACCEPTANCE.md).
