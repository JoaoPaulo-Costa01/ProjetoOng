# PRD 04 — Cadastro de animal

Branch `feat/04-cadastro-animal` · tag `v0.4-cadastro` · depende de: PRD 03 · **US01, RF01, CT02**

**Objetivo:** registrar um animal recém-chegado em poucos toques, pelo celular.

## Fazer

- `POST /api/animals` (`multipart/form-data`) → `201 {animal}`. Campos e validação:
  - `name` obrigatório, 2 a 60 caracteres.
  - `species` `DOG|CAT|OTHER` · `size` `SMALL|MEDIUM|LARGE` · `sex` `MALE|FEMALE`.
  - `breed` opcional, até 60.
  - `ageYears` (0–30) e `ageMonths` (0–11), pelo menos um preenchido. A API grava `approxAgeMonths`.
  - `entryDate` `YYYY-MM-DD`, data válida e **não futura** (a tela já vem com hoje).
  - `notes` opcional, até 500, com o aviso "Não escreva nome, telefone ou documento de pessoas."
  - `photo` opcional: JPEG, PNG ou WebP, até 2 MB. O servidor gera o nome do arquivo, salva em `backend/uploads` e guarda o caminho em `photoPath`. Arquivos servidos em `/uploads/...` **exigem login**.
- O status nasce sempre `AVAILABLE` (se o cliente enviar `status`, ignorar).
- Na **mesma transação**: criar o `Animal` e uma `Movement` `ENTRY` (`toStatus=AVAILABLE`, `date=entryDate`, usuário logado). Se algo falhar, não sobra animal sem movimentação nem arquivo órfão.
- Tela `/animals/new`: foto (câmera no celular, com pré-visualização), nome, espécie/porte/sexo em botões de escolha, raça, idade (anos e meses), data, observações. Botão "Cadastrar animal" desabilitado enquanto envia. Se falhar, **mantém o que foi digitado** e mostra o erro. Ao salvar, vai para `/animals/:id` com "Animal cadastrado". Link "Cadastrar animal" em `/animals`.

**Fora:** listagem, edição, adoção, várias fotos.

## Aceitação

- Preenchendo os obrigatórios, o animal é criado como **Disponível** e a tela de detalhe abre (CT02).
- Sem nome → "Informe o nome (2 a 60 letras)" junto do campo, nada salvo. Data futura → recusado.
- Foto de 3 MB ou arquivo `.pdf` → recusado e **nenhum** animal criado.
- Sem login → `401`.

## Testes

`T-CAD-01` cadastro válido → 201, `AVAILABLE`, 1 `Movement` `ENTRY` (CT02) · `T-CAD-02` 2 anos e 3 meses → `approxAgeMonths=27` · `T-CAD-03` campo obrigatório ausente e data futura → 400 · `T-CAD-04` foto JPEG ok → `photoPath` preenchido; foto > 2 MB → 413; `.pdf` → 415, sem criar animal · `T-CAD-05` `status=ADOPTED` no corpo é ignorado · `T-CAD-06` sem login → 401.

Manual: cadastro completo no celular com foto da câmera; erro de validação junto do campo.

## Commits sugeridos

`feat(animals): validação e service de cadastro com ENTRY em transação (US01)` · `feat(animals): upload de foto com limites` · `feat(frontend): formulário de cadastro` · `test(animals): cobre cadastro (CT02)`

## Entender

Por que o status inicial não pode vir do cliente? Por que animal e `ENTRY` são criados na mesma transação?

**Evidência:** prints do formulário e do detalhe (celular), de um erro de validação; testes `T-CAD-*`; commit e tag; execução do CT02.
