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

## Uso de IA

Este projeto utiliza assistência de IA (Claude/Antigravity) para geração de código, com revisão e validação do autor. O uso é declarado com transparência no Diário de Bordo.
