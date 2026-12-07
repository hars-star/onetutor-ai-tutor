import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('AI Personal Tutor, Adaptive Quizzes & Mastery Flow', () => {
  let studentToken = '';
  let subjectId = '';
  let topicId = '';
  let conversationId = '';
  let quizId = '';
  let attemptId = '';

  beforeAll(async () => {
    const email = `e2e.learner.${Date.now()}@onetutor.edu`;
    const reg = await request(app).post('/api/auth/register').send({
      email,
      password: 'Learner@123',
      fullName: 'Kabir Shah',
      grade: 'Grade 9',
      preferredLanguage: 'ENGLISH',
      subjectPreferences: ['mathematics', 'physics'],
      learningGoals: 'Master equations and physics concepts',
    });
    studentToken = reg.body.data.token;

    const subRes = await request(app).get('/api/subjects');
    expect(subRes.status).toBe(200);
    const mathSubject = subRes.body.data.subjects.find(
      (s: { slug: string }) => s.slug === 'mathematics'
    );
    subjectId = mathSubject.id;
    topicId = mathSubject.topics[0].id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('handles multilingual AI tutor conversations and detects knowledge gaps', async () => {
    const res1 = await request(app)
      .post('/api/tutor/message')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        subjectId,
        topicId,
        language: 'HINDI',
        grade: 'Grade 9',
        difficulty: 'FOUNDATIONAL',
        actionType: 'ASK',
        message: 'I am stuck and confused about why we balance both sides of an equation.',
      });

    expect(res1.status).toBe(201);
    expect(res1.body.data.conversationId).toBeTruthy();
    expect(res1.body.data.assistantMessage.content.length).toBeGreaterThan(20);
    expect(res1.body.data.detectedGaps.length).toBeGreaterThan(0);
    conversationId = res1.body.data.conversationId;

    // Follow-up in SIMPLER mode
    const res2 = await request(app)
      .post('/api/tutor/message')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        conversationId,
        language: 'GUJARATI',
        actionType: 'SIMPLER',
        message: 'Please explain this simpler.',
      });

    expect(res2.status).toBe(201);
    expect(res2.body.data.conversationId).toBe(conversationId);

    const convDetail = await request(app)
      .get(`/api/tutor/conversations/${conversationId}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(convDetail.status).toBe(200);
    expect(convDetail.body.data.conversation.messages.length).toBe(4);
  });

  it('generates an adaptive quiz without leaking answers, evaluates answers, and updates mastery', async () => {
    const genRes = await request(app)
      .post('/api/quizzes/generate')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        subjectId,
        topicId,
        difficulty: 'ADAPTIVE',
        language: 'ENGLISH',
        questionCount: 4,
        includeShortAnswer: true,
      });

    expect(genRes.status).toBe(201);
    const quiz = genRes.body.data.quiz;
    quizId = quiz.id;
    expect(quiz.questions.length).toBe(4);
    expect(quiz.questions[0].correctAnswer).toBeUndefined();

    // Fetch correct answers from DB to simulate a high-scoring learner submission
    const dbQuestions = await prisma.question.findMany({
      where: { quizId },
      orderBy: { orderIndex: 'asc' },
    });

    const submittedAnswers = dbQuestions.map((q) => ({
      questionId: q.id,
      userAnswer: q.correctAnswer,
    }));

    const submitRes = await request(app)
      .post(`/api/quizzes/${quizId}/submit`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ answers: submittedAnswers });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.attempt.percentage).toBeGreaterThanOrEqual(75);
    expect(submitRes.body.data.progressUpdate.masteryScore).toBeGreaterThan(0);
    attemptId = submitRes.body.data.attempt.id;

    // Verify quiz history & attempt review
    const histRes = await request(app)
      .get('/api/quizzes/history')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(histRes.status).toBe(200);
    expect(histRes.body.data.attempts.length).toBe(1);

    const reviewRes = await request(app)
      .get(`/api/quizzes/attempt/${attemptId}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(reviewRes.status).toBe(200);
    expect(reviewRes.body.data.attempt.answers.length).toBe(4);
  });

  it('tracks real mastery, study plans, and progress reports', async () => {
    const ovRes = await request(app)
      .get('/api/progress/overview')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(ovRes.status).toBe(200);
    expect(ovRes.body.data.summary.quizzesCompleted).toBe(1);
    expect(ovRes.body.data.summary.totalQuestionsAnswered).toBe(4);
    expect(ovRes.body.data.summary.currentStreak).toBeGreaterThanOrEqual(1);

    const planRes = await request(app)
      .post('/api/study-plans/generate')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(planRes.status).toBe(201);
    expect(planRes.body.data.studyPlans.length).toBeGreaterThan(0);

    const reportRes = await request(app)
      .get('/api/progress/report')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.data.allProgress.length).toBeGreaterThan(0);
  });
});
