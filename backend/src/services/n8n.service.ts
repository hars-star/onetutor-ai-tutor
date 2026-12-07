import { AutomationStatus } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { getAdaptiveRecommendations, todayDateKey } from './adaptive.service';

export type WorkflowType =
  | 'DAILY_STUDY_REMINDER'
  | 'WEEKLY_PROGRESS_REPORT'
  | 'WEAK_TOPIC_REVISION_REMINDER'
  | 'QUIZ_COMPLETION_NOTIFICATION'
  | 'STUDY_PLAN_AUTOMATION';

export interface WebhookDispatchResult {
  logId: string;
  workflowType: WorkflowType;
  status: AutomationStatus;
  httpStatus: number | null;
  errorMessage: string | null;
  targetUrl: string;
  delivered: boolean;
}

const TIMEOUT_MS = 8000;
const MAX_RETRIES = 2;

export async function dispatchN8nWebhook(params: {
  userId: string;
  workflowType: WorkflowType;
  payload: Record<string, unknown>;
}): Promise<WebhookDispatchResult> {
  if (!env.isN8nConfigured) {
    const log = await prisma.automationLog.create({
      data: {
        userId: params.userId,
        workflowType: params.workflowType,
        targetUrl: 'not-configured',
        status: 'NOT_CONFIGURED',
        errorMessage:
          'N8N_WEBHOOK_URL is not configured. Configure a valid n8n webhook URL in backend/.env to deliver live workflows.',
        payload: params.payload as object,
      },
    });

    return {
      logId: log.id,
      workflowType: params.workflowType,
      status: 'NOT_CONFIGURED',
      httpStatus: null,
      errorMessage: log.errorMessage,
      targetUrl: log.targetUrl,
      delivered: false,
    };
  }

  let httpStatus: number | null = null;
  let errorMessage: string | null = null;
  let delivered = false;

  const envelope = {
    source: 'onetutor-ai-platform',
    event: params.workflowType,
    timestamp: new Date().toISOString(),
    data: params.payload,
  };

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (env.N8N_WEBHOOK_SECRET) {
        headers['X-OneTutor-Webhook-Secret'] = env.N8N_WEBHOOK_SECRET;
      }

      const res = await fetch(env.N8N_WEBHOOK_URL, {
        method: 'POST',
        headers,
        body: JSON.stringify(envelope),
        signal: controller.signal,
      });

      clearTimeout(timer);
      httpStatus = res.status;

      if (res.ok) {
        delivered = true;
        errorMessage = null;
        break;
      }

      errorMessage = `n8n webhook returned HTTP ${res.status}`;
      if (res.status < 500 && res.status !== 429) {
        break;
      }
    } catch (err) {
      clearTimeout(timer);
      errorMessage = err instanceof Error ? err.message : 'Network error contacting n8n';
    }

    if (attempt < MAX_RETRIES) {
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
    }
  }

  const status: AutomationStatus = delivered ? 'DELIVERED' : 'FAILED';
  const log = await prisma.automationLog.create({
    data: {
      userId: params.userId,
      workflowType: params.workflowType,
      targetUrl: env.N8N_WEBHOOK_URL,
      status,
      httpStatus,
      errorMessage,
      payload: envelope as object,
    },
  });

  return {
    logId: log.id,
    workflowType: params.workflowType,
    status,
    httpStatus,
    errorMessage,
    targetUrl: env.N8N_WEBHOOK_URL,
    delivered,
  };
}

export async function buildStudentWorkflowPayload(
  userId: string,
  workflowType: Exclude<WorkflowType, 'QUIZ_COMPLETION_NOTIFICATION'>
): Promise<Record<string, unknown>> {
  const [user, profile, todayAct, recommendations, plans] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, fullName: true },
    }),
    prisma.studentProfile.findUnique({ where: { userId } }),
    prisma.dailyActivity.findUnique({
      where: { userId_activityDate: { userId, activityDate: todayDateKey() } },
    }),
    getAdaptiveRecommendations(userId),
    prisma.studyPlan.findMany({
      where: { userId, isCompleted: false },
      take: 5,
      orderBy: { priority: 'asc' },
    }),
  ]);

  const base = {
    studentId: user?.id,
    studentName: user?.fullName,
    studentEmail: user?.email,
    grade: profile?.grade ?? 'Grade 8',
    preferredLanguage: profile?.preferredLanguage ?? 'ENGLISH',
    currentStreak: profile?.currentStreak ?? 0,
  };

  if (workflowType === 'DAILY_STUDY_REMINDER') {
    const dailyGoal = profile?.dailyQuestionGoal ?? 10;
    const done = todayAct?.questionsAnswered ?? 0;
    return {
      ...base,
      dailyQuestionGoal: dailyGoal,
      questionsCompletedToday: done,
      remainingQuestions: Math.max(0, dailyGoal - done),
      recommendedNextLesson: recommendations.nextLesson,
    };
  }

  if (workflowType === 'WEAK_TOPIC_REVISION_REMINDER') {
    return {
      ...base,
      weakTopicsCount: recommendations.weakTopics.length,
      weakTopics: recommendations.weakTopics,
    };
  }

  if (workflowType === 'STUDY_PLAN_AUTOMATION') {
    return {
      ...base,
      pendingStudyPlans: plans.map((p) => ({
        id: p.id,
        title: p.title,
        priority: p.priority,
        planType: p.planType,
        targetDate: p.targetDate,
      })),
    };
  }

  // WEEKLY_PROGRESS_REPORT
  const progresses = await prisma.learningProgress.findMany({
    where: { userId },
    include: { subject: true, topic: true },
  });
  const totalQ = progresses.reduce((s, p) => s + p.questionsAnswered, 0);
  const totalC = progresses.reduce((s, p) => s + p.correctAnswers, 0);

  return {
    ...base,
    overallAccuracy: totalQ > 0 ? Math.round((totalC / totalQ) * 1000) / 10 : 0,
    topicsMastered: progresses.filter((p) => p.status === 'MASTERED').length,
    topicsNeedingRevision: recommendations.weakTopics.length,
    improvementDelta: recommendations.improvementDelta,
    weakTopics: recommendations.weakTopics,
  };
}
