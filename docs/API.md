# OneTutor REST API Documentation

Base URL: `http://localhost:5000/api`

All protected endpoints require header:
`Authorization: Bearer <jwt_token>`

All responses follow the envelope:
```json
{
  "success": true,
  "data": { ... }
}
```
Errors return:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message"
  }
}
```

---

## 1. Health
- `GET /api/health` — Returns API uptime, PostgreSQL connection & latency, and Google Gemini AI configuration status.

## 2. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register a student account, hash password (`bcryptjs`), create `StudentProfile`, seed initial `StudyPlan`, and return JWT.
- `POST /api/auth/login` — Authenticate email/password and return JWT + user profile.
- `POST /api/auth/logout` *(Auth)* — Increments `tokenVersion` in PostgreSQL to revoke active sessions immediately.
- `GET /api/auth/me` *(Auth)* — Fetch authenticated user and profile.
- `POST /api/auth/change-password` *(Auth)* — Verify current password, update hash, increment `tokenVersion`, and issue a fresh token.

## 3. Student Profile (`/api/profile`)
- `GET /api/profile` *(Auth)* — Retrieve user & student learning preferences.
- `PUT /api/profile` *(Auth)* — Update `fullName`, `grade`, `preferredLanguage` (`ENGLISH` | `HINDI` | `GUJARATI`), `subjectPreferences`, `learningGoals`, and `dailyQuestionGoal`.

## 4. Subjects & Learning Paths (`/api/subjects`)
- `GET /api/subjects` — List all academic subjects and topics.
- `GET /api/subjects/learning-paths` *(Auth)* — List subject-wise learning paths overlaid with the student's real `LearningProgress`.

## 5. AI Personal Tutor (`/api/tutor`)
- `GET /api/tutor/conversations` *(Auth)* — List saved tutoring conversations.
- `POST /api/tutor/conversations` *(Auth)* — Create a new conversation session.
- `GET /api/tutor/conversations/:id` *(Auth)* — Fetch conversation with chronological message history.
- `DELETE /api/tutor/conversations/:id` *(Auth)* — Delete a saved conversation.
- `POST /api/tutor/message` *(Auth, AI Rate Limited)* — Send a learner prompt (`actionType`: `ASK` | `EXAMPLE` | `SIMPLER` | `STEP_BY_STEP` | `PRACTICE` | `FOLLOW_UP`). Injects student's grade, preferred language, mastery score, and weak topics into Google Gemini, saves messages and detected knowledge gaps in PostgreSQL, and logs daily study activity.

## 6. AI Quizzes & Assessment Engine (`/api/quizzes`)
- `POST /api/quizzes/generate` *(Auth, AI Rate Limited)* — Generate an MCQ + Short-Answer quiz (`difficulty`: `ADAPTIVE` | `FOUNDATIONAL` | `INTERMEDIATE` | `ADVANCED`).
- `GET /api/quizzes/history` *(Auth)* — List student's completed `QuizAttempt` records.
- `GET /api/quizzes/attempt/:attemptId` *(Auth)* — Inspect detailed Q&A feedback for a past attempt.
- `GET /api/quizzes/:quizId` *(Auth)* — Retrieve quiz questions (without exposing `correctAnswer`).
- `POST /api/quizzes/:quizId/submit` *(Auth)* — Evaluate MCQ & Short-Answer submissions (using Gemini semantic grading when configured), compute mastery score, update `LearningProgress`, adjust adaptive difficulty, create remediation plans if weak, and record `DailyActivity`.

## 7. Adaptive Progress & Analytics (`/api/progress`)
- `GET /api/progress/overview` *(Auth)* — Full learner metrics: verified mastery %, accuracy %, streaks, daily goal progress, subject analytics, score history, weak topics, and recommended next lesson.
- `GET /api/progress/report` *(Auth)* — Structured learner mastery report for export.

## 8. Study Plans (`/api/study-plans`)
- `GET /api/study-plans` *(Auth)* — List personalized study plan tasks.
- `POST /api/study-plans/generate` *(Auth)* — Auto-generate prioritized remediation & next-lesson tasks from weak topics and preferences.
- `POST /api/study-plans` *(Auth)* — Create a custom study milestone.
- `PATCH /api/study-plans/:id` *(Auth)* — Toggle completion or update priority/details.
- `DELETE /api/study-plans/:id` *(Auth)* — Delete a study plan task.

## 9. Admin Console (`/api/admin`, requires `ADMIN` role)
- `GET /api/admin/analytics` — Platform totals, subject mastery stats, daily usage trends, recent quiz attempts, and live DB/memory/AI health.
- `GET /api/admin/users` — List all users with activity counts and average mastery.
- `PATCH /api/admin/users/:id` — Activate/deactivate user accounts or update role (revokes active sessions via `tokenVersion`).

## 10. Olostep Research (`/api/research`)
- `GET /api/research/history` *(Auth)* — List saved `LearningResource` references and Olostep configuration status.
- `POST /api/research/search` *(Auth, AI Rate Limited)* — Search permitted public educational sources via Olostep `/v1/searches` and persist structured Markdown excerpts & URLs.
- `POST /api/research/extract` *(Auth, AI Rate Limited)* — Extract structured educational Markdown from a specific public URL via Olostep `/v1/scrapes`.
- `DELETE /api/research/:id` *(Auth)* — Remove a saved learning resource.

## 11. n8n Automation (`/api/automation`)
- `GET /api/automation/logs` *(Auth)* — Retrieve real webhook delivery logs (`DELIVERED`, `FAILED`, `NOT_CONFIGURED`).
- `POST /api/automation/trigger` *(Auth)* — Trigger `DAILY_STUDY_REMINDER`, `WEEKLY_PROGRESS_REPORT`, `WEAK_TOPIC_REVISION_REMINDER`, or `STUDY_PLAN_AUTOMATION` to `N8N_WEBHOOK_URL`.
- `POST /api/automation/webhooks/n8n/trigger-reminders` *(Header `X-N8N-Webhook-Secret`)* — Inbound n8n Cron webhook to process weak-topic revision reminders.
- `POST /api/automation/webhooks/n8n/weekly-reports` *(Header `X-N8N-Webhook-Secret`)* — Inbound n8n Weekly Cron webhook to generate and dispatch student mastery reports.

## 12. Integrations & Supervised Approvals (`/api/integrations`)
- `GET /api/integrations/status` *(Auth)* — Real-time readiness status for Google Gemini, Olostep, n8n, Keploy, Bitsbee Ops, and `.xyz` domain configuration.
- `GET /api/integrations/approvals` *(Auth)* — List human-supervised `AgentApprovalTask` items.
- `POST /api/integrations/approvals` *(Auth)* — Queue a sensitive agent action for human review.
- `PATCH /api/integrations/approvals/:id` *(Auth)* — Approve (`APPROVED`) or reject (`REJECTED`) a pending task.
