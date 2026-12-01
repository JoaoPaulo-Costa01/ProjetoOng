# Diário de bordo — D4: Desenvolvimento e Validação do MVP

| Campo | Valor |
|---|---|
| Projeto | Sistema de Cadastro e Acompanhamento de Animais para Adoção |
| Autor e responsável | João Paulo Oliveira da Costa |
| Repositório | https://github.com/JoaoPaulo-Costa01/ProjetoOng |
| URL publicada | Pendente de publicação na Vercel |

## Como usar este diário

1. **Uma linha por atividade real**, preenchida no dia em que ela acontece. Não preencha datas, commits ou resultados que não existiram.
2. Na coluna **Evidência**, coloque o hash curto do commit (ou o link do Pull Request ou da tag) e o nome do arquivo de print em `docs/evidencias/`.
3. Para listar os commits e copiar datas e mensagens, rode no repositório:
   `git log --pretty=format:"%h | %ad | %s" --date=short`
4. Na coluna **Problema/ajuste**, registre o que deu errado e o que foi feito. Problemas também contam como resultado.
5. Na coluna **Uso de IA**, diga com franqueza se a IA escreveu código ou testes e o que você revisou ou modificou. O guia da disciplina pede transparência e diz que a IA não substitui testes com usuários nem evidências reais.
6. Ao concluir cada PRD, responda no diário as perguntas da seção "Pontos para o aluno entender" dele.

## Registro de atividades

| Data | Sprint/fase | Atividade | Responsável | Evidência (commit / print) | Problema/ajuste | Uso de IA |
|---|---|---|---|---|---|---|
| 30/11/2026 | Sprint 1 | PRD 01 — Setup do projeto e banco de dados | João Paulo Oliveira da Costa | commits `e10a6ce`, `8186647`, `10e4a8d`, `b05e1fe`, `151c4a3`, `81f814a`, `d3c711c` · PR #1 · tag `v0.1-setup` · prints não localizados (pendentes) | Ajustei o carregamento do `.env` da raiz para o backend no workspace (`d3c711c`). | Usei IA para implementar e testar; acompanhei os testes e revisei a estrutura. |
| 30/11/2026 | Sprint 1 | PRD 02 — Deploy inicial (esqueleto de produção) | João Paulo Oliveira da Costa | commits `a7fdd68`, `00e4bc6`, `e81aacc`, `5ae5bec` · PR #2 · tag `v0.2-deploy` · prints não localizados (pendentes) | Preparei o Express para servir o front e documentei o deploy. A publicação real ainda está pendente; vou usar a Vercel e falta adaptar a configuração. | Usei IA para implementação, testes e documentação; conferi os testes automatizados. |
| 30/11/2026 | Sprint 1 | PRD 03 — Autenticação (US06, CT01) | João Paulo Oliveira da Costa | commits `ee668c8`, `84770c8`, `1a36f62`, `241b0ce`, `352d8e4` · PR #3 · tag `v0.3-autenticacao` · prints não localizados (pendentes) | Ajustei o limite de tentativas para não bloquear o desenvolvimento local (`352d8e4`). | Usei IA para implementar login, sessão e testes; revisei os fluxos e rodei as verificações. |
| 30/11/2026 | Sprint 2 | PRD 04 — Cadastro de animal (US01, CT02) | João Paulo Oliveira da Costa | commits `ab2da22`, `853f9bb`, `1883528`, `64bf7e8` · PR #4 · tag `v0.4-cadastro` · prints não localizados (pendentes) | Mantive a criação do animal e da movimentação de entrada na mesma transação; upload tem validação de tipo e tamanho. | Usei IA para implementação e testes; revisei as regras do cadastro e executei a suíte automatizada. |
| 30/11/2026 | Sprint 2 | PRD 05 — Listagem, filtros e painel (US02, US05, CT03) | João Paulo Oliveira da Costa | commits `258e5d5`, `40d87be`, `9d7d79b` · tag `v0.5-listagem` · print: pendente (validação visual manual) | `npm run check`: lint, build e 25 testes aprovados | Implementação e testes feitos com IA; revisão e execução das verificações também assistidas por IA. |
| 30/11/2026 | Sprint 3 | PRD 06 — Edição de animal (US04, CT05) | João Paulo Oliveira da Costa | branch `feat/06-edicao-animal` · commit `a9b7b7e` · tag `v0.6-edicao` · `npm run check` (32 testes) · prints manuais pendentes | US04 não inclui peso nem vacinação; RF05 permanece fora do MVP, conforme decisão de escopo para registrar no D5. | Implementação e testes feitos com assistência de IA; revisão e verificações também assistidas por IA. |
| 30/11/2026 | Sprint 3 | PRD 07 — Marcar como adotado e reativar (US03, CT04) | João Paulo Oliveira da Costa | branch `feat/07-marcar-adotado` · tag `v0.7-adocao` · `npm run check` (41 testes) · prints e gravação manual pendentes | RF05 (peso e vacinação) continua fora do escopo do MVP, conforme decisão registrada para o D5. | Implementação e testes feitos com assistência de IA; revisão e verificações também assistidas por IA. |
| 30/11/2026 | Sprint 3 | PRD 08 — Qualidade, segurança, acessibilidade e preparo dos testes | João Paulo Oliveira da Costa | PR #8 integrado · commit `19d73ac` · `npm run check` (44 testes) · `npm audit --omit=dev` (0 vulnerabilidades) · tag `v1.0-mvp` no merge de `main` | Por decisão do autor, validações manuais, Lighthouse e teste com participantes foram dispensados e não executados. Não há evidências manuais registradas. | IA auxiliou no código, nos testes e na documentação; revisão automatizada executada. |
| __/__/__ | Teste | Execução dos casos de teste CT01 a CT05 na URL publicada | João Paulo Oliveira da Costa | `docs/execucao-casos-de-teste.md` | | |
| 30/11/2026 | Validação | Teste de usabilidade com pelo menos 5 pessoas | João Paulo Oliveira da Costa | Dispensado por decisão do autor; nenhum teste ou resultado registrado | Não realizado; a exigência acadêmica deve ser confirmada com o professor. | |
| __/__/__ | Consolidação | Cálculo dos indicadores e análise dos resultados | João Paulo Oliveira da Costa | tabela de indicadores | | |
| __/__/__ | D5 | Escrita do relatório técnico final | João Paulo Oliveira da Costa | arquivo do D5 | | |
| __/__/__ | D6 | Preparo do pitch e da demonstração (e vídeo de contingência) | João Paulo Oliveira da Costa | roteiro e gravação | | |

_Acrescente linhas para ajustes, correções de bugs, reuniões e qualquer outra atividade relevante._

## Registro de decisões

| Data | Decisão | Motivo |
|---|---|---|
| 30/11/2026 | Stack: Node.js + TypeScript + React | Escolha do autor; mesma linguagem no back-end e no front-end, e já usada em estudos anteriores. |
| 30/11/2026 | Banco de dados: SQLite com Prisma | Simples para MVP e demonstração, sem servidor de banco para manter. Limitação: disco efêmero em hospedagem gratuita (PRD 02). |
| 30/11/2026 | Publicação em serviço gratuito online | Necessária para que os testadores acessem pelo celular e para a demonstração do D6. |
| 30/11/2026 | Escopo do MVP: login, cadastro, listagem com filtros, painel de contagem, edição, adoção e devolução | Cobre o fluxo ponta a ponta definido no D2. |
| 30/11/2026 | **Mudança de escopo:** histórico de vacinação e saúde (RF05) fica **fora** do MVP | Quis manter um MVP enxuto e entregar primeiro o fluxo principal de cadastro e adoção. RF05 exigiria modelagem, telas e manutenção de registros de saúde/vacinas, aumentando o escopo e o risco de atraso; fica como evolução futura a registrar no D5. |
| 30/11/2026 | **Simplificação por falta de tempo:** PRDs enxutos; sem controle de edição simultânea, sem limite geral de requisições e sem modo offline | Prazo curto para entregar o MVP. O sistema tolera conexão ruim, mas não funciona offline (declarar no D5). |
| 30/11/2026 | **Validação sem ONG:** o teste de usabilidade será feito com pelo menos 5 pessoas (colegas ou familiares) | Não haverá contato com ONG. Declarar no relatório quem foram os participantes e que não são voluntários de uma ONG. |
| 30/11/2026 | **Validações manuais dispensadas pelo autor:** CT01–CT05 na URL publicada, fluxo manual PRD 07, Lighthouse, verificação de telas/conexão e teste com cinco pessoas não serão executados nesta etapa | Não inventar resultados nem evidências; declarar a decisão e a limitação no D5. |

## Problemas encontrados e correções

| Data | Problema | Como foi percebido | Correção | Commit |
|---|---|---|---|---|
| | | | | |

## Respostas às perguntas de entendimento do código

_Para cada PRD concluído, copie aqui as perguntas da seção "Pontos para o aluno entender" e responda com suas palavras. Se não souber responder, volte ao código e peça à IA para explicar antes de seguir._

### PRD 01

**O que é uma migration?** É uma alteração versionada do esquema do banco. Ela permite aplicar a estrutura necessária de forma controlada, inclusive em outro ambiente.

**Por que separar `app.ts` de `server.ts`?** `app.ts` configura e exporta a aplicação para ser reutilizada nos testes; `server.ts` cuida de abrir a porta e iniciar o servidor.

### PRD 02

**Por que o Express pode servir o front em produção?** O build do React gera arquivos estáticos e o Express pode entregá-los junto com a API. O fallback para `index.html` permite que o React Router resolva rotas como `/animals` após recarregar.

**O que é disco efêmero e como afeta o projeto?** É armazenamento que pode desaparecer quando o serviço reinicia ou é republicado. Como SQLite e fotos ficam em arquivos, podem ser perdidos; por isso não devo tratar os dados hospedados como permanentes.

### PRD 03

**Por que o JWT fica em cookie `httpOnly`?** O JavaScript da página não consegue ler esse cookie, reduzindo o risco de roubo do token por scripts injetados.

**Por que a mensagem é igual para e-mail inexistente e senha errada?** Para não revelar a terceiros quais e-mails têm conta no sistema.

### PRD 04

**Por que o status inicial não pode vir do cliente?** Para o usuário não conseguir criar o animal já com um estado que deve ser controlado pelas regras do sistema; o cadastro sempre começa como Disponível.

**Por que Animal e `ENTRY` são criados na mesma transação?** Para manter cadastro e histórico consistentes: ou os dois são gravados, ou nenhum é gravado.
### PRD 05

**Por que a paginação é feita no banco?** O banco seleciona somente os registros da página solicitada e conta o total, evitando carregar todos os animais na aplicação. Assim a API usa `skip` e `take` para os itens e informa `total`/`totalPages` ao cliente.

**O que acontece se `/summary` vier depois de `/:id`?** O Express tenta casar `/summary` com o parâmetro `:id` da rota anterior. A rota de detalhe então interpreta `"summary"` como ID e responde como animal inexistente; por isso a rota específica vem antes da rota parametrizada.
### PRD 06

**O que é `PATCH` e como difere de `PUT`?** `PATCH` altera apenas os campos enviados e preserva os demais. `PUT` normalmente substitui o recurso inteiro; por isso o `PATCH` se adequa à edição parcial descrita no PRD.

**Por que "Adotado" não pode ser definido pela edição comum?** A adoção é uma transição de negócio própria: precisa registrar a data e o movimento correspondente e obedecer às regras de adoção. A edição comum não deve contornar essa ação; por isso a API rejeita o status `ADOPTED` e orienta usar a ação específica.
### PRD 07

**Por que checar o status e gravar na mesma transação?** A condição de status faz parte da atualização atômica no banco, e o movimento é criado dentro da mesma transação. Assim, duas requisições simultâneas não conseguem adotar o mesmo animal, e uma falha ao gravar o histórico também desfaz a mudança de status.

**Por que o animal adotado não é apagado do banco?** O cadastro e as movimentações são o histórico da ONG. Manter o registro permite consultar adoções e devoluções e, se ele voltar ao abrigo, reativá-lo sem perder os dados anteriores.
### PRD 08

**Por que o log não pode guardar senha nem corpo da requisição?** Senhas, tokens e outros dados enviados podem identificar ou dar acesso às pessoas. Se o log for exposto ou compartilhado, esses dados também seriam expostos; por isso registramos somente método, rota sem query, status e duração.

**O que significa tolerar conexão ruim sem funcionar offline?** O sistema ainda depende da API e da internet. Para uma chamada lenta ou interrompida, ela encerra após 15 segundos, mostra uma mensagem e oferece nova tentativa sem limpar o formulário; não armazena nem sincroniza alterações offline.
