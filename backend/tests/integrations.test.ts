import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import http from 'http';
import { createApp } from '../src/app';
import { prisma } from '../src/lib/prisma';
import { env } from '../src/config/env';

const app = createApp();

describe('Sponsor Integrations (Olostep, n8n, Bitsbee Ops, .xyz Readiness)', () => {
  let studentToken = '';
  let subjectId = '';
  let topicId = '';

  beforeAll(async () => {
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'student@onetutor.edu',
      password: 'Student@123',
    });
    studentToken = loginRes.body.data.token;

    const subRes = await request(app).get('/api/subjects');
    subjectId = subRes.body.data.subjects[0].id;
    topicId = subRes.body.data.subjects[0].topics[0].id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('reports honest integration readiness status for all sponsors', async () => {
    const res = await request(app)
      .get('/api/integrations/status')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(res.status).toBe(200);
    const ids = res.body.data.integrations.map((i: { id: string }) => i.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'google-gemini',
        'olostep',
        'n8n',
        'keploy',
        'bitsbee-ops',
        'xyz-domain',
      ])
    );
  });

  it('returns clear 503 when Olostep is unconfigured and grounds AI Tutor when Olostep returns resources', async () => {
    // 1. Unconfigured check
    const prevKey = env.OLOSTEP_API_KEY;
    const prevFlag = env.isOlostepConfigured;
    env.isOlostepConfigured = false;

    const unconfRes = await request(app)
      .post('/api/research/search')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ query: 'linear equations', subjectId, topicId });
    expect(unconfRes.status).toBe(503);
    expect(unconfRes.body.error.code).toBe('OLOSTEP_NOT_CONFIGURED');

    // 2. Mock local HTTP server simulating Olostep /v1/searches API
    let receivedAuth = '';
    const mockOlostep = http.createServer((req, res) => {
      receivedAuth = String(req.headers.authorization || '');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          id: 'search_test_1',
          credits_consumed: 2,
          result: {
            links: [
              {
                url: 'https://openstax.org/books/elementary-algebra/linear-equations',
                title: 'OpenStax: Solving Linear Equations',
                description: 'Step-by-step balancing of linear equations.',
                markdown_content:
                  '# Solving Linear Equations\nApply the same inverse operation to both sides to preserve equality.',
              },
            ],
          },
        })
      );
    });

    await new Promise<void>((resolve) => mockOlostep.listen(0, '127.0.0.1', () => resolve()));
    const addr = mockOlostep.address() as { port: number };
    const prevBase = env.OLOSTEP_BASE_URL;

    try {
      env.OLOSTEP_API_KEY = 'olo_test_key_12345';
      env.isOlostepConfigured = true;
      env.OLOSTEP_BASE_URL = `http://127.0.0.1:${addr.port}`;

      const searchRes = await request(app)
        .post('/api/research/search')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ query: 'linear equations', subjectId, topicId, limit: 2 });

      expect(searchRes.status).toBe(201);
      expect(receivedAuth).toBe('Bearer olo_test_key_12345');
      expect(searchRes.body.data.resources.length).toBe(1);
      const resourceId = searchRes.body.data.resources[0].id;

      // Feed grounded Olostep resource into AI Tutor conversation
      const tutorRes = await request(app)
        .post('/api/tutor/message')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({
          subjectId,
          topicId,
          actionType: 'ASK',
          message: 'Explain how to keep an equation balanced.',
          resourceIds: [resourceId],
        });

      expect(tutorRes.status).toBe(201);
      expect(tutorRes.body.data.references.length).toBe(1);
      expect(tutorRes.body.data.references[0].url).toContain('openstax.org');
    } finally {
      env.OLOSTEP_API_KEY = prevKey;
      env.isOlostepConfigured = prevFlag;
      env.OLOSTEP_BASE_URL = prevBase;
      await new Promise<void>((resolve) => mockOlostep.close(() => resolve()));
    }
  });

  it('logs honest NOT_CONFIGURED and delivers real signed n8n webhooks when configured', async () => {
    const prevUrl = env.N8N_WEBHOOK_URL;
    const prevFlag = env.isN8nConfigured;
    const prevSecret = env.N8N_WEBHOOK_SECRET;

    env.isN8nConfigured = false;
    const noConf = await request(app)
      .post('/api/automation/trigger')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ workflowType: 'DAILY_STUDY_REMINDER' });
    expect(noConf.status).toBe(202);
    expect(noConf.body.data.delivery.status).toBe('NOT_CONFIGURED');
    expect(noConf.body.data.delivery.delivered).toBe(false);

    // Real local webhook receiver simulating n8n
    let receivedSecret = '';
    let receivedEvent = '';
    const mockN8n = http.createServer((req, res) => {
      receivedSecret = String(req.headers['x-onetutor-webhook-secret'] || '');
      let raw = '';
      req.on('data', (c) => (raw += c));
      req.on('end', () => {
        const parsed = JSON.parse(raw);
        receivedEvent = parsed.event;
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
      });
    });

    await new Promise<void>((resolve) => mockN8n.listen(0, '127.0.0.1', () => resolve()));
    const addr = mockN8n.address() as { port: number };

    try {
      env.N8N_WEBHOOK_URL = `http://127.0.0.1:${addr.port}/webhook/onetutor`;
      env.N8N_WEBHOOK_SECRET = 'shared-secret-999';
      env.isN8nConfigured = true;

      const trigRes = await request(app)
        .post('/api/automation/trigger')
        .set('Authorization', `Bearer ${studentToken}`)
        .send({ workflowType: 'WEEKLY_PROGRESS_REPORT' });

      expect(trigRes.status).toBe(200);
      expect(trigRes.body.data.delivery.status).toBe('DELIVERED');
      expect(trigRes.body.data.delivery.delivered).toBe(true);
      expect(receivedSecret).toBe('shared-secret-999');
      expect(receivedEvent).toBe('WEEKLY_PROGRESS_REPORT');

      // Test inbound n8n webhook authentication
      const badInbound = await request(app)
        .post('/api/automation/webhooks/n8n/trigger-reminders')
        .set('X-N8N-Webhook-Secret', 'wrong-secret');
      expect(badInbound.status).toBe(401);

      const goodInbound = await request(app)
        .post('/api/automation/webhooks/n8n/trigger-reminders')
        .set('X-N8N-Webhook-Secret', 'shared-secret-999');
      expect(goodInbound.status).toBe(200);
      expect(goodInbound.body.data.processedStudents).toBeGreaterThanOrEqual(1);
    } finally {
      env.N8N_WEBHOOK_URL = prevUrl;
      env.isN8nConfigured = prevFlag;
      env.N8N_WEBHOOK_SECRET = prevSecret;
      await new Promise<void>((resolve) => mockN8n.close(() => resolve()));
    }
  });

  it('enforces human-supervised approval before executing sensitive agent actions', async () => {
    const createRes = await request(app)
      .post('/api/integrations/approvals')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({
        actionType: 'GENERATE_STUDY_PLAN',
        title: 'Refresh Adaptive Plan After Diagnostics',
        summary: 'Approve generating remediation tasks for weak physics topics.',
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.task.status).toBe('PENDING');
    const taskId = createRes.body.data.task.id;

    const approveRes = await request(app)
      .patch(`/api/integrations/approvals/${taskId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ decision: 'APPROVED' });

    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.task.status).toBe('APPROVED');
    expect(approveRes.body.data.executionNote).toContain('study plan');
  });
});
