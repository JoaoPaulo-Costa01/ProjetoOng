import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().min(0).default(3000),
  DATABASE_URL: z
    .string()
    .min(1, 'DATABASE_URL é obrigatória')
    .default(process.env.VERCEL ? 'file:/tmp/projeto-ong.db' : ''),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET deve ter pelo menos 16 caracteres'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  VERCEL_INITIAL_USER_NAME: z.string().trim().min(1).optional(),
  VERCEL_INITIAL_USER_EMAIL: z.string().trim().toLowerCase().email().optional(),
  VERCEL_INITIAL_USER_PASSWORD: z.string().min(8).optional(),
});

export type Env = z.infer<typeof envSchema>;

export { envSchema };

function validateEnv(): Env {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    console.error('❌ Variáveis de ambiente inválidas:\n' + errors);
    process.exit(1);
  }

  return result.data;
}

export const env = validateEnv();
