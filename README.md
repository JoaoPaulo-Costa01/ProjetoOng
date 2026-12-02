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

# Aplique as migrations existentes em um banco local novo
cd backend
npx prisma migrate deploy
cd ..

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

Crie uma conta por testador e compartilhe a senha individualmente. Use senhas exclusivas para teste; nunca reutilize senhas pessoais.

## Reiniciar o ambiente local

Para começar com um banco vazio sem apagar o banco atual, pare o servidor e altere `DATABASE_URL` no `.env` da raiz para um novo arquivo, por exemplo `file:./dev-limpo.db`. A partir da pasta `backend`, aplique as migrations:

```bash
cd backend
npx prisma migrate deploy
cd ..
```

Opcionalmente, execute `npm run seed:demo` na raiz para criar os dados fictícios. Esse comando **não zera nem apaga dados**: ele só inclui os animais de demonstração se ainda não houver animais no banco. A conta `admin@demo.com` criada pelo seed é apenas para demonstração; os dados não são evidência de teste.

## Limitações conhecidas

- No plano gratuito do provedor, banco SQLite e fotos ficam em disco efêmero e podem ser perdidos após reinicializações ou republicações.
- O sistema não funciona offline. Ele apresenta mensagem e permite tentar novamente quando a conexão falha, mas precisa de internet.
- O MVP não registra histórico de saúde ou vacinação.
- Não há recuperação de senha.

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

- **URL publicada:** pendente de deploy na Vercel.
- **Provedor utilizado:** Vercel (front estático Vite e API Express em função Node.js).

### Configuração Vercel

1. Importe `JoaoPaulo-Costa01/ProjetoOng` na Vercel usando a raiz do repositório como *Root Directory*. O `vercel.json` configura build com `npm run build`, saída `frontend/dist`, função Express para `/api/*`, fallback SPA e inclusão das migrations.
2. Cadastre as variáveis de ambiente de produção:
   - `NODE_ENV=production`
   - `JWT_SECRET=<segredo-aleatorio-com-32-ou-mais-caracteres>`
   - `VERCEL_INITIAL_USER_NAME=<nome-da-conta-inicial>`
   - `VERCEL_INITIAL_USER_EMAIL=<email-da-conta-inicial>`
   - `VERCEL_INITIAL_USER_PASSWORD=<senha-exclusiva-com-8-ou-mais-caracteres>`
   - `CORS_ORIGIN=<URL-da-implantacao>` (as chamadas same-origin da aplicação não dependem de CORS).
3. Faça o deploy e acesse `<URL>/api/health` (esperado `{"status":"ok"}`) e `<URL>/animals`. A conta inicial é criada com senha em hash e pode ser criada novamente em cada instância fria.

### Limitação importante do armazenamento temporário

Esta configuração usa SQLite e uploads em `/tmp`, conforme escolha para uma demonstração. Na Vercel, `/tmp` é temporário e isolado por instância de função. Portanto, **os dados e fotos podem desaparecer quando a instância parar, e diferentes instâncias podem mostrar bancos diferentes**. Não use esta configuração para dados reais de uma ONG. Para persistência, substitua SQLite por banco hospedado e os arquivos locais por armazenamento de objetos.

## Uso de IA

Ferramentas de IA (Claude/Antigravity e GitHub Copilot) auxiliaram na implementação, nos testes automatizados e na documentação. O autor é responsável pela revisão do projeto e pelos testes manuais; a assistência de IA não substitui a validação de acessibilidade nem os testes com pessoas.
