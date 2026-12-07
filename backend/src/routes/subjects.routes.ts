import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const subjects = await prisma.subject.findMany({
      orderBy: { orderIndex: 'asc' },
      include: {
        topics: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    res.json({ success: true, data: { subjects } });
  } catch (err) {
    next(err);
  }
});

router.get('/learning-paths', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [subjects, progresses] = await Promise.all([
      prisma.subject.findMany({
        orderBy: { orderIndex: 'asc' },
        include: {
          topics: {
            orderBy: { orderIndex: 'asc' },
          },
        },
      }),
      prisma.learningProgress.findMany({
        where: { userId: req.user!.id },
      }),
    ]);

    const progressMap = new Map(progresses.map((p) => [p.topicId, p]));

    const paths = subjects.map((subject) => {
      const topics = subject.topics.map((topic) => {
        const prog = progressMap.get(topic.id);
        return {
          ...topic,
          progress: prog ?? {
            masteryScore: 0,
            status: 'NOT_STARTED',
            questionsAnswered: 0,
            correctAnswers: 0,
            incorrectAnswers: 0,
            repeatedMistakes: 0,
            quizzesTaken: 0,
            currentDifficulty: topic.difficulty,
            needsRevision: false,
          },
        };
      });

      const masteredCount = topics.filter((t) => t.progress.status === 'MASTERED').length;
      const avgMastery =
        topics.length > 0
          ? Math.round(
              (topics.reduce((sum, t) => sum + t.progress.masteryScore, 0) / topics.length) * 10
            ) / 10
          : 0;

      return {
        id: subject.id,
        slug: subject.slug,
        name: subject.name,
        description: subject.description,
        icon: subject.icon,
        color: subject.color,
        masteredCount,
        totalTopics: topics.length,
        averageMastery: avgMastery,
        topics,
      };
    });

    res.json({ success: true, data: { paths } });
  } catch (err) {
    next(err);
  }
});

export default router;
