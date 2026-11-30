import dotenv from 'dotenv';
import path from 'path';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  
  let name = '';
  let email = '';
  let password = '';

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--name' && args[i + 1]) {
      name = args[++i];
    } else if (args[i] === '--email' && args[i + 1]) {
      email = args[++i].toLowerCase().trim();
    } else if (args[i] === '--password' && args[i + 1]) {
      password = args[++i];
    }
  }

  if (!name || !email || !password) {
    console.error('Uso: npm run user:create -w backend -- --name "Maria" --email maria@exemplo.com --password "senha12345"');
    process.exit(1);
  }

  if (password.length < 8) {
    console.error('❌ A senha deve ter pelo menos 8 caracteres.');
    process.exit(1);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.error(`❌ Já existe um usuário com o e-mail "${email}".`);
    process.exit(1);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: 'VOLUNTEER' },
  });

  console.log(`✅ Usuário criado: ${user.name} (${user.email}), id: ${user.id}`);
}

main()
  .catch((e) => {
    console.error('❌ Erro:', e.message);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
