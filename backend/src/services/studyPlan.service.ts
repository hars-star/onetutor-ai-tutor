import { PlanPriority, StudyPlanType } from '@prisma/client';
import { prisma } from '../lib/prisma';
import { getAdaptiveRecommendations } from './adaptive.service';

export async function generateAdaptiveStudyPlansForUser(userId: string) {
  const [profile, recommendations, existingPending] = await Promise.all([
    prisma.studentProfile.findUnique({ where: { userId } }),
    getAdaptiveRecommendations(userId),
    prisma.studyPlan.findMany({
      where: { userId, isCompleted: false },
    }),
  ]);

  const existingTopicIds = new Set(existingPending.map((p) => p.topicId).filter(Boolean));
  const createdPlans = [];

  // 1. Weak topic remediation plans (HIGH priority)
  for (const weak of recommendations.weakTopics.slice(0, 3)) {
    if (existingTopicIds.has(weak.topicId)) continue;
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 1);

    const plan = await prisma.studyPlan.create({
      data: {
        userId,
        subjectId: weak.subjectId,
        topicId: weak.topicId,
        title: `Bridge Gap: ${weak.topicTitle}`,
        description: `Current mastery is ${Math.round(weak.masteryScore)}% (${weak.repeatedMistakes} repeated mistakes). Review concepts with the AI Tutor in ${profile?.preferredLanguage ?? 'ENGLISH'} and complete a ${weak.recommendedDifficulty.toLowerCase()} check quiz.`,
        planType: StudyPlanType.WEAK_TOPIC_REMEDIATION,
        priority: PlanPriority.HIGH,
        targetDate,
      },
      include: { subject: true, topic: true },
    });
    createdPlans.push(plan);
    existingTopicIds.add(weak.topicId);
  }

  // 2. Next recommended lesson
  if (
    recommendations.nextLesson &&
    !existingTopicIds.has(recommendations.nextLesson.topicId)
  ) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + 3);

    const plan = await prisma.studyPlan.create({
      data: {
        userId,
        subjectId: recommendations.nextLesson.subjectId,
        topicId: recommendations.nextLesson.topicId,
        title: `Next Lesson: ${recommendations.nextLesson.topicTitle}`,
        description: recommendations.nextLesson.reason,
        planType: StudyPlanType.NEXT_LESSON,
        priority: PlanPriority.MEDIUM,
        targetDate,
      },
      include: { subject: true, topic: true },
    });
    createdPlans.push(plan);
    existingTopicIds.add(recommendations.nextLesson.topicId);
  }

  // 3. Ensure at least 1 daily practice goal exists if user has < 2 plans
  const totalPlans = existingPending.length + createdPlans.length;
  if (totalPlans < 2) {
    const preferredSlugs = profile?.subjectPreferences ?? ['mathematics', 'science'];
    const candidateTopics = await prisma.topic.findMany({
      where: {
        subject: { slug: { in: preferredSlugs } },
      },
      include: { subject: true },
      orderBy: { orderIndex: 'asc' },
      take: 4,
    });

    for (const topic of candidateTopics) {
      if (existingTopicIds.has(topic.id)) continue;
      const targetDate = new Date();
      targetDate.setDate(targetDate.getDate() + 4);

      const plan = await prisma.studyPlan.create({
        data: {
          userId,
          subjectId: topic.subjectId,
          topicId: topic.id,
          title: `Explore ${topic.title} (${topic.subject.name})`,
          description: `Complete an interactive tutor walkthrough and earn >=80% on the ${topic.title} mastery quiz.`,
          planType: StudyPlanType.NEXT_LESSON,
          priority: PlanPriority.MEDIUM,
          targetDate,
        },
        include: { subject: true, topic: true },
      });
      createdPlans.push(plan);
      existingTopicIds.add(topic.id);
      if (existingPending.length + createdPlans.length >= 3) break;
    }
  }

  return createdPlans;
}
