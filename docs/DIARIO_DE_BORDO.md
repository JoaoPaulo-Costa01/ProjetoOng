# Diário de bordo — D4: Desenvolvimento e Validação do MVP

| Campo | Valor |
|---|---|
| Projeto | Sistema de Cadastro e Acompanhamento de Animais para Adoção |
| Autor e responsável | João Paulo Oliveira da Costa |
| Repositório | _[colar o link do GitHub]_ |
| URL publicada | _[colar o link do sistema online]_ |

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
| __/__/__ | Sprint 1 | PRD 01 — Setup do projeto e banco de dados | João Paulo Oliveira da Costa | commit: ____ · tag `v0.1-setup` · print: ____ | | |
| __/__/__ | Sprint 1 | PRD 02 — Deploy inicial (esqueleto publicado) | João Paulo Oliveira da Costa | commit: ____ · tag `v0.2-deploy` · print: ____ | | |
| __/__/__ | Sprint 1 | PRD 03 — Autenticação (US06, CT01) | João Paulo Oliveira da Costa | commit: ____ · tag `v0.3-autenticacao` · print: ____ | | |
| __/__/__ | Sprint 2 | PRD 04 — Cadastro de animal (US01, CT02) | João Paulo Oliveira da Costa | commit: ____ · tag `v0.4-cadastro` · print: ____ | | |
| __/__/__ | Sprint 2 | PRD 05 — Listagem, filtros e painel (US02, US05, CT03) | João Paulo Oliveira da Costa | commit: ____ · tag `v0.5-listagem` · print: ____ | | |
| __/__/__ | Sprint 3 | PRD 06 — Edição de animal (US04, CT05) | João Paulo Oliveira da Costa | commit: ____ · tag `v0.6-edicao` · print: ____ | | |
| __/__/__ | Sprint 3 | PRD 07 — Marcar como adotado e reativar (US03, CT04) | João Paulo Oliveira da Costa | commit: ____ · tag `v0.7-adocao` · print: ____ | | |
| __/__/__ | Sprint 3 | PRD 08 — Qualidade, segurança, acessibilidade e preparo dos testes | João Paulo Oliveira da Costa | commit: ____ · tag `v1.0-mvp` · print: ____ | | |
| __/__/__ | Teste | Execução dos casos de teste CT01 a CT05 na URL publicada | João Paulo Oliveira da Costa | `docs/execucao-casos-de-teste.md` | | |
| __/__/__ | Validação | Teste de usabilidade com pelo menos 5 pessoas (colegas ou familiares, declarado no relatório) | João Paulo Oliveira da Costa | `docs/registro-teste-usabilidade.md` | | |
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
| 30/11/2026 | **Mudança de escopo:** histórico de vacinação e saúde (RF05) fica **fora** do MVP | Reduzir risco de atraso. Deve ser registrada no relatório (D5) como mudança de escopo e como próximo passo. |
| 30/11/2026 | **Simplificação por falta de tempo:** PRDs enxutos; sem controle de edição simultânea, sem limite geral de requisições e sem modo offline | Prazo curto para entregar o MVP. O sistema tolera conexão ruim, mas não funciona offline (declarar no D5). |
| 30/11/2026 | **Validação sem ONG:** o teste de usabilidade será feito com pelo menos 5 pessoas (colegas ou familiares) | Não haverá contato com ONG. Declarar no relatório quem foram os participantes e que não são voluntários de uma ONG. |

## Problemas encontrados e correções

| Data | Problema | Como foi percebido | Correção | Commit |
|---|---|---|---|---|
| | | | | |

## Respostas às perguntas de entendimento do código

_Para cada PRD concluído, copie aqui as perguntas da seção "Pontos para o aluno entender" e responda com suas palavras. Se não souber responder, volte ao código e peça à IA para explicar antes de seguir._

### PRD 01
### PRD 02
### PRD 03
### PRD 04
### PRD 05
### PRD 06
### PRD 07
### PRD 08
