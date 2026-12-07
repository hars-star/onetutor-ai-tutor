import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';

const app = createApp();

describe('Authentication & Profile Management', () => {
  const testEmail = `student.auth.${Date.now()}@onetutor.edu`;
  let token = '';

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('registers a new student with profile preferences and initial study plans', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: testEmail,
      password: 'Password@123',
      fullName: 'Riya Desai',
      grade: 'Grade 10',
      preferredLanguage: 'GUJARATI',
      subjectPreferences: ['mathematics', 'physics'],
      learningGoals: 'Master algebra and circuits',
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.role).toBe('STUDENT');
    expect(res.body.data.user.profile.preferredLanguage).toBe('GUJARATI');
    token = res.body.data.token;
  });

  it('rejects duplicate registration with 409', async () => {
    const res = await request(app).post('/api/auth/register').send({
      email: testEmail,
      password: 'Password@123',
      fullName: 'Duplicate User',
      grade: 'Grade 10',
      preferredLanguage: 'ENGLISH',
      subjectPreferences: ['mathematics'],
      learningGoals: 'Test',
    });

    expect(res.status).toBe(409);
  });

  it('logs in with valid credentials and rejects wrong password', async () => {
    const badRes = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'WrongPassword',
    });
    expect(badRes.status).toBe(401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email: testEmail,
      password: 'Password@123',
    });
    expect(goodRes.status).toBe(200);
    expect(goodRes.body.data.token).toBeTruthy();
    token = goodRes.body.data.token;
  });

  it('updates student profile preferences and daily goal', async () => {
    const res = await request(app)
      .put('/api/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        fullName: 'Riya K. Desai',
        grade: 'Grade 11',
        preferredLanguage: 'HINDI',
        dailyQuestionGoal: 15,
      });

    expect(res.status).toBe(200);
    expect(res.body.data.user.fullName).toBe('Riya K. Desai');
    expect(res.body.data.profile.preferredLanguage).toBe('HINDI');
    expect(res.body.data.profile.dailyQuestionGoal).toBe(15);
  });

  it('revokes session token upon logout', async () => {
    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(meRes.status).toBe(401);
  });
});
