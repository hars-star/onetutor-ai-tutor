import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z
    .string()
    .min(1)
    .default('postgresql://postgres:postgres@127.0.0.1:5432/tutor_db?schema=public'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('dev-tutor-secret-key-change-in-production-32chars'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-3.5-flash-lite'),
  OLOSTEP_API_KEY: z.string().optional().default(''),
  OLOSTEP_BASE_URL: z.string().default('https://api.olostep.com/v1'),
  N8N_WEBHOOK_URL: z.string().optional().default(''),
  N8N_WEBHOOK_SECRET: z.string().optional().default(''),
  BITSBEE_OPS_WORKSPACE_URL: z.string().optional().default(''),
  BITSBEE_OPS_TOKEN: z.string().optional().default(''),
  APP_DOMAIN: z.string().optional().default(''),
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(500),
  AI_RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(60),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  throw new Error('Invalid environment variables');
}

export const env = {
  ...parsed.data,
  isGeminiConfigured: Boolean(
    parsed.data.GEMINI_API_KEY &&
      parsed.data.GEMINI_API_KEY !== 'your-google-gemini-api-key' &&
      parsed.data.GEMINI_API_KEY.trim().length > 10
  ),
  isOlostepConfigured: Boolean(
    parsed.data.OLOSTEP_API_KEY &&
      parsed.data.OLOSTEP_API_KEY !== 'your-olostep-api-key' &&
      parsed.data.OLOSTEP_API_KEY.trim().length > 8
  ),
  isN8nConfigured: Boolean(
    parsed.data.N8N_WEBHOOK_URL &&
      parsed.data.N8N_WEBHOOK_URL.startsWith('http') &&
      !parsed.data.N8N_WEBHOOK_URL.includes('your-n8n-instance')
  ),
  isBitsbeeConfigured: Boolean(
    parsed.data.BITSBEE_OPS_WORKSPACE_URL &&
      parsed.data.BITSBEE_OPS_TOKEN &&
      parsed.data.BITSBEE_OPS_TOKEN.trim().length > 6
  ),
  isCustomDomainConfigured: Boolean(
    parsed.data.APP_DOMAIN &&
      parsed.data.APP_DOMAIN.trim().length > 3 &&
      !parsed.data.APP_DOMAIN.includes('localhost')
  ),
};
