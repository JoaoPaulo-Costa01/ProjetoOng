# PRD 01 — Setup e banco de dados

Branch `feat/01-setup-e-banco` · tag `v0.1-setup` · depende de: nada

**Objetivo:** projeto rodando do zero (back, front, banco, testes), sem nenhuma funcionalidade de negócio.

## Fazer

- Repositório com npm workspaces (`backend`, `frontend`), `.gitignore` (`.env`, `*.db`, `node_modules`, `dist`, `uploads/`) e README curto (como instalar, rodar e testar).
- Back-end Express com `GET /api/health`. `app.ts` (exporta o app) separado de `server.ts` (abre a porta).
- Variáveis em `.env.example`, validadas com Zod ao subir; o app **não inicia** se faltar uma:
  `NODE_ENV`, `PORT=3000`, `DATABASE_URL="file:./dev.db"`, `JWT_SECRET` (mín. 16 caracteres), `CORS_ORIGIN=http://localhost:5173`.
- Prisma + SQLite com as três tabelas do PRD 00 e a primeira migration.
- `npm run seed:demo` (backend): cerca de 12 animais **fictícios** (6 disponíveis, 3 em tratamento, 3 adotados, cada um com `ENTRY`; os adotados também com `ADOPTION`). Roda duas vezes sem duplicar. README avisa que são dados de demonstração.
- Front Vite + React + TS com tela inicial provisória e proxy `/api` → `http://localhost:3000`.
- `npm run dev` sobe os dois; `npm test`, `npm run lint`, `npm run build` funcionam.

**Fora:** login, telas de animais, deploy.

## Aceitação

- Clone novo + `npm install` + `.env` + `npx prisma migrate dev` + `npm run dev`: a tela abre e `/api/health` responde `{"status":"ok"}`.
- Sem `JWT_SECRET`, o back-end falha dizendo qual variável falta.
- `seed:demo` duas vezes mantém a mesma contagem de animais.

## Testes

`T-SET-01` health retorna 200 e `{status:"ok"}` · `T-SET-02` validação rejeita `JWT_SECRET` ausente ou curto. Testes usam banco próprio (`file:./test.db`).

## Commits sugeridos

`chore: estrutura inicial com workspaces` · `feat(backend): servidor Express, health e validação de ambiente` · `feat(db): schema Prisma, migration e seed de demonstração` · `feat(frontend): esqueleto React com Vite` · `docs: README`

## Entender (responder no diário)

O que é uma *migration*? Por que separar `app.ts` de `server.ts`?

**Evidência:** print do `npm run dev`, do `/api/health` e dos testes passando; commit e tag.
