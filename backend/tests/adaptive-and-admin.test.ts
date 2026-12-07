import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { computeMasteryScore, determineMasteryStatus, recommendNextDifficulty } from '../src/services/adaptive.service';

const app = createApp();

describe('Adaptive Logic, RBAC & Admin Dashboard', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('never claims mastery when zero questions have been answered', () => {
    const score = computeMasteryScore({
      correctAnswers: 0,
      questionsAnswered: 0,
      lastQuizScore: null,
      quizzesTaken: 0,
      repeatedMistakes: 0,
      difficulty: 'FOUNDATIONAL',
    });
    expect(score).toBe(0);

    const status = determineMasteryStatus({
      masteryScore: score,
      quizzesTaken: 0,
      repeatedMistakes: 0,
      questionsAnswered: 0,
    });
    expect(status.status).toBe('NOT_STARTED');
  });

  it('flags weak topics for revision and steps down difficulty on repeated mistakes', () => {
    const status = determineMasteryStatus({
      masteryScore: 45,
      quizzesTaken: 2,
      repeatedMistakes: 2,
      questionsAnswered: 10,
    });
    expect(status.status).toBe('NEEDS_REVISION');
    expect(status.needsRevision).toBe(true);

    const nextDiff = recommendNextDifficulty({
      currentDifficulty: 'INTERMEDIATE',
      quizPercentage: 40,
      masteryScore: 45,
      repeatedMistakes: 2,
    });
    expect(nextDiff).toBe('FOUNDATIONAL');
  });

  it('blocks student role from admin endpoints and allows seeded admin', async () => {
    const studentLogin = await request(app).post('/api/auth/login').send({
      email: 'student@onetutor.edu',
      password: 'Student@123',
    });
    expect(studentLogin.status).toBe(200);

    const forbidden = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${studentLogin.body.data.token}`);
    expect(forbidden.status).toBe(403);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@onetutor.edu',
      password: 'Admin@123',
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.token;

    const analyticsRes = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.data.systemHealth.dbConnected).toBe(true);
    expect(analyticsRes.body.data.subjectStats.length).toBeGreaterThanOrEqual(6);

    const usersRes = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.data.users.length).toBeGreaterThanOrEqual(2);
    expect(usersRes.body.data.users[0].passwordHash).toBeUndefined();
  });

  it('exposes health endpoint with DB & AI readiness', async () => {
    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.data.database.connected).toBe(true);
  });
});
