# PRD 03 — Autenticação

Branch `feat/03-autenticacao` · tag `v0.3-autenticacao` · depende de: PRD 01 · **US06, RNF02, CT01**

**Objetivo:** só pessoas autorizadas alteram o cadastro. Sem cadastro público: as contas são criadas por script.

## Fazer

- `POST /api/auth/login {email, password}` → `200 {user:{id,name,email}}` e cookie `token` (`httpOnly`, `SameSite=Lax`, `Secure` em produção, 8 h). E-mail comparado em minúsculas e sem espaços nas pontas.
- E-mail inexistente e senha errada dão **a mesma resposta**: `401 INVALID_CREDENTIALS` "E-mail ou senha incorretos".
- `POST /api/auth/logout` → `204` (apaga o cookie). `GET /api/auth/me` → `200 {user}` ou `401`.
- Middleware `requireAuth` em todo `/api/*`, exceto `GET /api/health` e `POST /api/auth/login`.
- Limite de 10 tentativas de login por IP a cada 15 min → `429 RATE_LIMITED`.
- Script `npm run user:create -w backend -- --name "Maria" --email maria@exemplo.com --password "..."` (senha com 8+ caracteres, e-mail único, grava hash).
- Tela `/login` (e-mail, senha, botão "Entrar", erros junto do formulário). Rotas internas exigem sessão; sem sessão vão para `/login`; depois de entrar vai para `/animals`. Botão "Sair" nas telas internas. Ao abrir o app, consulta `/api/auth/me` mostrando "carregando" (sem piscar o login).
- A API nunca devolve `passwordHash`.

**Fora:** cadastro público, recuperar senha, "lembrar de mim", diferença de permissões.

## Aceitação

- Credenciais corretas → entra e vê `/animals` (CT01). Senha errada e e-mail inexistente mostram a mesma mensagem.
- Sem login, abrir `/animals/new` leva ao `/login` e qualquer rota protegida da API dá `401`.
- "Sair" volta ao login; o botão "voltar" do navegador não mostra dados.
- Na 11ª tentativa errada seguida, a API responde `429`.

## Testes

`T-AUT-01` login ok → 200 e cookie `HttpOnly` (CT01) · `T-AUT-02` senha errada e e-mail inexistente → mesmo status e mensagem · `T-AUT-03` rota protegida sem cookie → 401 · `T-AUT-04` `me` com cookie → 200, após logout → 401 · `T-AUT-05` resposta sem `passwordHash` · `T-AUT-06` limite de tentativas → 429 (limite configurável nos testes).

Manual: login no celular (360 px), só com teclado, e recarregar mantém a sessão.

## Commits sugeridos

`feat(auth): login com hash e JWT (US06)` · `feat(auth): logout, me e requireAuth` · `feat(auth): limite de tentativas e script user:create` · `feat(frontend): tela de login e rotas protegidas` · `test(auth): cobre login e sessão (CT01)`

## Entender

Por que o JWT fica em cookie `httpOnly`? Por que a mensagem de erro é igual para e-mail inexistente e senha errada?

**Evidência:** prints do login, do erro e do acesso à lista; testes `T-AUT-*`; commit e tag; execução do CT01.
