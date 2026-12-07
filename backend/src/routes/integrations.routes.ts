import { Router, Request, Response, NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import {
  createApprovalTaskSchema,
  decideApprovalTaskSchema,
} from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import { generateAdaptiveStudyPlansForUser } from '../services/studyPlan.service';
import {
  buildStudentWorkflowPayload,
  dispatchN8nWebhook,
} from '../services/n8n.service';

const router = Router();

router.use(requireAuth);

router.get('/status', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [resourceCount, automationDelivered, automationTotal, pendingApprovals] =
      await Promise.all([
        prisma.learningResource.count({ where: { userId: req.user!.id } }),
        prisma.automationLog.count({
          where: { userId: req.user!.id, status: 'DELIVERED' },
        }),
        prisma.automationLog.count({ where: { userId: req.user!.id } }),
        prisma.agentApprovalTask.count({ where: { status: 'PENDING' } }),
      ]);

    const keployDir = path.resolve(__dirname, '../../keploy/test-set-0');
    const keployTestCount = fs.existsSync(keployDir)
      ? fs.readdirSync(keployDir).filter((f) => f.endsWith('.yaml')).length
      : 0;

    res.json({
      success: true,
      data: {
        integrations: [
          {
            id: 'google-gemini',
            name: 'Google Gemini AI',
            category: 'Core AI Tutor & Assessment Engine',
            configured: env.isGeminiConfigured,
            status: env.isGeminiConfigured ? 'ACTIVE' : 'FALLBACK_MODE',
            details: env.isGeminiConfigured
              ? `Connected to ${env.GEMINI_MODEL}`
              : 'GEMINI_API_KEY not set; using local adaptive pedagogical engine.',
          },
          {
            id: 'olostep',
            name: 'Olostep Web Research',
            category: 'Grounded Learning Material Retrieval',
            configured: env.isOlostepConfigured,
            status: env.isOlostepConfigured ? 'ACTIVE' : 'NOT_CONFIGURED',
            details: env.isOlostepConfigured
              ? `Connected to ${env.OLOSTEP_BASE_URL} (${resourceCount} saved references)`
              : 'Set OLOSTEP_API_KEY in backend/.env to search & extract permitted educational sources.',
          },
          {
            id: 'n8n',
            name: 'n8n Learning Automation',
            category: 'Study Reminders & Weekly Reports',
            configured: env.isN8nConfigured,
            status: env.isN8nConfigured ? 'ACTIVE' : 'NOT_CONFIGURED',
            details: env.isN8nConfigured
              ? `Webhook configured (${automationDelivered}/${automationTotal} deliveries succeeded)`
              : 'Set N8N_WEBHOOK_URL in backend/.env to trigger live reminder and report workflows.',
          },
          {
            id: 'keploy',
            name: 'Keploy Automated Testing',
            category: 'API Contract & Regression Verification',
            configured: keployTestCount > 0,
            status: keployTestCount > 0 ? 'READY' : 'NOT_CONFIGURED',
            details: `${keployTestCount} Keploy v2 HTTP YAML test cases configured in backend/keploy (run: npm run test:keploy).`,
          },
          {
            id: 'bitsbee-ops',
            name: 'Bitsbee Ops Supervision',
            category: 'Optional Human-Supervised Agent Approvals',
            configured: env.isBitsbeeConfigured,
            status: env.isBitsbeeConfigured ? 'WORKSPACE_LINKED' : 'OPTIONAL_LOCAL_QUEUE',
            details: env.isBitsbeeConfigured
              ? `Workspace linked (${env.BITSBEE_OPS_WORKSPACE_URL}); ${pendingApprovals} pending local approvals.`
              : `No public Bitsbee Ops REST API exists; running local human-in-the-loop approval queue (${pendingApprovals} pending).`,
          },
          {
            id: 'xyz-domain',
            name: '.xyz Custom Domain & HTTPS',
            category: 'Production Launch Readiness',
            configured: env.isCustomDomainConfigured,
            status: env.isCustomDomainConfigured ? 'CONFIGURED' : 'DEPLOYMENT_READY',
            details: env.isCustomDomainConfigured
              ? `Configured for ${env.APP_DOMAIN}`
              : 'Deployment configs ready (deploy/Caddyfile.xyz & deploy/nginx-xyz.conf). No .xyz domain claimed yet.',
          },
        ],
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/approvals', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const where =
      req.user!.role === 'ADMIN' ? {} : { requestedById: req.user!.id };

    const tasks = await prisma.agentApprovalTask.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        requestedBy: { select: { id: true, fullName: true, email: true } },
        reviewedBy: { select: { id: true, fullName: true, email: true } },
      },
      take: 30,
    });

    res.json({ success: true, data: { tasks } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/approvals',
  validateBody(createApprovalTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { actionType, title, summary, payload } = req.body;
      const task = await prisma.agentApprovalTask.create({
        data: {
          requestedById: req.user!.id,
          actionType,
          title,
          summary,
          payload: (payload ?? {}) as object,
        },
        include: {
          requestedBy: { select: { id: true, fullName: true, email: true } },
        },
      });

      res.status(201).json({ success: true, data: { task } });
    } catch (err) {
      next(err);
    }
  }
);

router.patch(
  '/approvals/:id',
  validateBody(decideApprovalTaskSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const existing = await prisma.agentApprovalTask.findUnique({
        where: { id: String(req.params.id) },
      });

      if (!existing) {
        throw new AppError(404, 'Approval task not found', 'NOT_FOUND');
      }

      if (
        req.user!.role !== 'ADMIN' &&
        existing.requestedById !== req.user!.id
      ) {
        throw new AppError(403, 'Not authorized to decide this approval task', 'FORBIDDEN');
      }

      const { decision } = req.body;
      const updated = await prisma.agentApprovalTask.update({
        where: { id: existing.id },
        data: {
          status: decision,
          reviewedById: req.user!.id,
          reviewedAt: new Date(),
        },
        include: {
          requestedBy: { select: { id: true, fullName: true, email: true } },
          reviewedBy: { select: { id: true, fullName: true, email: true } },
        },
      });

      let executionNote = 'Decision recorded.';
      if (decision === 'APPROVED') {
        if (existing.actionType === 'GENERATE_STUDY_PLAN') {
          await generateAdaptiveStudyPlansForUser(existing.requestedById);
          executionNote = 'Approved and generated adaptive study plan.';
        } else if (existing.actionType === 'DISPATCH_REVISION_REMINDER') {
          const payload = await buildStudentWorkflowPayload(
            existing.requestedById,
            'WEAK_TOPIC_REVISION_REMINDER'
          );
          const delivery = await dispatchN8nWebhook({
            userId: existing.requestedById,
            workflowType: 'WEAK_TOPIC_REVISION_REMINDER',
            payload,
          });
          executionNote = delivery.delivered
            ? 'Approved and delivered n8n revision reminder.'
            : `Approved; n8n delivery status: ${delivery.status}.`;
        }
      }

      res.json({
        success: true,
        data: {
          task: updated,
          executionNote,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
