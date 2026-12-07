import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { createStudyPlanSchema, updateStudyPlanSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import { generateAdaptiveStudyPlansForUser } from '../services/studyPlan.service';
import { env } from '../config/env';
import {
  buildStudentWorkflowPayload,
  dispatchN8nWebhook,
} from '../services/n8n.service';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const plans = await prisma.studyPlan.findMany({
      where: { userId: req.user!.id },
      include: {
        subject: { select: { id: true, name: true, slug: true, color: true } },
        topic: { select: { id: true, title: true, slug: true } },
      },
      orderBy: [{ isCompleted: 'asc' }, { priority: 'asc' }, { targetDate: 'asc' }],
    });

    res.json({ success: true, data: { studyPlans: plans } });
  } catch (err) {
    next(err);
  }
});

router.post('/generate', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const generated = await generateAdaptiveStudyPlansForUser(req.user!.id);
    const allPlans = await prisma.studyPlan.findMany({
      where: { userId: req.user!.id },
      include: {
        subject: { select: { id: true, name: true, slug: true, color: true } },
        topic: { select: { id: true, title: true, slug: true } },
      },
      orderBy: [{ isCompleted: 'asc' }, { priority: 'asc' }, { targetDate: 'asc' }],
    });

    let automationDelivery = null;
    if (env.isN8nConfigured) {
      const payload = await buildStudentWorkflowPayload(
        req.user!.id,
        'STUDY_PLAN_AUTOMATION'
      );
      automationDelivery = await dispatchN8nWebhook({
        userId: req.user!.id,
        workflowType: 'STUDY_PLAN_AUTOMATION',
        payload,
      });
    }

    res.status(201).json({
      success: true,
      data: {
        newlyCreatedCount: generated.length,
        studyPlans: allPlans,
        automationDelivery,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/',
  validateBody(createStudyPlanSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { subjectId, topicId, title, description, planType, priority, targetDate } =
        req.body;

      const parsedDate = targetDate ? new Date(targetDate) : new Date(Date.now() + 86400000 * 3);

      const plan = await prisma.studyPlan.create({
        data: {
          userId: req.user!.id,
          subjectId: subjectId ?? null,
          topicId: topicId ?? null,
          title,
          description,
          planType,
          priority,
          targetDate: parsedDate,
        },
        include: {
          subject: { select: { id: true, name: true, slug: true, color: true } },
          topic: { select: { id: true, title: true, slug: true } },
        },
      });

      res.status(201).json({ success: true, data: { studyPlan: plan } });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/:id',
  validateBody(updateStudyPlanSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await prisma.studyPlan.findFirst({
        where: { id: String(req.params.id), userId: req.user!.id },
      });

      if (!existing) {
        throw new AppError(404, 'Study plan item not found', 'NOT_FOUND');
      }

      const { isCompleted, priority, title, description } = req.body;

      const updated = await prisma.studyPlan.update({
        where: { id: existing.id },
        data: {
          ...(isCompleted !== undefined
            ? {
                isCompleted,
                completedAt: isCompleted ? new Date() : null,
              }
            : {}),
          ...(priority !== undefined ? { priority } : {}),
          ...(title !== undefined ? { title } : {}),
          ...(description !== undefined ? { description } : {}),
        },
        include: {
          subject: { select: { id: true, name: true, slug: true, color: true } },
          topic: { select: { id: true, title: true, slug: true } },
        },
      });

      res.json({ success: true, data: { studyPlan: updated } });
    } catch (err) {
      next(err);
    }
  }
);

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.studyPlan.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });

    if (!existing) {
      throw new AppError(404, 'Study plan item not found', 'NOT_FOUND');
    }

    await prisma.studyPlan.delete({ where: { id: existing.id } });
    res.json({ success: true, data: { message: 'Study plan deleted' } });
  } catch (err) {
    next(err);
  }
});

export default router;
