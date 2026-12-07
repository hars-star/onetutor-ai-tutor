import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env';
import { generalLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import profileRoutes from './routes/profile.routes';
import subjectsRoutes from './routes/subjects.routes';
import tutorRoutes from './routes/tutor.routes';
import quizRoutes from './routes/quiz.routes';
import progressRoutes from './routes/progress.routes';
import studyPlanRoutes from './routes/studyPlan.routes';
import adminRoutes from './routes/admin.routes';
import healthRoutes from './routes/health.routes';
import researchRoutes from './routes/research.routes';
import automationRoutes from './routes/automation.routes';
import integrationsRoutes from './routes/integrations.routes';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim()).filter(Boolean);
  if (env.APP_DOMAIN) {
    const cleanDomain = env.APP_DOMAIN.replace(/^https?:\/\//, '').replace(/\/$/, '');
    allowedOrigins.push(`https://${cleanDomain}`, `http://${cleanDomain}`);
  }

  app.use(
    cors({
      origin: allowedOrigins,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(generalLimiter);

  app.get('/', (_req, res) => {
    res.json({
      name: 'A Tutor For Every Learner API',
      tagline: 'One learner. One personal tutor. Unlimited potential.',
      version: '1.0.0',
      docs: '/api/health',
    });
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', authRoutes);
  app.use('/api/profile', profileRoutes);
  app.use('/api/subjects', subjectsRoutes);
  app.use('/api/tutor', tutorRoutes);
  app.use('/api/quizzes', quizRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/study-plans', studyPlanRoutes);
  app.use('/api/research', researchRoutes);
  app.use('/api/automation', automationRoutes);
  app.use('/api/integrations', integrationsRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
