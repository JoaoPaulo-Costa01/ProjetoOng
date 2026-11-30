# Encerramento do projeto — status

Atualizado em 30/11/2026. Este registro distingue o que foi verificado do que foi dispensado ou ainda está pendente.

## Concluído

- PRD 07 integrado em `main` pelo PR #7.
- PRD 08 integrado em `main` pelo PR #8.
- `npm run check`: 44 testes passaram.
- `npm audit --omit=dev`: 0 vulnerabilidades.
- Tag `v1.0-mvp` criada no commit de merge do PR #8 (`6e61ac0`). Ela identifica o código integrado; não comprova deploy nem validação manual.

## Dispensado, não executado

Por decisão do autor, não serão feitos CT01–CT05 manuais na URL publicada, o fluxo manual do PRD 07, os testes de acessibilidade/responsividade/conexão do PRD 08 nem o teste com cinco pessoas. Os arquivos de evidência permanecem sem resultados; não registrar esses itens como aprovados. Confirmar com o professor se a dispensa atende aos critérios da disciplina.

## Ainda necessário para concluir a entrega

1. Publicar na Vercel, conforme escolha do autor, e preencher a URL real no README e no diário. O código atual ainda não está configurado para Vercel: não há `vercel.json`, o servidor Express chama `listen` e banco/fotos usam arquivos locais. Antes do deploy, adaptar o backend ao runtime da Vercel e escolher armazenamento persistente para o banco e as fotos. O passo a passo atual do README descreve Render e precisará ser substituído após validar a configuração da Vercel.
2. Gerar e revisar o relatório D5, incluindo indicadores disponíveis, mudança de escopo do RF05, limitações, validações automatizadas, itens manuais dispensados e ausência do teste com participantes.
3. Preparar o pitch e o vídeo de contingência do D6.
4. Atualizar este registro e o diário com a URL publicada e as entregas reais de D5/D6.
