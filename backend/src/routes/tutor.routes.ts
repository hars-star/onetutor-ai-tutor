import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth';
import { aiLimiter } from '../middleware/rateLimiter';
import { validateBody } from '../middleware/validate';
import { createConversationSchema, tutorMessageSchema } from '../utils/validation';
import { AppError } from '../middleware/errorHandler';
import { generateTutorResponse } from '../services/gemini.service';
import { recordDailyStudyActivity } from '../services/adaptive.service';

const router = Router();

router.use(requireAuth);

router.get('/conversations', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const conversations = await prisma.conversation.findMany({
      where: { userId: req.user!.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        subject: { select: { id: true, name: true, slug: true, color: true } },
        topic: { select: { id: true, title: true, slug: true } },
        _count: { select: { messages: true } },
      },
      take: 40,
    });

    res.json({ success: true, data: { conversations } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/conversations',
  validateBody(createConversationSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const profile = await prisma.studentProfile.findUnique({
        where: { userId: req.user!.id },
      });

      const { title, subjectId, topicId, language, grade, difficulty } = req.body;

      let resolvedTitle = title;
      if (!resolvedTitle && topicId) {
        const topic = await prisma.topic.findUnique({ where: { id: topicId } });
        resolvedTitle = topic ? `Tutoring: ${topic.title}` : 'AI Tutor Session';
      }

      const conversation = await prisma.conversation.create({
        data: {
          userId: req.user!.id,
          subjectId: subjectId ?? null,
          topicId: topicId ?? null,
          title: resolvedTitle ?? 'New Personal Tutor Session',
          language: language ?? profile?.preferredLanguage ?? 'ENGLISH',
          grade: grade ?? profile?.grade ?? 'Grade 8',
          difficulty: difficulty ?? 'FOUNDATIONAL',
        },
        include: {
          subject: true,
          topic: true,
          messages: true,
        },
      });

      res.status(201).json({ success: true, data: { conversation } });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/conversations/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const conversation = await prisma.conversation.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
      include: {
        subject: true,
        topic: true,
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!conversation) {
      throw new AppError(404, 'Conversation not found', 'NOT_FOUND');
    }

    res.json({ success: true, data: { conversation } });
  } catch (err) {
    next(err);
  }
});

router.delete('/conversations/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.conversation.findFirst({
      where: { id: String(req.params.id), userId: req.user!.id },
    });

    if (!existing) {
      throw new AppError(404, 'Conversation not found', 'NOT_FOUND');
    }

    await prisma.conversation.delete({ where: { id: existing.id } });
    res.json({ success: true, data: { message: 'Conversation deleted' } });
  } catch (err) {
    next(err);
  }
});

router.post(
  '/message',
  aiLimiter,
  validateBody(tutorMessageSchema),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const {
        conversationId,
        subjectId,
        topicId,
        language,
        grade,
        difficulty,
        actionType,
        personality,
        message,
        resourceIds,
      } = req.body;

      const [user, profile, weakProgress, groundedResources] = await Promise.all([
        prisma.user.findUnique({ where: { id: req.user!.id } }),
        prisma.studentProfile.findUnique({ where: { userId: req.user!.id } }),
        prisma.learningProgress.findMany({
          where: {
            userId: req.user!.id,
            OR: [{ needsRevision: true }, { masteryScore: { lt: 60 } }],
          },
          include: { topic: true },
          take: 5,
        }),
        Array.isArray(resourceIds) && resourceIds.length > 0
          ? prisma.learningResource.findMany({
              where: {
                id: { in: resourceIds },
                userId: req.user!.id,
              },
            })
          : Promise.resolve([]),
      ]);

      let conversation = conversationId
        ? await prisma.conversation.findFirst({
            where: { id: conversationId, userId: req.user!.id },
            include: {
              subject: true,
              topic: true,
              messages: { orderBy: { createdAt: 'asc' }, take: 20 },
            },
          })
        : null;

      if (conversationId && !conversation) {
        throw new AppError(404, 'Conversation not found', 'NOT_FOUND');
      }

      const targetSubjectId = subjectId ?? conversation?.subjectId ?? null;
      const targetTopicId = topicId ?? conversation?.topicId ?? null;

      const [subject, topic, topicProgress] = await Promise.all([
        targetSubjectId ? prisma.subject.findUnique({ where: { id: targetSubjectId } }) : null,
        targetTopicId ? prisma.topic.findUnique({ where: { id: targetTopicId } }) : null,
        targetTopicId
          ? prisma.learningProgress.findUnique({
              where: { userId_topicId: { userId: req.user!.id, topicId: targetTopicId } },
            })
          : null,
      ]);

      const resolvedLanguage = language ?? conversation?.language ?? profile?.preferredLanguage ?? 'ENGLISH';
      const resolvedGrade = grade ?? conversation?.grade ?? profile?.grade ?? 'Grade 8';
      const resolvedDifficulty =
        difficulty ?? conversation?.difficulty ?? topicProgress?.currentDifficulty ?? 'FOUNDATIONAL';

      if (!conversation) {
        const titleSnippet = message.length > 48 ? `${message.slice(0, 48)}...` : message;
        conversation = await prisma.conversation.create({
          data: {
            userId: req.user!.id,
            subjectId: subject?.id ?? null,
            topicId: topic?.id ?? null,
            title: topic ? `${topic.title}: ${titleSnippet}` : titleSnippet,
            language: resolvedLanguage,
            grade: resolvedGrade,
            difficulty: resolvedDifficulty,
          },
          include: {
            subject: true,
            topic: true,
            messages: true,
          },
        });
      }

      const userMessageRecord = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          sender: 'USER',
          actionType,
          content: message,
        },
      });

      const aiResult = await generateTutorResponse({
        studentName: user?.fullName ?? 'Learner',
        grade: resolvedGrade,
        language: resolvedLanguage,
        subjectName: subject?.name ?? conversation.subject?.name ?? 'General Academics',
        topicTitle: topic?.title ?? conversation.topic?.title ?? 'Conceptual Understanding',
        keyConcepts: topic?.keyConcepts ?? conversation.topic?.keyConcepts ?? [],
        difficulty: resolvedDifficulty,
        actionType,
        personality,
        userMessage: message,
        history: conversation.messages.map((m) => ({
          sender: m.sender,
          content: m.content,
        })),
        weakTopics: weakProgress.map((w) => w.topic.title),
        recentMistakesCount: topicProgress?.repeatedMistakes ?? 0,
        masteryScore: topicProgress?.masteryScore ?? 0,
        groundedSources: groundedResources.map((r) => ({
          id: r.id,
          title: r.title,
          url: r.url,
          excerpt: r.markdownContent,
        })),
      });

      const assistantMessageRecord = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          sender: 'ASSISTANT',
          actionType,
          content: aiResult.reply,
          metadata: {
            detectedGaps: aiResult.detectedGaps,
            suggestedNextStep: aiResult.suggestedNextStep,
            followUpPrompts: aiResult.followUpPrompts,
            references: aiResult.references,
            aiProvider: aiResult.aiProvider,
          },
        },
      });

      const mergedGaps = Array.from(
        new Set([...conversation.detectedGaps, ...aiResult.detectedGaps])
      );

      await prisma.conversation.update({
        where: { id: conversation.id },
        data: {
          language: resolvedLanguage,
          grade: resolvedGrade,
          difficulty: resolvedDifficulty,
          detectedGaps: mergedGaps,
          updatedAt: new Date(),
        },
      });

      // Mark topic as IN_PROGRESS if not started yet (never claims mastery from chat alone)
      if (topic && subject) {
        await prisma.learningProgress.upsert({
          where: {
            userId_topicId: {
              userId: req.user!.id,
              topicId: topic.id,
            },
          },
          create: {
            userId: req.user!.id,
            subjectId: subject.id,
            topicId: topic.id,
            masteryScore: 0,
            status: 'IN_PROGRESS',
            currentDifficulty: resolvedDifficulty,
            lastStudiedAt: new Date(),
          },
          update: {
            lastStudiedAt: new Date(),
          },
        });
      }

      await recordDailyStudyActivity({
        userId: req.user!.id,
        tutorMessagesDelta: 1,
      });

      res.status(201).json({
        success: true,
        data: {
          conversationId: conversation.id,
          detectedGaps: mergedGaps,
          userMessage: userMessageRecord,
          assistantMessage: assistantMessageRecord,
          suggestedNextStep: aiResult.suggestedNextStep,
          followUpPrompts: aiResult.followUpPrompts,
          references: aiResult.references,
          aiProvider: aiResult.aiProvider,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
