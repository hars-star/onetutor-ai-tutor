import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import { aiLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import { researchExtractSchema, researchSearchSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import {
  extractEducationalUrl,
  searchEducationalResources,
} from '../services/olostep.service';

const router = Router();

router.use(requireAuth);

router.get('/history', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const resources = await prisma.learningResource.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    res.json({
      success: true,
      data: {
        configured: env.isOlostepConfigured,
        resources,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/search',
  aiLimiter,
  validateBody(researchSearchSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { query, subjectId, topicId, limit } = req.body;

      const [subject, profile] = await Promise.all([
        subjectId ? prisma.subject.findUnique({ where: { id: subjectId } }) : null,
        prisma.studentProfile.findUnique({ where: { userId: req.user!.id } }),
      ]);

      const result = await searchEducationalResources({
        query,
        subjectName: subject?.name,
        grade: profile?.grade,
        limit,
      });

      const savedResources = [];
      for (const item of result.items) {
        const record = await prisma.learningResource.create({
          data: {
            userId: req.user!.id,
            subjectId: subjectId ?? null,
            topicId: topicId ?? null,
            query,
            title: item.title,
            url: item.url,
            snippet: item.snippet,
            markdownContent: item.markdownContent,
            provider: 'olostep',
          },
        });
        savedResources.push({
          ...record,
          keyTakeaways: item.keyTakeaways,
        });
      }

      res.status(201).json({
        success: true,
        data: {
          query: result.query,
          creditsConsumed: result.creditsConsumed,
          resources: savedResources,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/extract',
  aiLimiter,
  validateBody(researchExtractSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { url, subjectId, topicId } = req.body;
      const extracted = await extractEducationalUrl(url);

      const saved = await prisma.learningResource.create({
        data: {
          userId: req.user!.id,
          subjectId: subjectId ?? null,
          topicId: topicId ?? null,
          query: url,
          title: extracted.title,
          url: extracted.url,
          snippet: extracted.snippet,
          markdownContent: extracted.markdownContent,
          provider: 'olostep',
        },
      });

      res.status(201).json({
        success: true,
        data: {
          creditsConsumed: extracted.creditsConsumed,
          resource: {
            ...saved,
            keyTakeaways: extracted.keyTakeaways,
          },
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.learningResource.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });

    if (!existing) {
      throw new AppError(404, 'Learning resource not found', 'NOT_FOUND');
    }

    await prisma.learningResource.delete({ where: { id: existing.id } });
    res.json({ success: true, data: { message: 'Learning resource deleted' } });
  } catch (err) {
    next(err);
  }
});

export default router;
