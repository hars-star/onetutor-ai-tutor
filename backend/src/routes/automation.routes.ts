import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { n8nTriggerSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import {
  buildStudentWorkflowPayload,
  dispatchN8nWebhook,
} from '../services/n8n.service';

const router = Router();

function verifyInboundWebhookSecret(req: Request, _res: Response, next: NextFunction): void {
  const configuredSecret = env.N8N_WEBHOOK_SECRET;
  if (!configuredSecret) {
    next(
      new AppError(
        503,
        'N8N_WEBHOOK_SECRET must be configured on the server to accept inbound n8n webhook calls.',
        'N8N_SECRET_NOT_CONFIGURED'
      )
    );
    return;
  }

  const provided = req.headers['x-n8n-webhook-secret'];
  if (typeof provided !== 'string' || provided !== configuredSecret) {
    next(new AppError(401, 'Invalid n8n webhook secret', 'INVALID_WEBHOOK_SECRET'));
    return;
  }

  next();
}

// Inbound secure webhooks called by n8n Cloud / self-hosted Cron triggers
router.post(
  '/webhooks/n8n/trigger-reminders',
  verifyInboundWebhookSecret,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const activeStudents = await prisma.user.findMany({
        where: { role: 'STUDENT', isActive: true },
        select: { id: true, email: true, fullName: true },
        take: 50,
      });

      const results = [];
      for (const student of activeStudents) {
        const payload = await buildStudentWorkflowPayload(
          student.id,
          'WEAK_TOPIC_REVISION_REMINDER'
        );
        const dispatch = await dispatchN8nWebhook({
          userId: student.id,
          workflowType: 'WEAK_TOPIC_REVISION_REMINDER',
          payload,
        });
        results.push({
          studentId: student.id,
          email: student.email,
          ...dispatch,
        });
      }

      res.json({
        success: true,
        data: {
          processedStudents: results.length,
          results,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/webhooks/n8n/weekly-reports',
  verifyInboundWebhookSecret,
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const activeStudents = await prisma.user.findMany({
        where: { role: 'STUDENT', isActive: true },
        select: { id: true, email: true },
        take: 50,
      });

      const reports = [];
      for (const student of activeStudents) {
        const payload = await buildStudentWorkflowPayload(
          student.id,
          'WEEKLY_PROGRESS_REPORT'
        );
        const dispatch = await dispatchN8nWebhook({
          userId: student.id,
          workflowType: 'WEEKLY_PROGRESS_REPORT',
          payload,
        });
        reports.push({
          studentId: student.id,
          email: student.email,
          report: payload,
          delivery: dispatch,
        });
      }

      res.json({
        success: true,
        data: {
          generatedCount: reports.length,
          reports,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

// Authenticated student/admin routes
router.get('/logs', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const where = req.user!.role === 'ADMIN' ? {} : { userId: req.user!.id };
    const logs = await prisma.automationLog.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    res.json({
      success: true,
      data: {
        configured: env.isN8nConfigured,
        logs,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/trigger',
  requireAuth,
  validateBody(n8nTriggerSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { workflowType } = req.body;
      const payload = await buildStudentWorkflowPayload(req.user!.id, workflowType);
      const delivery = await dispatchN8nWebhook({
        userId: req.user!.id,
        workflowType,
        payload,
      });

      res.status(delivery.delivered ? 200 : 202).json({
        success: true,
        data: {
          delivery,
          payload,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
