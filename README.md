# 🐾 Sistema de Cadastro e Acompanhamento de Animais para Adoção

Sistema web para ONGs de proteção animal gerenciarem o cadastro, acompanhamento e adoção de animais resgatados.

> **⚠️ Dados de demonstração:** O comando `seed:demo` cria dados fictícios para fins de demonstração. Esses dados **não** são evidência de funcionamento do sistema — as evidências vêm dos testes reais.

## Tecnologias

- **Back-end:** Node.js, TypeScript, Express, Prisma, SQLite
- **Front-end:** React, Vite, TypeScript, React Router
- **Testes:** Vitest, Supertest

## Pré-requisitos

- Node.js 22+
- npm 10+

## Instalação

```bash
# Clone o repositório
git clone https://github.com/JoaoPaulo-Costa01/ProjetoOng.git
cd ProjetoOng

# Instale as dependências
npm install

# Configure as variáveis de ambiente
cp .env.example .env
# Edite o .env e defina o JWT_SECRET (mínimo 16 caracteres)

# Execute a migration do banco de dados
npx prisma migrate dev --name init

# (Opcional) Popule com dados de demonstração
npm run seed:demo
```

## Executar

```bash
# Desenvolvimento (backend + frontend)
npm run dev
```

O backend roda em `http://localhost:3000` e o frontend em `http://localhost:5173`.

## Verificar

```bash
# Verificar saúde da API
curl http://localhost:3000/api/health
# Resposta: {"status":"ok"}

# Executar testes
npm test

# Lint
npm run lint

# Build
npm run build

# Verificar tudo (lint + build + testes)
npm run check
```

## Criar contas de usuário

```bash
npm run user:create -w backend -- --name "Maria" --email maria@exemplo.com --password "senha12345"
```

## Estrutura do Projeto

```
├── backend/            # API Express + Prisma
│   ├── prisma/         # Schema e migrations
│   │   ├── schema.prisma
│   │   └── seed.ts
│   └── src/
│       ├── config/     # Validação de ambiente e banco
│       ├── middleware/  # Error handler, auth, etc.
│       ├── routes/     # Rotas da API
│       ├── scripts/    # Scripts utilitários
│       ├── test/       # Testes automatizados
│       ├── app.ts      # Configuração do Express (exporta o app)
│       └── server.ts   # Inicialização do servidor (abre a porta)
├── frontend/           # React + Vite
│   └── src/
│       ├── pages/
│       ├── App.tsx
│       └── main.tsx
├── docs/               # PRDs e documentação
└── package.json        # Workspaces (backend + frontend)
```

## Publicação

- **URL publicada:** _[colar a URL pública após o deploy no Render]_
- **Provedor utilizado:** Render (plano gratuito para *Web Service* Node.js).

### Passo a passo (Render)

1. Crie um novo **Web Service** no [Render](https://render.com) conectado ao repositório no GitHub (`JoaoPaulo-Costa01/ProjetoOng`), selecionando o plano **Free**.
2. Configure os comandos na raiz do projeto:
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health`
3. Configure as variáveis de ambiente no painel do Render:
   - `NODE_ENV=production`
   - `DATABASE_URL=file:./prod.db`
   - `JWT_SECRET=<chave-aleatoria-com-32-ou-mais-caracteres>`
   - `CORS_ORIGIN=<url-publica-do-servico-no-render>`
4. Após o deploy concluir, acesse `<URL>/api/health` (esperado `{"status":"ok"}`) e `<URL>/animals` pelo celular para validar o fallback do React Router.

### ⚠️ Risco do disco efêmero (plano gratuito)

Em hospedagem gratuita (como o Free Tier do Render), o sistema de arquivos é **efêmero** e o serviço entra em hibernação após 15 minutos de inatividade:

- O banco **SQLite** e as fotos enviadas podem ser **apagados** sempre que o serviço reinicia, hiberna ou é republicado.
- A primeira visita após inatividade pode levar cerca de **1 minuto** até o container acordar.
- **Recomendações:** considere os dados online como descartáveis (use `npm run seed:demo` para repopular para demonstrações), registre os resultados de testes em formulário e no relatório (nunca apenas no banco) e acesse a URL alguns minutos antes de qualquer demonstração.

## Uso de IA

Este projeto utiliza assistência de IA (Claude/Antigravity) para geração de código, com revisão e validação do autor. O uso é declarado com transparência no Diário de Bordo.
