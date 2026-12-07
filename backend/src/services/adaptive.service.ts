import { Difficulty, MasteryStatus, PlanPriority, StudyPlanType } from '@prisma/client';
import { prisma } from '../lib/prisma';

const DIFFICULTY_WEIGHT: Record<Difficulty, number> = {
  FOUNDATIONAL: 0.9,
  INTERMEDIATE: 1.0,
  ADVANCED: 1.12,
};

export function todayDateKey(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function computeMasteryScore(params: {
  correctAnswers: number;
  questionsAnswered: number;
  lastQuizScore: number | null;
  quizzesTaken: number;
  repeatedMistakes: number;
  difficulty: Difficulty;
}): number {
  if (params.questionsAnswered === 0 && params.quizzesTaken === 0) {
    return 0;
  }

  const accuracyRatio =
    params.questionsAnswered > 0 ? params.correctAnswers / params.questionsAnswered : 0;
  const weightedAccuracy = Math.min(100, accuracyRatio * 100 * DIFFICULTY_WEIGHT[params.difficulty]);
  const recentScore = params.lastQuizScore ?? weightedAccuracy;
  const consistencyBonus = params.quizzesTaken >= 2 && params.repeatedMistakes === 0 ? 8 : 0;
  const mistakePenalty = Math.min(24, params.repeatedMistakes * 5);

  const raw = weightedAccuracy * 0.45 + recentScore * 0.5 + consistencyBonus - mistakePenalty;
  return Math.max(0, Math.min(100, Math.round(raw * 10) / 10));
}

export function determineMasteryStatus(params: {
  masteryScore: number;
  quizzesTaken: number;
  repeatedMistakes: number;
  questionsAnswered: number;
}): { status: MasteryStatus; needsRevision: boolean } {
  if (params.questionsAnswered === 0 && params.quizzesTaken === 0) {
    return { status: 'NOT_STARTED', needsRevision: false };
  }

  if (params.masteryScore >= 80 && params.quizzesTaken >= 1 && params.repeatedMistakes <= 1) {
    return { status: 'MASTERED', needsRevision: false };
  }

  if (params.masteryScore < 60 || params.repeatedMistakes >= 2) {
    return { status: 'NEEDS_REVISION', needsRevision: true };
  }

  return { status: 'IN_PROGRESS', needsRevision: false };
}

export function recommendNextDifficulty(params: {
  currentDifficulty: Difficulty;
  quizPercentage: number;
  masteryScore: number;
  repeatedMistakes: number;
}): Difficulty {
  if (params.quizPercentage >= 80 && params.masteryScore >= 78 && params.repeatedMistakes === 0) {
    if (params.currentDifficulty === 'FOUNDATIONAL') return 'INTERMEDIATE';
    if (params.currentDifficulty === 'INTERMEDIATE') return 'ADVANCED';
    return 'ADVANCED';
  }

  if (params.quizPercentage < 50 || params.repeatedMistakes >= 2) {
    if (params.currentDifficulty === 'ADVANCED') return 'INTERMEDIATE';
    if (params.currentDifficulty === 'INTERMEDIATE') return 'FOUNDATIONAL';
    return 'FOUNDATIONAL';
  }

  return params.currentDifficulty;
}

export async function recordDailyStudyActivity(params: {
  userId: string;
  questionsAnsweredDelta?: number;
  tutorMessagesDelta?: number;
  quizzesCompletedDelta?: number;
}): Promise<void> {
  const dateKey = todayDateKey();
  const qDelta = params.questionsAnsweredDelta ?? 0;
  const tDelta = params.tutorMessagesDelta ?? 0;
  const quizDelta = params.quizzesCompletedDelta ?? 0;

  await prisma.dailyActivity.upsert({
    where: {
      userId_activityDate: {
        userId: params.userId,
        activityDate: dateKey,
      },
    },
    create: {
      userId: params.userId,
      activityDate: dateKey,
      questionsAnswered: qDelta,
      tutorMessages: tDelta,
      quizzesCompleted: quizDelta,
    },
    update: {
      questionsAnswered: { increment: qDelta },
      tutorMessages: { increment: tDelta },
      quizzesCompleted: { increment: quizDelta },
    },
  });

  await prisma.user.update({
    where: { id: params.userId },
    data: { lastActiveAt: new Date() },
  });

  // Update learning streak ONLY on genuine study actions (quiz or tutor interaction)
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: params.userId },
  });

  if (!profile) return;

  const today = new Date(dateKey + 'T00:00:00.000Z');
  const lastDateKey = profile.lastStudyDate ? todayDateKey(profile.lastStudyDate) : null;

  if (lastDateKey === dateKey) {
    return;
  }

  let newStreak = 1;
  if (lastDateKey) {
    const yesterday = new Date(today);
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    if (lastDateKey === todayDateKey(yesterday)) {
      newStreak = profile.currentStreak + 1;
    }
  }

  await prisma.studentProfile.update({
    where: { userId: params.userId },
    data: {
      currentStreak: newStreak,
      longestStreak: Math.max(profile.longestStreak, newStreak),
      lastStudyDate: today,
    },
  });
}

export async function updateLearningProgressFromQuiz(params: {
  userId: string;
  subjectId: string;
  topicId: string;
  difficulty: Difficulty;
  correctCount: number;
  totalQuestions: number;
  percentage: number;
}): Promise<{
  masteryScore: number;
  status: MasteryStatus;
  recommendedNextDifficulty: Difficulty;
  needsRevision: boolean;
}> {
  const existing = await prisma.learningProgress.findUnique({
    where: {
      userId_topicId: {
        userId: params.userId,
        topicId: params.topicId,
      },
    },
  });

  const wrongCount = Math.max(0, params.totalQuestions - params.correctCount);
  const previousWrong = existing?.incorrectAnswers ?? 0;
  const repeatedMistakes =
    wrongCount > 0 && previousWrong > 0
      ? (existing?.repeatedMistakes ?? 0) + 1
      : params.percentage >= 85
      ? Math.max(0, (existing?.repeatedMistakes ?? 0) - 1)
      : existing?.repeatedMistakes ?? 0;

  const questionsAnswered = (existing?.questionsAnswered ?? 0) + params.totalQuestions;
  const correctAnswers = (existing?.correctAnswers ?? 0) + params.correctCount;
  const incorrectAnswers = (existing?.incorrectAnswers ?? 0) + wrongCount;
  const quizzesTaken = (existing?.quizzesTaken ?? 0) + 1;

  const masteryScore = computeMasteryScore({
    correctAnswers,
    questionsAnswered,
    lastQuizScore: params.percentage,
    quizzesTaken,
    repeatedMistakes,
    difficulty: params.difficulty,
  });

  const { status, needsRevision } = determineMasteryStatus({
    masteryScore,
    quizzesTaken,
    repeatedMistakes,
    questionsAnswered,
  });

  const recommendedNextDifficulty = recommendNextDifficulty({
    currentDifficulty: params.difficulty,
    quizPercentage: params.percentage,
    masteryScore,
    repeatedMistakes,
  });

  await prisma.learningProgress.upsert({
    where: {
      userId_topicId: {
        userId: params.userId,
        topicId: params.topicId,
      },
    },
    create: {
      userId: params.userId,
      subjectId: params.subjectId,
      topicId: params.topicId,
      masteryScore,
      status,
      questionsAnswered,
      correctAnswers,
      incorrectAnswers,
      repeatedMistakes,
      quizzesTaken,
      lastQuizScore: params.percentage,
      currentDifficulty: recommendedNextDifficulty,
      needsRevision,
      lastStudiedAt: new Date(),
    },
    update: {
      masteryScore,
      status,
      questionsAnswered,
      correctAnswers,
      incorrectAnswers,
      repeatedMistakes,
      quizzesTaken,
      lastQuizScore: params.percentage,
      currentDifficulty: recommendedNextDifficulty,
      needsRevision,
      lastStudiedAt: new Date(),
    },
  });

  // Automatically create or refresh remediation study plan if learner needs revision
  if (needsRevision) {
    const topic = await prisma.topic.findUnique({
      where: { id: params.topicId },
      include: { subject: true },
    });

    if (topic) {
      const existingPlan = await prisma.studyPlan.findFirst({
        where: {
          userId: params.userId,
          topicId: params.topicId,
          isCompleted: false,
          planType: StudyPlanType.WEAK_TOPIC_REMEDIATION,
        },
      });

      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 2);

      if (!existingPlan) {
        await prisma.studyPlan.create({
          data: {
            userId: params.userId,
            subjectId: params.subjectId,
            topicId: params.topicId,
            title: `Revisit & Master: ${topic.title}`,
            description: `Score was ${Math.round(params.percentage)}% on ${topic.subject.name}. Review core ideas with your AI Tutor and retake a ${recommendedNextDifficulty.toLowerCase()} check quiz.`,
            planType: StudyPlanType.WEAK_TOPIC_REMEDIATION,
            priority: PlanPriority.HIGH,
            targetDate,
          },
        });
      }
    }
  } else if (status === 'MASTERED') {
    await prisma.studyPlan.updateMany({
      where: {
        userId: params.userId,
        topicId: params.topicId,
        isCompleted: false,
      },
      data: {
        isCompleted: true,
        completedAt: new Date(),
      },
    });
  }

  return {
    masteryScore,
    status,
    recommendedNextDifficulty,
    needsRevision,
  };
}

export async function getAdaptiveRecommendations(userId: string) {
  const [profile, progresses, allTopics, recentAttempts] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { userId } }),
    prisma.learningProgress.findMany({
      where: { userId },
      include: { topic: true, subject: true },
      orderBy: { masteryScore: 'asc' },
    }),
    prisma.topic.findMany({
      include: { subject: true },
      orderBy: [{ subject: { orderIndex: 'asc' } }, { orderIndex: 'asc' }],
    }),
    prisma.quizAttempt.findMany({
      where: { userId, completedAt: { not: null } },
      include: { quiz: { include: { topic: true, subject: true } } },
      orderBy: { completedAt: 'desc' },
      take: 10,
    }),
  ]);

  const progressByTopic = new Map(progresses.map((p) => [p.topicId, p]));
  const weakTopics = progresses.filter((p) => p.needsRevision || p.masteryScore < 60);
  const masteredTopicIds = new Set(
    progresses.filter((p) => p.status === 'MASTERED').map((p) => p.topicId)
  );

  const preferredSlugs = new Set(profile?.subjectPreferences ?? []);
  const unstartedOrInProgress = allTopics.filter((t) => {
    const prog = progressByTopic.get(t.id);
    return !prog || prog.status !== 'MASTERED';
  });

  // Prioritize preferred subjects and topics whose prerequisites are satisfied
  unstartedOrInProgress.sort((a, b) => {
    const aWeak = progressByTopic.get(a.id)?.needsRevision ? 0 : 1;
    const bWeak = progressByTopic.get(b.id)?.needsRevision ? 0 : 1;
    if (aWeak !== bWeak) return aWeak - bWeak;

    const aPref = preferredSlugs.has(a.subject.slug) ? 0 : 1;
    const bPref = preferredSlugs.has(b.subject.slug) ? 0 : 1;
    if (aPref !== bPref) return aPref - bPref;

    const aPrereqsMet = a.prerequisiteIds.every((id) => masteredTopicIds.has(id)) ? 0 : 1;
    const bPrereqsMet = b.prerequisiteIds.every((id) => masteredTopicIds.has(id)) ? 0 : 1;
    if (aPrereqsMet !== bPrereqsMet) return aPrereqsMet - bPrereqsMet;

    return a.orderIndex - b.orderIndex;
  });

  const nextLesson = unstartedOrInProgress[0] ?? null;

  const improvementDelta = (() => {
    if (recentAttempts.length < 2) return 0;
    const latest = recentAttempts[0].percentage;
    const oldest = recentAttempts[recentAttempts.length - 1].percentage;
    return Math.round((latest - oldest) * 10) / 10;
  })();

  return {
    weakTopics: weakTopics.map((w) => ({
      topicId: w.topicId,
      topicTitle: w.topic.title,
      subjectId: w.subjectId,
      subjectName: w.subject.name,
      masteryScore: w.masteryScore,
      repeatedMistakes: w.repeatedMistakes,
      recommendedDifficulty: w.currentDifficulty,
    })),
    nextLesson: nextLesson
      ? {
          topicId: nextLesson.id,
          topicTitle: nextLesson.title,
          subjectId: nextLesson.subjectId,
          subjectName: nextLesson.subject.name,
          difficulty: progressByTopic.get(nextLesson.id)?.currentDifficulty ?? nextLesson.difficulty,
          reason: progressByTopic.get(nextLesson.id)?.needsRevision
            ? 'Recommended for immediate revision based on recent quiz gaps'
            : 'Next logical step in your personalized subject path',
        }
      : null,
    improvementDelta,
  };
}
