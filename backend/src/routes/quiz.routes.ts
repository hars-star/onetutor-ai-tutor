import { Router, Request, Response, NextFunction } from 'express';
import { Difficulty } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { aiLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import { generateQuizSchema, submitQuizSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import { evaluateShortAnswer, generateQuizQuestions } from '../services/gemini.service';
import {
  recordDailyStudyActivity,
  updateLearningProgressFromQuiz,
} from '../services/adaptive.service';
import { env } from '../config/env';
import { dispatchN8nWebhook } from '../services/n8n.service';

const router = Router();

router.use(requireAuth);

router.post(
  '/generate',
  aiLimiter,
  validateBody(generateQuizSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { subjectId, topicId, difficulty, language, questionCount, includeShortAnswer } =
        req.body;

      const [subject, topic, profile, progress] = await Promise.all([
        prisma.subject.findUnique({ where: { id: subjectId } }),
        prisma.topic.findUnique({ where: { id: topicId } }),
        prisma.studentProfile.findUnique({ where: { userId: req.user!.id } }),
        prisma.learningProgress.findUnique({
          where: { userId_topicId: { userId: req.user!.id, topicId } },
        }),
      ]);

      if (!subject || !topic || topic.subjectId !== subject.id) {
        throw new AppError(404, 'Subject or topic not found', 'NOT_FOUND');
      }

      const resolvedDifficulty: Difficulty =
        difficulty === 'ADAPTIVE'
          ? progress?.currentDifficulty ?? topic.difficulty
          : difficulty;

      const weakConcepts =
        progress && progress.needsRevision ? topic.keyConcepts.slice(0, 2) : [];

      const { questions, aiProvider } = await generateQuizQuestions({
        subjectName: subject.name,
        topicTitle: topic.title,
        keyConcepts: topic.keyConcepts,
        grade: profile?.grade ?? topic.gradeLevel,
        difficulty: resolvedDifficulty,
        language,
        questionCount,
        includeShortAnswer,
        weakConcepts,
      });

      const quiz = await prisma.quiz.create({
        data: {
          userId: req.user!.id,
          subjectId: subject.id,
          topicId: topic.id,
          title: `${topic.title} — ${resolvedDifficulty} Assessment`,
          difficulty: resolvedDifficulty,
          language,
          grade: profile?.grade ?? topic.gradeLevel,
          isAdaptive: difficulty === 'ADAPTIVE',
          generatedByAi: true,
          questions: {
            create: questions.map((q, idx) => ({
              questionType: q.questionType,
              prompt: q.prompt,
              options: q.options ?? undefined,
              correctAnswer: q.correctAnswer,
              acceptableKeywords: q.acceptableKeywords,
              explanation: q.explanation,
              conceptTag: q.conceptTag,
              difficulty: q.difficulty,
              orderIndex: idx,
            })),
          },
        },
        include: {
          subject: true,
          topic: true,
          questions: {
            orderBy: { orderIndex: 'asc' },
            select: {
              id: true,
              questionType: true,
              prompt: true,
              options: true,
              conceptTag: true,
              difficulty: true,
              orderIndex: true,
            },
          },
        },
      });

      res.status(201).json({
        success: true,
        data: {
          quiz,
          aiProvider,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/history', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const attempts = await prisma.quizAttempt.findMany({
      where: { userId: req.user!.id, completedAt: { not: null } },
      orderBy: { completedAt: 'desc' },
      include: {
        quiz: {
          include: {
            subject: { select: { id: true, name: true, slug: true, color: true } },
            topic: { select: { id: true, title: true, slug: true } },
          },
        },
      },
      take: 30,
    });

    res.json({ success: true, data: { attempts } });
  } catch (err) {
    next(err);
  }
});

router.get('/attempt/:attemptId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const attempt = await prisma.quizAttempt.findFirst({
      where: { id: String(req.params.attemptId), userId: req.user!.id },
      include: {
        quiz: {
          include: {
            subject: true,
            topic: true,
          },
        },
        answers: {
          include: {
            question: true,
          },
          orderBy: {
            question: { orderIndex: 'asc' },
          },
        },
      },
    });

    if (!attempt) {
      throw new AppError(404, 'Quiz attempt not found', 'NOT_FOUND');
    }

    res.json({ success: true, data: { attempt } });
  } catch (err) {
    next(err);
  }
});

router.get('/:quizId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const quiz = await prisma.quiz.findUnique({
      where: { id: String(req.params.quizId) },
      include: {
        subject: true,
        topic: true,
        questions: {
          orderBy: { orderIndex: 'asc' },
          select: {
            id: true,
            questionType: true,
            prompt: true,
            options: true,
            conceptTag: true,
            difficulty: true,
            orderIndex: true,
          },
        },
      },
    });

    if (!quiz) {
      throw new AppError(404, 'Quiz not found', 'NOT_FOUND');
    }

    res.json({ success: true, data: { quiz } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/:quizId/submit',
  validateBody(submitQuizSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const quiz = await prisma.quiz.findUnique({
        where: { id: String(req.params.quizId) },
        include: {
          subject: true,
          topic: true,
          questions: { orderBy: { orderIndex: 'asc' } },
        },
      });

      if (!quiz) {
        throw new AppError(404, 'Quiz not found', 'NOT_FOUND');
      }

      const answerMap = new Map<string, string>(
        req.body.answers.map((a: { questionId: string; userAnswer: string }) => [
          a.questionId,
          a.userAnswer,
        ])
      );

      const evaluatedAnswers = [];
      let totalScore = 0;
      let correctCount = 0;
      const weakConceptSet = new Set<string>();

      for (const question of quiz.questions) {
        const userAnswer = (answerMap.get(question.id) ?? '').trim();

        if (question.questionType === 'MCQ') {
          const isCorrect =
            userAnswer.toLowerCase() === question.correctAnswer.trim().toLowerCase();
          const scoreAwarded = isCorrect ? 1 : 0;
          if (isCorrect) {
            correctCount += 1;
          } else {
            weakConceptSet.add(question.conceptTag);
          }
          totalScore += scoreAwarded;

          evaluatedAnswers.push({
            questionId: question.id,
            userAnswer,
            isCorrect,
            scoreAwarded,
            aiFeedback: isCorrect
              ? `Correct! ${question.explanation}`
              : `Incorrect. ${question.explanation}`,
          });
        } else {
          const shortEval = await evaluateShortAnswer({
            questionPrompt: question.prompt,
            modelAnswer: question.correctAnswer,
            acceptableKeywords: question.acceptableKeywords,
            userAnswer,
            explanation: question.explanation,
            language: quiz.language,
          });
          if (shortEval.isCorrect) {
            correctCount += 1;
          } else {
            weakConceptSet.add(question.conceptTag);
          }
          totalScore += shortEval.scoreAwarded;

          evaluatedAnswers.push({
            questionId: question.id,
            userAnswer,
            isCorrect: shortEval.isCorrect,
            scoreAwarded: shortEval.scoreAwarded,
            aiFeedback: shortEval.aiFeedback,
          });
        }
      }

      const maxScore = quiz.questions.length;
      const percentage =
        maxScore > 0 ? Math.round((totalScore / maxScore) * 1000) / 10 : 0;
      const weakConcepts = Array.from(weakConceptSet);

      const progressUpdate = await updateLearningProgressFromQuiz({
        userId: req.user!.id,
        subjectId: quiz.subjectId,
        topicId: quiz.topicId,
        difficulty: quiz.difficulty,
        correctCount,
        totalQuestions: maxScore,
        percentage,
      });

      const aiSummary =
        percentage >= 80
          ? `Strong mastery demonstrated (${percentage}%) on ${quiz.topic.title}. Recommended next difficulty: ${progressUpdate.recommendedNextDifficulty}.`
          : `Scored ${percentage}% on ${quiz.topic.title}. Focus on ${weakConcepts.join(', ') || quiz.topic.title} with the AI Tutor before advancing.`;

      const attempt = await prisma.quizAttempt.create({
        data: {
          quizId: quiz.id,
          userId: req.user!.id,
          score: totalScore,
          maxScore,
          percentage,
          correctCount,
          totalQuestions: maxScore,
          difficultyAtStart: quiz.difficulty,
          recommendedNextDifficulty: progressUpdate.recommendedNextDifficulty,
          aiSummary,
          weakConcepts,
          completedAt: new Date(),
          answers: {
            create: evaluatedAnswers,
          },
        },
        include: {
          quiz: {
            include: {
              subject: true,
              topic: true,
            },
          },
          answers: {
            include: {
              question: true,
            },
            orderBy: {
              question: { orderIndex: 'asc' },
            },
          },
        },
      });

      await recordDailyStudyActivity({
        userId: req.user!.id,
        questionsAnsweredDelta: maxScore,
        quizzesCompletedDelta: 1,
      });

      let automationDelivery = null;
      if (env.isN8nConfigured) {
        automationDelivery = await dispatchN8nWebhook({
          userId: req.user!.id,
          workflowType: 'QUIZ_COMPLETION_NOTIFICATION',
          payload: {
            attemptId: attempt.id,
            quizTitle: quiz.title,
            subjectName: quiz.subject.name,
            topicTitle: quiz.topic.title,
            percentage,
            weakConcepts,
            recommendedNextDifficulty: progressUpdate.recommendedNextDifficulty,
          },
        });
      }

      res.status(201).json({
        success: true,
        data: {
          attempt,
          progressUpdate,
          automationDelivery,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
