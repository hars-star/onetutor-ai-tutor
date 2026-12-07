import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { getAdaptiveRecommendations, todayDateKey } from '../services/adaptive.service';

const router = Router();

router.use(requireAuth);

router.get('/overview', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const todayKey = todayDateKey();

    const [profile, progresses, subjects, attempts, activities, recommendations] =
      await Promise.all([
        prisma.studentProfile.findUnique({ where: { userId } }),
        prisma.learningProgress.findMany({
          where: { userId },
          include: {
            subject: { select: { id: true, name: true, slug: true, color: true } },
            topic: { select: { id: true, title: true, slug: true, difficulty: true } },
          },
          orderBy: { updatedAt: 'desc' },
        }),
        prisma.subject.findMany({
          orderBy: { orderIndex: 'asc' },
          include: { _count: { select: { topics: true } } },
        }),
        prisma.quizAttempt.findMany({
          where: { userId, completedAt: { not: null } },
          include: {
            quiz: {
              include: {
                subject: { select: { id: true, name: true, color: true } },
                topic: { select: { id: true, title: true } },
              },
            },
          },
          orderBy: { completedAt: 'asc' },
          take: 30,
        }),
        prisma.dailyActivity.findMany({
          where: { userId },
          orderBy: { activityDate: 'desc' },
          take: 14,
        }),
        getAdaptiveRecommendations(userId),
      ]);

    const totalQuestionsAnswered = progresses.reduce((s, p) => s + p.questionsAnswered, 0);
    const totalCorrect = progresses.reduce((s, p) => s + p.correctAnswers, 0);
    const overallAccuracy =
      totalQuestionsAnswered > 0
        ? Math.round((totalCorrect / totalQuestionsAnswered) * 1000) / 10
        : 0;

    const topicsMastered = progresses.filter((p) => p.status === 'MASTERED').length;
    const topicsNeedingRevision = progresses.filter((p) => p.needsRevision).length;
    const topicsInProgress = progresses.filter((p) => p.status === 'IN_PROGRESS').length;

    const overallMastery =
      progresses.length > 0
        ? Math.round(
            (progresses.reduce((s, p) => s + p.masteryScore, 0) / progresses.length) * 10
          ) / 10
        : 0;

    const subjectAnalytics = subjects.map((sub) => {
      const subProg = progresses.filter((p) => p.subjectId === sub.id);
      const qCount = subProg.reduce((s, p) => s + p.questionsAnswered, 0);
      const cCount = subProg.reduce((s, p) => s + p.correctAnswers, 0);
      const avgMastery =
        subProg.length > 0
          ? Math.round((subProg.reduce((s, p) => s + p.masteryScore, 0) / subProg.length) * 10) /
            10
          : 0;

      return {
        subjectId: sub.id,
        subjectName: sub.name,
        slug: sub.slug,
        color: sub.color,
        totalTopics: sub._count.topics,
        studiedTopics: subProg.length,
        masteredTopics: subProg.filter((p) => p.status === 'MASTERED').length,
        averageMastery: avgMastery,
        accuracy: qCount > 0 ? Math.round((cCount / qCount) * 1000) / 10 : 0,
      };
    });

    const todayActivity = activities.find((a) => a.activityDate === todayKey) ?? {
      activityDate: todayKey,
      questionsAnswered: 0,
      tutorMessages: 0,
      quizzesCompleted: 0,
    };

    const scoreHistory = attempts.map((a) => ({
      attemptId: a.id,
      date: a.completedAt,
      quizTitle: a.quiz.title,
      topicTitle: a.quiz.topic.title,
      subjectName: a.quiz.subject.name,
      percentage: a.percentage,
      difficulty: a.difficultyAtStart,
    }));

    res.json({
      success: true,
      data: {
        profile,
        todayActivity,
        summary: {
          overallMastery,
          overallAccuracy,
          totalQuestionsAnswered,
          totalCorrect,
          topicsMastered,
          topicsNeedingRevision,
          topicsInProgress,
          quizzesCompleted: attempts.length,
          currentStreak: profile?.currentStreak ?? 0,
          longestStreak: profile?.longestStreak ?? 0,
        },
        subjectAnalytics,
        scoreHistory,
        dailyTrend: [...activities].reverse(),
        topicProgress: progresses,
        recommendations,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.get('/report', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.id;
    const [user, progresses, attempts, studyPlans] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          fullName: true,
          email: true,
          profile: true,
        },
      }),
      prisma.learningProgress.findMany({
        where: { userId },
        include: { subject: true, topic: true },
        orderBy: { masteryScore: 'desc' },
      }),
      prisma.quizAttempt.findMany({
        where: { userId, completedAt: { not: null } },
        include: { quiz: { include: { subject: true, topic: true } } },
        orderBy: { completedAt: 'desc' },
        take: 15,
      }),
      prisma.studyPlan.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 15,
      }),
    ]);

    res.json({
      success: true,
      data: {
        generatedAt: new Date().toISOString(),
        learner: user,
        masteredTopics: progresses.filter((p) => p.status === 'MASTERED'),
        revisionTopics: progresses.filter((p) => p.needsRevision),
        allProgress: progresses,
        recentAssessments: attempts,
        studyPlans,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
