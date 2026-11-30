# PRD 02 — Deploy inicial

Branch `feat/02-deploy-inicial` · tag `v0.2-deploy` · depende de: PRD 01

**Objetivo:** ter um link público acessível pelo celular, cedo, para descobrir problemas de hospedagem antes das funcionalidades. Depois deste PRD, publique a cada PRD concluído.

## Fazer

- **Um único serviço Node:** em produção o Express serve `/api` e os arquivos de `frontend/dist`, com fallback para `index.html` em qualquer rota que não comece com `/api` nem `/uploads` (por causa do React Router).
- `npm run build` (raiz) gera back e front. `npm start` roda `prisma migrate deploy` e inicia o servidor.
- Variáveis configuradas no painel do provedor (`JWT_SECRET` com 32+ caracteres aleatórios, `NODE_ENV=production`). Health check em `/api/health`.
- Provedor: serviço gratuito para Node (Render, Railway ou Fly.io). **Confirme o plano gratuito atual no site dele.**
- README: seção "Publicação" com a URL e o passo a passo.

**Fora:** domínio próprio, CI/CD, banco hospedado.

## Risco que deve constar no README

Em plano gratuito o disco costuma ser **efêmero**: banco SQLite e fotos podem sumir quando o serviço reinicia ou é republicado, e o serviço pode "dormir" por inatividade. Portanto: dados online são descartáveis (rode `seed:demo` para recomeçar), resultados de testes ficam em formulário e no relatório (nunca só no banco) e a URL deve ser aberta alguns minutos antes de qualquer demonstração.

## Aceitação

- A URL abre no celular sem erro. `<URL>/api/health` responde `ok`.
- Recarregar `<URL>/animals` carrega o front (não dá 404). `<URL>/api/inexistente` dá 404 em JSON.

## Testes

`T-DEP-01` em modo produção, rota desconhecida fora de `/api` devolve o `index.html`; `/api/inexistente` devolve 404 JSON.

## Commits sugeridos

`chore(build): scripts de build e start` · `feat(backend): serve o front estático com fallback` · `docs: publicação e risco do disco efêmero`

## Entender

Por que o Express pode servir o front em produção? O que é "disco efêmero" e como afeta o projeto?

**Evidência:** print do site no celular com a URL, do `/api/health`; anotar quanto demorou a primeira visita; commit e tag.
