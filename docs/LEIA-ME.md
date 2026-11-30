# PRDs enxutos do MVP — cadastro de animais para adoção

Um PRD por funcionalidade, na ordem 01 → 08. Cada um vira um branch, um Pull Request, uma tag e uma linha do diário.

| Arquivo | Conteúdo |
|---|---|
| `00-PRD-geral.md` | **Sempre anexar junto com o PRD da vez.** Stack, modelo de dados, contrato da API, convenções |
| `01` setup e banco · `02` deploy · `03` login · `04` cadastro · `05` lista, painel e detalhe · `06` edição · `07` adotar e reativar · `08` qualidade e testes | um por funcionalidade |
| `DIARIO_DE_BORDO.md` | modelo do diário (colunas do guia + "Uso de IA"). **Não** vai para a IA |

## Como usar com a IA

1. Anexe `00-PRD-geral.md` + o PRD da vez e cole:
   `Leia o PRD 00 e o PRD NN. Implemente exatamente o escopo do PRD NN, seguindo o contrato, o modelo de dados e as convenções do PRD 00. Crie os testes citados, faça commits pequenos e, no fim, resuma em 5 linhas o que fez, como rodar e o que devo revisar.`
2. Rode os testes, teste no celular, faça o PR e a tag.
3. Preencha o diário no mesmo dia, com commit e prints reais, e responda as perguntas "Entender". O guia exige que você compreenda o código gerado e registre o uso de IA.

## Avisos

- Dados de demonstração (`seed:demo`) servem para o D6, mas **não** provam que o sistema funcionou. Os resultados do D4 e D5 vêm dos testes reais (PRD 08).
- RF05 (histórico de saúde) está fora do MVP: registrar como mudança de escopo no D5.
- Hospedagem gratuita costuma apagar banco e fotos (PRD 02).
