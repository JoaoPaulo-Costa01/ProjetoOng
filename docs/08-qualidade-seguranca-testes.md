# PRD 08 — Qualidade, segurança e preparo dos testes

Branch `feat/08-qualidade` · tag `v1.0-mvp` · depende de: PRDs 03 a 07 · **RNF01, RNF02, RNF03**

**Objetivo:** fechar o MVP com o mínimo de segurança e usabilidade e deixar os testes documentados. **Sem funcionalidades novas.**

## Fazer

**Segurança**
- `helmet` ativo; `CORS` só para a origem de `CORS_ORIGIN`; tratador de erros central (erro inesperado → `500 INTERNAL_ERROR` genérico, detalhe só no log).
- Log com método, rota, status e duração. **Nunca** senha, token, corpo da requisição nem e-mail.
- `npm audit --omit=dev` sem vulnerabilidade alta ou crítica não justificada.

**Conexão ruim (RNF03)** — o sistema **não funciona offline**; ele tolera conexão ruim. Toda chamada à API tem tempo limite de 15 s com a mensagem "A conexão está lenta. Tente de novo." e botão de tentar de novo. Confirmar que cadastro, edição e janelas de adoção **não perdem o que foi digitado** quando o envio falha. Na primeira visita após inatividade, mostrar "Acordando o sistema, pode levar alguns segundos".

**Celular e acessibilidade (RNF01)**
- Todas as telas de 360 px a 1280 px sem rolagem horizontal; `lang="pt-BR"`; um `h1` por tela.
- Contraste de 4,5:1 no texto, foco visível, uso completo só com teclado, campos com `<label>`.
- Rodar o Lighthouse (Acessibilidade) em `/login` e `/animals` e guardar o print. Meta: 90 ou mais.

**Testes e documentação**
- `npm run check` roda lint, build e testes. `npm test` passa do zero em um clone novo, com banco de teste próprio.
- README com: como criar contas de testador (`user:create`, uma senha por pessoa), como zerar o ambiente (`seed:demo`, que é só demonstração e **não** é evidência), seção **"Limitações conhecidas"** (disco efêmero, sem offline, sem histórico de saúde, sem recuperar senha) e seção **"Uso de IA"** descrevendo com franqueza como a IA foi usada.
- `docs/execucao-casos-de-teste.md` com a tabela abaixo, preenchida **só com execuções reais** (falhas também):

| Caso | Descrição | Data | Resultado | Evidência | Problema e correção |
|---|---|---|---|---|---|
| CT01 | Login válido | | | | |
| CT02 | Cadastro de animal | | | | |
| CT03 | Consulta com filtro por status | | | | |
| CT04 | Marcar adoção (sai de Disponíveis, histórico mantido) | | | | |
| CT05 | Edição de dados | | | | |

- `docs/registro-teste-usabilidade.md` para o teste com pelo menos **5 pessoas** (colegas ou familiares servem; declare no relatório quem foram os participantes, sem usar nomes: "P1", "P2"…). Para cada pessoa: tarefa, concluiu sem ajuda (sim/não), tempo, erros, pedidos de ajuda, satisfação de 1 a 5, comentário. Tarefas: entrar, cadastrar um animal, filtrar disponíveis, marcar como adotado.

## Aceitação

- `npm run check` passa em um clone novo.
- Erro inesperado mostra mensagem genérica ao usuário e o log não traz dado pessoal.
- Sem internet no celular, o envio falha com mensagem clara e o formulário mantém o que foi digitado.
- Lighthouse de Acessibilidade ≥ 90 em `/login` e `/animals`. Todas as telas em 360 px sem rolagem horizontal.
- Regressão manual **na URL publicada**: CT01 a CT05 e o fluxo ponta a ponta do PRD 07.

## Testes

`T-QUA-01` erro inesperado → 500 sem stack trace · `T-QUA-02` log do login não contém a senha enviada · `T-QUA-03` `CORS` rejeita origem não permitida.

## Commits sugeridos

`chore(security): helmet, CORS e tratador central de erros` · `chore(logs): log sem dados sensíveis` · `feat(frontend): tempo limite e mensagens de conexão` · `style(frontend): contraste, foco e toque` · `docs: README final e modelos de teste`

## Entender

Por que o log não pode guardar senha nem corpo da requisição? O que significa "tolerar" conexão ruim sem funcionar offline?

**Evidência:** print do `npm run check`, do Lighthouse e das telas em 360 px; `docs/execucao-casos-de-teste.md` e `docs/registro-teste-usabilidade.md` preenchidos de verdade; commit e tag.
