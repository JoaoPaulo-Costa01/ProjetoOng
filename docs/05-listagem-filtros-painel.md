# PRD 05 — Lista com filtros, painel de contagem e detalhe

Branch `feat/05-listagem-filtros-painel` · tag `v0.5-listagem` · depende de: PRD 04 · **US02, US05, RF02, CT03**

**Objetivo:** responder "quem está disponível para adoção?" e "quantos animais temos agora?" na tela `/animals`.

## Fazer

- `GET /api/animals` com `status` (`AVAILABLE|IN_TREATMENT|ADOPTED`, sem ele devolve todos), `species`, `q` (parte do nome **ou** da raça, sem diferenciar maiúsculas, até 60 caracteres), `page` (padrão 1) e `pageSize` (1–50, padrão 20). Valor inválido → `400`.
  Resposta: `{items, page, pageSize, total, totalPages}`. Ordem: `entryDate` mais recente primeiro, empate por `id` decrescente.
- `GET /api/animals/summary` → `{total, available, inTreatment, adopted, inShelter}`, com `inShelter = available + inTreatment`. Declarar **antes** de `/:id`.
- `GET /api/animals/:id` → `{animal, movements}`; movimentações da mais recente para a mais antiga, com `type`, `fromStatus`, `toStatus`, `date`, `notes` e `userName` (**nunca** o e-mail). Inexistente → `404`.
- Tela `/animals`:
  - **Painel** com 4 cartões: "No abrigo agora", "Disponíveis", "Em tratamento", "Adotados". Os três últimos aplicam o filtro ao tocar. Recarregado sempre que a tela abre.
  - **Filtros:** status em botões (**Disponíveis** já selecionado, Em tratamento, Adotados, Todos), espécie e busca (espera 300 ms depois da última tecla).
  - **Lista:** miniatura da foto (ícone se não houver), nome, espécie e raça, idade ("2 anos e 3 meses"), data de entrada e etiqueta de status **com texto**, não só cor. Cartões no celular. Paginação "Anterior / Próxima".
  - Estados: carregando; vazio ("Nenhum animal encontrado" + "Limpar filtros"); erro com "Tentar de novo".
- Tela `/animals/:id`: foto, dados, status e seção "Histórico" (linha do tempo das movimentações), com botão "Voltar para a lista". Somente leitura; os botões de editar e adotar vêm nos PRDs 06 e 07.

**Fora:** ordenação escolhida pelo usuário, exportação, gráficos.

## Aceitação

- Com animais de todos os status, `/animals` mostra só os **Disponíveis** e o painel com as contagens corretas (CT03).
- Cada filtro (status, espécie, busca) funciona sozinho e combinado. A busca "tho" acha "Thor" e "THOR".
- Com 25 disponíveis, a página 1 tem 20 itens e "Página 1 de 2".
- "Disponíveis: N" no painel é igual ao `total` da lista filtrada.
- `/animals/99999` mostra "Animal não encontrado" com link para voltar. Nenhuma resposta traz e-mail de voluntário.

## Testes

`T-LIS-01` `status=AVAILABLE` devolve só os disponíveis (CT03) · `T-LIS-02` demais status, sem `status` e `species` · `T-LIS-03` busca `q` por nome e por raça e filtros combinados · `T-LIS-04` paginação (25 itens → 20 + 5) e ordenação · `T-LIS-05` valores inválidos → 400 · `T-LIS-06` `summary` bate com a contagem real e `/summary` não é lido como `:id` · `T-LIS-07` detalhe com `movements` ordenadas, sem e-mail; id inexistente → 404 · `T-LIS-08` sem login → 401.

Manual: painel e lista em 360 px sem rolagem horizontal; estados vazio, carregando e erro (derrube a API para ver o erro).

## Commits sugeridos

`feat(animals): consulta com filtros e paginação (US02)` · `feat(animals): resumo para o painel (US05)` · `feat(animals): detalhe com histórico` · `feat(frontend): lista, filtros e painel` · `feat(frontend): tela de detalhe` · `test(animals): cobre filtros e resumo (CT03)`

## Entender

Por que a paginação é feita no banco? O que acontece se `/summary` vier depois de `/:id`?

**Evidência:** prints do painel, da lista, de um filtro e do detalhe com histórico (celular); testes `T-LIS-*`; commit e tag; execução do CT03.
