import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { requireAuth, requireRole } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { adminUpdateUserSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';

const router = Router();

router.use(requireAuth, requireRole('ADMIN'));

router.get('/analytics', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatencyMs = Date.now() - dbStart;

    const [
      totalUsers,
      totalStudents,
      activeStudents,
      totalConversations,
      totalMessages,
      totalQuizzes,
      attempts,
      subjects,
      recentAttempts,
      dailyActivities,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'STUDENT', isActive: true } }),
      prisma.conversation.count(),
      prisma.message.count(),
      prisma.quiz.count(),
      prisma.quizAttempt.findMany({
        where: { completedAt: { not: null } },
        select: { percentage: true },
      }),
      prisma.subject.findMany({
        orderBy: { orderIndex: 'asc' },
        include: {
          _count: { select: { topics: true, quizzes: true, conversations: true } },
          learningProgress: {
            select: { masteryScore: true, needsRevision: true, questionsAnswered: true },
          },
        },
      }),
      prisma.quizAttempt.findMany({
        where: { completedAt: { not: null } },
        orderBy: { completedAt: 'desc' },
        take: 12,
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          quiz: {
            include: {
              subject: { select: { name: true } },
              topic: { select: { title: true } },
            },
          },
        },
      }),
      prisma.dailyActivity.findMany({
        orderBy: { activityDate: 'desc' },
        take: 100,
      }),
    ]);

    const avgQuizScore =
      attempts.length > 0
        ? Math.round(
            (attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length) * 10
          ) / 10
        : 0;

    const subjectStats = subjects.map((sub) => {
      const progs = sub.learningProgress;
      const avgMastery =
        progs.length > 0
          ? Math.round((progs.reduce((s, p) => s + p.masteryScore, 0) / progs.length) * 10) / 10
          : 0;
      const weakFlags = progs.filter((p) => p.needsRevision).length;
      return {
        subjectId: sub.id,
        name: sub.name,
        color: sub.color,
        topicsCount: sub._count.topics,
        quizzesCount: sub._count.quizzes,
        conversationsCount: sub._count.conversations,
        averageMastery: avgMastery,
        weakFlags,
      };
    });

    const dailyMap = new Map<
      string,
      { date: string; tutorMessages: number; questionsAnswered: number; quizzesCompleted: number }
    >();
    for (const act of dailyActivities) {
      const existing = dailyMap.get(act.activityDate) ?? {
        date: act.activityDate,
        tutorMessages: 0,
        questionsAnswered: 0,
        quizzesCompleted: 0,
      };
      existing.tutorMessages += act.tutorMessages;
      existing.questionsAnswered += act.questionsAnswered;
      existing.quizzesCompleted += act.quizzesCompleted;
      dailyMap.set(act.activityDate, existing);
    }

    const dailyUsage = Array.from(dailyMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);

    const mem = process.memoryUsage();

    res.json({
      success: true,
      data: {
        totals: {
          totalUsers,
          totalStudents,
          activeStudents,
          totalConversations,
          totalMessages,
          totalQuizzes,
          totalAttempts: attempts.length,
          averageQuizScore: avgQuizScore,
        },
        subjectStats,
        dailyUsage,
        recentActivity: recentAttempts.map((a) => ({
          attemptId: a.id,
          studentName: a.user.fullName,
          studentEmail: a.user.email,
          subject: a.quiz.subject.name,
          topic: a.quiz.topic.title,
          percentage: a.percentage,
          difficulty: a.difficultyAtStart,
          completedAt: a.completedAt,
        })),
        systemHealth: {
          status: 'healthy',
          uptimeSeconds: Math.floor(process.uptime()),
          dbConnected: true,
          dbLatencyMs,
          memoryRssMb: Math.round(mem.rss / 1024 / 1024),
          heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
          aiProvider: env.isGeminiConfigured ? 'google-gemini' : 'adaptive-fallback',
          geminiModel: env.GEMINI_MODEL,
          nodeVersion: process.version,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/users', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        isActive: true,
        lastActiveAt: true,
        createdAt: true,
        profile: {
          select: {
            grade: true,
            preferredLanguage: true,
            currentStreak: true,
            subjectPreferences: true,
          },
        },
        _count: {
          select: {
            conversations: true,
            quizAttempts: true,
          },
        },
        learningProgress: {
          select: {
            masteryScore: true,
            status: true,
          },
        },
      },
    });

    const formatted = users.map((u) => {
      const avgMastery =
        u.learningProgress.length > 0
          ? Math.round(
              (u.learningProgress.reduce((s, p) => s + p.masteryScore, 0) /
                u.learningProgress.length) *
                10
            ) / 10
          : 0;
      const masteredCount = u.learningProgress.filter((p) => p.status === 'MASTERED').length;

      return {
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        role: u.role,
        isActive: u.isActive,
        lastActiveAt: u.lastActiveAt,
        createdAt: u.createdAt,
        profile: u.profile,
        conversationsCount: u._count.conversations,
        quizAttemptsCount: u._count.quizAttempts,
        averageMastery: avgMastery,
        masteredCount,
      };
    });

    res.json({ success: true, data: { users: formatted } });
  } catch (err) {
    next(err);
  }
});

router.patch(
  '/users/:id',
  validateBody(adminUpdateUserSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const targetId = String(req.params.id);
      const { isActive, role } = req.body;

      if (targetId === req.user!.id && (isActive === false || role === 'STUDENT')) {
        throw new AppError(
          400,
          'Administrators cannot deactivate or demote their own active account',
          'SELF_MODIFICATION_BLOCKED'
        );
      }

      const existing = await prisma.user.findUnique({ where: { id: targetId } });
      if (!existing) {
        throw new AppError(404, 'User not found', 'NOT_FOUND');
      }

      const updated = await prisma.user.update({
        where: { id: targetId },
        data: {
          ...(isActive !== undefined ? { isActive } : {}),
          ...(role !== undefined ? { role } : {}),
          ...(isActive === false || role !== undefined
            ? { tokenVersion: { increment: 1 } }
            : {}),
        },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          isActive: true,
          lastActiveAt: true,
        },
      });

      res.json({ success: true, data: { user: updated } });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
