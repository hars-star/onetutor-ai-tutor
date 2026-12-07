import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  let dbHealthy = false;
  let dbLatencyMs = 0;
  const started = Date.now();

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
    dbLatencyMs = Date.now() - started;
  } catch {
    dbHealthy = false;
  }

  res.status(dbHealthy ? 200 : 503).json({
    success: dbHealthy,
    data: {
      status: dbHealthy ? 'healthy' : 'degraded',
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
      database: {
        connected: dbHealthy,
        latencyMs: dbLatencyMs,
      },
      ai: {
        provider: env.isGeminiConfigured ? 'google-gemini' : 'adaptive-fallback',
        model: env.GEMINI_MODEL,
        configured: env.isGeminiConfigured,
      },
      integrations: {
        olostepConfigured: env.isOlostepConfigured,
        n8nConfigured: env.isN8nConfigured,
        bitsbeeConfigured: env.isBitsbeeConfigured,
        customDomainConfigured: env.isCustomDomainConfigured,
      },
    },
  });
});

export default router;
