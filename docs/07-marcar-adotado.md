# PRD 07 — Marcar como adotado e reativar (devolução)

Branch `feat/07-marcar-adotado` · tag `v0.7-adocao` · depende de: PRD 05 · **US03, RF04, CT04** · **é o fluxo central do projeto**

**Objetivo:** o animal adotado deixa de aparecer como disponível na hora, sem apagar nada. A devolução desfaz o caso em que o animal volta ao abrigo.

## Fazer

- `POST /api/animals/:id/adopt {adoptionDate, notes?}`:
  - só adota animal `AVAILABLE`; senão `409 INVALID_STATE` "Só animais disponíveis podem ser adotados. Este animal está: <situação>.";
  - `adoptionDate` obrigatória, `YYYY-MM-DD`, válida, **não futura** e **não anterior** à `entryDate`; `notes` até 300 caracteres;
  - na **mesma transação**: `status=ADOPTED`, grava `adoptionDate` e cria `Movement` `ADOPTION` (`AVAILABLE`→`ADOPTED`, `date=adoptionDate`, usuário, `notes`);
  - duas adoções simultâneas do mesmo animal: só uma vence, a outra recebe `409` (checar o status **dentro** da transação).
- `POST /api/animals/:id/reactivate {notes?}`: só com animal `ADOPTED` (senão `409 INVALID_STATE`). Na mesma transação: `status=AVAILABLE`, `adoptionDate=null` e `Movement` `RETURN` (`ADOPTED`→`AVAILABLE`, data de hoje, usuário, `notes`). A `ADOPTION` antiga **continua** no histórico.
- Detalhe do animal:
  - `AVAILABLE`: botão **"Marcar como adotado"**;
  - `IN_TREATMENT`: sem botão, com o texto "Para adotar, primeiro mude a situação para Disponível (Editar)";
  - `ADOPTED`: "Adotado em dd/mm/aaaa" e botão **"Reativar (devolução)"**.
- Os dois botões abrem uma **janela de confirmação** (adoção: data com hoje por padrão + observações opcionais; reativação: motivo opcional). Observações com o aviso "Não escreva nome, telefone ou documento de pessoas." Janela com `role="dialog"`, `Esc` fecha e o foco volta ao botão.
- Depois de adotar: "Animal marcado como adotado" e link "Voltar para disponíveis"; a lista de Disponíveis não mostra mais o animal e o painel reflete as contagens.

**Fora:** dados do adotante, termo de adoção, acompanhamento pós-adoção, adoção em lote.

## Aceitação

- Adotar um animal Disponível: ele sai de "Disponíveis", aparece em "Adotados" e no histórico (CT04). Painel: Disponíveis −1, Adotados +1, "No abrigo agora" −1.
- Adotar animal Em tratamento ou já Adotado é recusado e nada muda. Data futura ou anterior à entrada é recusada.
- Reativar: o animal volta a Disponível e o histórico mostra entrada, adoção e devolução.
- Cancelar a janela não altera nada. Sem login → `401`.

## Testes

`T-ADO-01` adotar → 200, `ADOPTED`, `adoptionDate` gravada (CT04) · `T-ADO-02` depois de adotar, `?status=AVAILABLE` **não** lista o animal, `?status=ADOPTED` lista, e o `summary` mostra `available` −1 e `adopted` +1 · `T-ADO-03` detalhe tem `ENTRY` e `ADOPTION` · `T-ADO-04` adotar `IN_TREATMENT` ou já `ADOPTED` → 409 · `T-ADO-05` data futura, anterior à entrada, ausente ou `notes` > 300 → 400 · `T-ADO-06` duas adoções simultâneas (`Promise.all`) → uma 200, uma 409, e só uma `ADOPTION` · `T-ADO-07` reativar → `AVAILABLE`, `adoptionDate=null`, nova `RETURN`, `ADOPTION` antiga mantida; reativar não adotado → 409 · `T-ADO-08` inexistente → 404; sem login → 401.

`T-FLX-01` **fluxo ponta a ponta pela API:** login → cadastra → aparece em Disponíveis e no `summary` → adota → some de Disponíveis, aparece em Adotados → detalhe com histórico completo.

Manual (serve de roteiro da demonstração do D6): cadastrar animal fictício no celular → ver em Disponíveis e anotar o painel → adotar → conferir que sumiu e o painel mudou → ver em "Adotados" com histórico → reativar. Grave 30 a 60 s desse fluxo (contingência do D6).

## Commits sugeridos

`feat(animals): adoção com movimentação em transação (US03)` · `feat(animals): reativação por devolução` · `feat(frontend): botões e janelas de confirmação` · `test(animals): cobre adoção, devolução e fluxo ponta a ponta (CT04)`

## Entender

Por que checar o status e gravar na mesma transação? Por que o animal adotado não é apagado do banco?

**Evidência:** prints antes e depois da adoção (painel e lista), do histórico completo; testes `T-ADO-*` e `T-FLX-01`; commit e tag; execução do CT04; gravação do fluxo.
