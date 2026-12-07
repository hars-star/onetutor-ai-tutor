import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { validateBody } from '../middleware/validate';
import { updateProfileSchema } from '../utils/validation';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        createdAt: true,
        profile: true,
      },
    });

    res.json({ success: true, data: { user } });
  } catch (err) {
    next(err);
  }
});

router.put(
  '/',
  validateBody(updateProfileSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        fullName,
        grade,
        preferredLanguage,
        subjectPreferences,
        learningGoals,
        dailyQuestionGoal,
      } = req.body;

      if (fullName) {
        await prisma.user.update({
          where: { id: req.user!.id },
          data: { fullName },
        });
      }

      const profile = await prisma.studentProfile.upsert({
        where: { userId: req.user!.id },
        create: {
          userId: req.user!.id,
          grade: grade ?? 'Grade 8',
          preferredLanguage: preferredLanguage ?? 'ENGLISH',
          subjectPreferences: subjectPreferences ?? ['mathematics', 'science'],
          learningGoals:
            learningGoals ?? 'Build strong conceptual understanding and master practice problems',
          dailyQuestionGoal: dailyQuestionGoal ?? 10,
        },
        update: {
          ...(grade !== undefined ? { grade } : {}),
          ...(preferredLanguage !== undefined ? { preferredLanguage } : {}),
          ...(subjectPreferences !== undefined ? { subjectPreferences } : {}),
          ...(learningGoals !== undefined ? { learningGoals } : {}),
          ...(dailyQuestionGoal !== undefined ? { dailyQuestionGoal } : {}),
        },
      });

      const user = await prisma.user.findUnique({
        where: { id: req.user!.id },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          profile: true,
        },
      });

      res.json({ success: true, data: { user, profile } });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
