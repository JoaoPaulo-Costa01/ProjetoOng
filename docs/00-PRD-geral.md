# PRD 00 — Geral (a IA lê este antes de qualquer PRD)

Projeto: cadastro e acompanhamento de animais de ONG para adoção. MVP do D4. Autor: João Paulo Oliveira da Costa.

**Fluxo principal:** voluntário faz login → cadastra animal → ele aparece em Disponíveis e no painel → marca como adotado → sai de Disponíveis, o painel atualiza e o histórico fica.

## Regras para a IA

1. Faça **só** o escopo do PRD pedido. Sem funcionalidades, telas ou dependências extras.
2. Siga o contrato abaixo. Se precisar mudar algo, avise antes.
3. Escreva os testes citados no PRD. Commits pequenos, ex.: `feat(animals): cadastra animal (US01)`.
4. Ao final, resuma em 5 linhas: o que fez, como rodar e o que o aluno deve revisar.
5. Dúvida: no máximo 3 perguntas curtas antes de codar.

## Stack

Node 22+, TypeScript (`strict`), Express, Prisma + SQLite, Zod, JWT em cookie `httpOnly`, `bcryptjs`, `multer`, `helmet`.
Front: React + Vite + TypeScript + React Router, CSS simples, mobile-first (360 px).
Testes: Vitest + Supertest. npm workspaces: `backend` e `frontend`.
Código em inglês; textos da tela e mensagens em português do Brasil.

## Modelo de dados (Prisma)

```
User     id, name, email (único, minúsculo), passwordHash, role ("VOLUNTEER"), createdAt
Animal   id, name, species DOG|CAT|OTHER, breed?, approxAgeMonths, size SMALL|MEDIUM|LARGE,
         sex MALE|FEMALE, photoPath?, entryDate, status AVAILABLE|IN_TREATMENT|ADOPTED (padrão AVAILABLE),
         adoptionDate?, notes?, createdAt, updatedAt, createdById
Movement id, animalId, type ENTRY|STATUS_CHANGE|ADOPTION|RETURN, fromStatus?, toStatus?,
         date, notes?, userId, createdAt
```

- Datas "só de dia" (`entryDate`, `adoptionDate`, `Movement.date`) são texto `YYYY-MM-DD`.
- Não há exclusão de animal. Não se guardam dados pessoais de adotantes.
- Rótulos: Cão/Gato/Outro · Pequeno/Médio/Grande · Macho/Fêmea · Disponível/Em tratamento/Adotado.

## Contrato da API (prefixo `/api`, JSON, exige login exceto health e login)

| Rota | Faz | PRD |
|---|---|---|
| `GET /health` | `200 {"status":"ok"}` (pública) | 01 |
| `POST /auth/login` · `POST /auth/logout` · `GET /auth/me` | sessão | 03 |
| `POST /animals` | cadastra (`multipart/form-data`, foto opcional `photo`) | 04 |
| `GET /animals` | lista: `status`, `species`, `q`, `page`, `pageSize` | 05 |
| `GET /animals/summary` | contagens do painel (**declarar antes de `/:id`**) | 05 |
| `GET /animals/:id` | detalhe com `movements` | 05 |
| `PATCH /animals/:id` | edição parcial (`multipart/form-data`) | 06 |
| `POST /animals/:id/adopt` · `POST /animals/:id/reactivate` | adoção e devolução | 07 |

Erro: `{"error":{"code","message","details?"}}`. Códigos: `VALIDATION_ERROR` 400, `UNAUTHENTICATED` 401, `INVALID_CREDENTIALS` 401, `NOT_FOUND` 404, `INVALID_STATE` 409, `PAYLOAD_TOO_LARGE` 413, `UNSUPPORTED_MEDIA_TYPE` 415, `RATE_LIMITED` 429, `INTERNAL_ERROR` 500 (sem stack trace).

Telas: `/login`, `/animals` (painel + lista), `/animals/new`, `/animals/:id`, `/animals/:id/edit`. Sem sessão → `/login`.

## Convenções

- Git: um branch por PRD (`feat/03-autenticacao`), Pull Request para `main`, tag no fim (`v0.3-autenticacao`). Nunca commitar `.env`, `*.db` ou `uploads/`.
- Segurança: senha só em hash; `JWT_SECRET` obrigatório (o app não sobe sem ele); cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção; toda entrada validada com Zod; nunca logar senha ou token.
- Tela: cada campo com `<label>`, erros junto do campo, alvos de toque de 44 px, estados de carregando, vazio e erro.

## Pronto = 

critérios do PRD passam · `npm test` e `npm run build` sem erro · testado em 360 px · commit, PR e tag feitos · linha do diário preenchida.

## Rastreabilidade

| PRD | História / requisito | Caso de teste (D3) |
|---|---|---|
| 03 | US06, RNF02 | CT01 |
| 04 | US01, RF01 | CT02 |
| 05 | US02, US05, RF02 | CT03 |
| 06 | US04, RF03 | CT05 |
| 07 | US03, RF04 | CT04 |
| 01, 02, 08 | RNF01, RNF03 | checklist manual |

RF05 (histórico de saúde) está **fora** do MVP. Registrar como mudança de escopo no D5.
