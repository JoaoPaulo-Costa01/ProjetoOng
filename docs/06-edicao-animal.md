# PRD 06 — Edição de animal

Branch `feat/06-edicao-animal` · tag `v0.6-edicao` · depende de: PRD 05 · **US04, RF03, CT05**

**Objetivo:** corrigir e atualizar o cadastro, inclusive passar o animal entre "Disponível" e "Em tratamento".

> O MVP não tem peso nem vacina (RF05 ficou fora do escopo). A edição cobre os campos do PRD 04, as observações e a situação. Registrar essa diferença em relação à US04 no D5.

## Fazer

- `PATCH /api/animals/:id` (`multipart/form-data`) altera **só os campos enviados**. Mesmas validações do PRD 04. `breed` ou `notes` vazios viram `null`. Campos editáveis: `name`, `species`, `breed`, idade, `size`, `sex`, `entryDate`, `notes`, `photo` e `status`.
- `status` só muda entre `AVAILABLE` e `IN_TREATMENT`. Tentar `ADOPTED` → `409 INVALID_STATE` "Para marcar como adotado, use a ação Marcar como adotado." Animal que já está `ADOPTED` → `409 INVALID_STATE` "Este animal foi adotado. Use Reativar."
- Toda mudança real de status cria uma `Movement` `STATUS_CHANGE` (`fromStatus`, `toStatus`, data de hoje, usuário, motivo opcional `statusNote` até 300 caracteres) na mesma transação.
- `entryDate` não pode ser posterior à `adoptionDate`, quando existir.
- Trocar a foto: o arquivo antigo é apagado só **depois** de o banco ser atualizado.
- Tela `/animals/:id/edit`: formulário do cadastro já preenchido, seletor "Situação" (desabilitado se o animal estiver Adotado), campo "Motivo da mudança" ao trocar a situação, botões "Salvar alterações" e "Cancelar". Botão "Editar" no detalhe. Ao salvar volta ao detalhe com "Alterações salvas".

**Fora:** excluir animal, mudar para ou de `ADOPTED` (PRD 07), campos novos, controle de edição simultânea.

## Aceitação

- Alterar as observações e salvar aparece no detalhe e em consulta seguinte (CT05).
- Idade de 2 anos e 3 meses para 2 anos e 6 meses muda `approxAgeMonths` de 27 para 30.
- Disponível → Em tratamento: o animal sai do filtro "Disponíveis", entra em "Em tratamento", o painel atualiza e o histórico mostra "Mudança de status".
- Tentar Adotado pela edição é recusado com a orientação. Nome vazio é recusado.
- Sem login → `401`.

## Testes

`T-EDI-01` alterar `notes` persiste (CT05) · `T-EDI-02` alterar idade recalcula `approxAgeMonths` · `T-EDI-03` `AVAILABLE`→`IN_TREATMENT` cria 1 `STATUS_CHANGE` · `T-EDI-04` `status=ADOPTED` → 409 e nada muda; animal adotado não muda de status → 409 · `T-EDI-05` `breed=""` vira `null`; validações do PRD 04 valem · `T-EDI-06` animal inexistente → 404; sem login → 401.

Manual: formulário vem preenchido; funciona no celular e só com teclado.

## Commits sugeridos

`feat(animals): PATCH com validação e mudança de status em transação (US04)` · `feat(animals): troca de foto` · `feat(frontend): tela de edição` · `test(animals): cobre edição (CT05)`

## Entender

O que é `PATCH` e como difere de `PUT`? Por que "Adotado" não pode ser definido pela edição comum?

**Evidência:** prints da edição e da mudança de situação; testes `T-EDI-*`; commit e tag; execução do CT05; registro da mudança de escopo do RF05.
