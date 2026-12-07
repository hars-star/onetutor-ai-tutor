# OneTutor — A Tutor for Every Learner

> **Every mind is different. Every learning journey should be too.**  
> *One learner. One personal tutor. Unlimited potential.*

OneTutor is an AI-powered personal tutoring platform and adaptive Learning Operating System that identifies where a learner is stuck, adapts explanations to their level and preferred language (**English**, **Hindi**, or **Gujarati**), generates targeted practice, and verifies genuine conceptual understanding before moving on.

---

## Table of Contents
- [Project Overview & Problem Statement](#project-overview--problem-statement)
- [Our Solution: Closed-Loop Tutoring](#our-solution-closed-loop-tutoring)
- [Key Implemented Features](#key-implemented-features)
- [How the AI Tutoring Workflow Works](#how-the-ai-tutoring-workflow-works)
- [Technology Stack](#technology-stack)
- [Frontend & Backend Architecture](#frontend--backend-architecture)
- [Database Information](#database-information)
- [Installation & Environment Setup](#installation--environment-setup)
- [Running Locally](#running-locally)
- [Testing Instructions](#testing-instructions)
- [Hackathon Sponsor Integrations](#hackathon-sponsor-integrations)
- [Screenshots](#screenshots)
- [Future Improvements](#future-improvements)
- [Hackathon Project Description](#hackathon-project-description)

---

## Project Overview & Problem Statement

Traditional classrooms and generic learning apps deliver one explanation at one pace for every learner. When a student struggles, **the learning gap is often invisible**:

1. **Lack of personalized attention:** One pace and one explanation for a room of different learners.
2. **Unidentified knowledge gaps:** Students rarely know which missing prerequisite is blocking them.
3. **One-size-fits-all explanations:** Same wording, examples, and depth regardless of grade or language.
4. **Feedback not tied to mistakes:** Wrong answers are marked, but the underlying misconception is not diagnosed.
5. **Activity measured, not mastery:** Completing lessons or spending time on screen is treated as proof of learning.

---

## Our Solution: Closed-Loop Tutoring

Instead of acting like a generic chatbot that simply hands out answers, OneTutor implements a **closed-loop intelligent tutoring workflow**:

```text
[1. DIAGNOSE] ---> [2. EXPLAIN] ---> [3. PRACTICE] ---> [4. VERIFY] ---> [5. ADAPT]
      ^                                                                       |
      +---------------------- Repeat until mastery is proven -----------------+
```

- **Not prompt-dependent:** The full learning loop—diagnosis, adaptive teaching, targeted quizzing, and mastery tracking—is built into the application state and database.
- **Not activity-based:** Mastery (`0–100%`) is computed from answer accuracy, question difficulty weights, consistency across attempts, and repeated-mistake penalties—never from passive time spent.
- **Not generic:** Weak topics, repeated errors, grade level, and preferred language are injected into every AI Tutor prompt.

---

## Key Implemented Features

### Live Full-Stack & Database-Backed Capabilities
- **Authentication & Role-Based Access (`STUDENT` / `ADMIN`):** Registration with grade, language, subject preferences, and learning goals; login with automatic redirect to `/app/home` (or `/admin` for administrators); `bcryptjs` password hashing; and JWT authentication with server-side `tokenVersion` revocation on logout and password change.
- **AI Personal Tutor Studio:** Conversational tutoring across Mathematics, Physics, Chemistry, Biology, English, and Computer Science in **English**, **Hindi**, or **Gujarati** with **4 Tutor Personalities** (`Patient Teacher`, `Exam Coach`, `Concept Explorer`, `Socratic Mentor`), quick pedagogical modes (`Explain Simpler`, `Show Example`, `Step-by-Step`, `Practice Question`), formula/code formatting, concept diagrams, Olostep citation grounding, **Save to Notes**, and persistent PostgreSQL chat history. *(Runs in built-in `adaptive-fallback` mode when `GEMINI_API_KEY` is unset.)*
- **Adaptive Learning Engine:** Tracks topic mastery (`NOT_STARTED`, `IN_PROGRESS`, `NEEDS_REVISION`, `MASTERED`), flags weak topics (`masteryScore < 60` or `repeatedMistakes >= 2`), dynamically steps difficulty (`FOUNDATIONAL` / `INTERMEDIATE` / `ADVANCED`), tracks genuine study streaks, and generates prioritized remediation study plans.
- **AI Quiz & Assessment Engine:** Generates MCQ and Short-Answer quizzes (`ADAPTIVE` or manual difficulty), evaluates short answers via Gemini (or keyword rubric fallback when no API key is configured), stores full attempt history and per-question feedback, and routes missed concepts into the Mistake Notebook.
- **Learning Analytics & Progress Reports:** Interactive Recharts visualizations, subject mastery heatmap, topic mastery ledger, and downloadable `.txt` progress reports.
- **Settings & Light/Dark Appearance:** Profile preferences (`languagePreference`, `grade`, `targetSubjects`, `learningGoal`), interactive Light/Dark workspace theme selector, and secure password rotation.
- **Admin Command Center:** Protected `ADMIN` workspace with live PostgreSQL telemetry, user management (activate/deactivate accounts), subject statistics, recent student assessment logs, and system health diagnostics.

### Demonstration & Sample Curriculum Datasets (`frontend/src/data/`)
> *Transparency Note: To provide a complete Learning OS experience out of the box, the catalog cards, baseline charts, and community datasets below rely on structured sample datasets in `frontend/src/data/`, visibly badged in the UI alongside live PostgreSQL metrics.*

- **AI Learning Studio Catalog:** 12 sample courses (including *Mathematics Mastery*, *Physics Fundamentals*, *Chemistry Explorer*, *Biology Essentials*, *English Communication*, and *Computer Science Foundations*) and 72 interactive lessons with chapter walkthroughs, checkpoints, and downloadable Markdown notes.
- **Curated Practice & Mock Exams:** 108-question curated practice bank, 4 timed mock exams with countdown auto-submit, question navigator, review flags, and an interactive Mistake Notebook for retrying missed questions.
- **Flashcards, Notes & Knowledge Map:** 3D-flip spaced-repetition flashcards (`Again` / `Hard` / `Good` / `Easy`), Markdown notes workspace, and hierarchical `Subject -> Chapter -> Topic` Knowledge Map combining live PostgreSQL topic scores with curriculum structure.
- **Gamification & Community:** XP points, levels, achievement badges, daily/weekly challenges, sample cohort leaderboard + live user rank, and study groups.
- **Global Command Palette & Notifications:** `Ctrl+K` / `⌘K` search palette, collapsible dark navy sidebar, and workspace notifications.

---

## How the AI Tutoring Workflow Works

1. **Learner Input:** A student selects a subject, topic, grade, difficulty, language (`ENGLISH`, `HINDI`, `GUJARATI`), and tutor personality, then asks a question or clicks a pedagogical action (`Explain Simpler`, `Show Example`, `Step-by-Step`, `Practice`).
2. **Context Assembly (`tutor.routes.ts`):** The backend loads the learner's `StudentProfile`, weak `LearningProgress` rows (`needsRevision` or `< 60%`), recent conversation history, and any attached Olostep `LearningResource` excerpts.
3. **Server-Side AI Generation (`gemini.service.ts`):** Sends a structured system prompt to Google Gemini (`@google/genai`) requiring JSON output with `reply`, `detectedGaps`, `suggestedNextStep`, and `followUpPrompts`. If `GEMINI_API_KEY` is not set, the backend transparently uses its local `adaptive-fallback` engine (`aiProvider: "adaptive-fallback"`).
4. **Persistence & Next Step:** Both messages and newly detected knowledge gaps are persisted in PostgreSQL (`Conversation`, `Message`), daily activity is logged (`DailyActivity`), and the student can immediately launch an adaptive quiz or save explanations to Notes.

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, React Router v7, Recharts, Lucide Icons
- **Backend:** Node.js, Express.js, TypeScript, Zod, Helmet, Express Rate Limit, `bcryptjs`, `jsonwebtoken`, `@google/genai`
- **Database:** PostgreSQL 17 with Prisma ORM (`backend/prisma/schema.prisma`)
- **Testing:** Vitest, Supertest, Keploy v2 HTTP YAML suite

---

## Frontend & Backend Architecture

![OneTutor System Architecture](./docs/architecture-diagram.svg)

> See [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) for detailed component diagrams, the closed-loop tutoring sequence, database relationships, and security boundaries.

```text
a-tutor-for-every-learner/
├── start-dev.ps1                # One-command Windows first-run setup & launcher
├── backend/
│   ├── keploy/                  # Keploy v2 keploy.yaml & HTTP YAML test cases
│   ├── prisma/
│   │   ├── migrations/          # PostgreSQL SQL migrations (init + sponsor_integrations)
│   │   ├── schema.prisma        # 16 relational models, enums, constraints & indexes
│   │   └── seed.ts              # Curriculum subjects/topics + demo Student & Admin accounts
│   ├── scripts/
│   │   ├── dev-db.ts            # Local UTF-8 Embedded PostgreSQL runner
│   │   ├── bootstrap-db.ts      # Init DB, apply migrations, and seed data
│   │   ├── run-tests.ts         # Isolated PostgreSQL + Vitest runner
│   │   └── run-keploy-tests.ts  # Isolated PostgreSQL + Keploy YAML test runner
│   ├── src/
│   │   ├── config/env.ts        # Zod-validated environment configuration
│   │   ├── lib/prisma.ts        # Prisma client singleton
│   │   ├── middleware/          # JWT + tokenVersion auth, RBAC, rate limiters, error handler
│   │   ├── routes/              # auth, profile, subjects, tutor, quizzes, progress, study-plans, research, automation, integrations, admin, health
│   │   └── services/            # gemini.service, adaptive.service, olostep.service, n8n.service, studyPlan.service
│   └── tests/                   # Vitest + Supertest integration & unit tests
├── frontend/
│   └── src/
│       ├── components/          # Collapsible Sidebar, TopBar, CommandPalette, UI primitives, RichTutorContent
│       ├── context/             # AuthContext, ThemeContext, ToastContext, LearningOSContext
│       ├── data/                # Typed demo courses (12/72), question bank (108), community datasets
│       └── pages/               # Route-split pages: Landing, Auth, Home, Tutor, Studio, Practice, Intelligence, Community, Admin
├── deploy/                      # Caddyfile.xyz, nginx-xyz.conf, docker-compose.xyz.yml
├── docs/
│   ├── API.md                   # REST API documentation
│   ├── ARCHITECTURE.md          # Detailed system architecture & Mermaid diagrams
│   ├── architecture-diagram.svg # Vector architecture overview diagram
│   └── screenshots/             # Genuine UI captures from running localhost app
└── n8n/workflows/               # Exportable n8n workflow JSON templates
```

---

## Database Information

PostgreSQL relational schema managed via Prisma ORM (`backend/prisma/schema.prisma`):
- **Core Models:** `User`, `StudentProfile`, `Subject`, `Topic`, `Conversation`, `Message`, `Quiz`, `Question`, `QuizAttempt`, `StudentAnswer`, `LearningProgress`, `StudyPlan`, `DailyActivity`
- **Integration & Governance Models:** `LearningResource` (Olostep references), `AutomationLog` (n8n delivery audit), `AgentApprovalTask` (human-in-the-loop approvals)

---

## Installation & Environment Setup

### Prerequisites
- **Node.js 20+** and **npm**
- **PostgreSQL 15+** *(optional locally—built-in `embedded-postgres` scripts allow running PostgreSQL directly via npm without manual DB installation)*
- Optional API Keys: **Google Gemini API Key**, **Olostep API Key**, **n8n Webhook URL**

### 1. Install Dependencies
```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Variables
Copy `backend/.env.example` to `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:5432/tutor_db?schema=public"
JWT_SECRET="replace-with-a-strong-64-char-random-secret-in-production"
JWT_EXPIRES_IN="7d"
GEMINI_API_KEY="your-google-gemini-api-key"
GEMINI_MODEL="gemini-3.5-flash-lite"
OLOSTEP_API_KEY="your-olostep-api-key"
N8N_WEBHOOK_URL="https://your-n8n-instance.app.n8n.cloud/webhook/onetutor-events"
N8N_WEBHOOK_SECRET="replace-with-shared-n8n-webhook-secret"
PORT=5000
CORS_ORIGIN="http://localhost:5173"
```

---

## Running Locally

### Option A: One-Command Setup (Windows PowerShell)
From the repository root, run the hardened startup script. It verifies Node.js, initializes `backend/.env` from `backend/.env.example` if missing, installs dependencies when absent, generates Prisma Client, initializes and seeds Embedded PostgreSQL on first run, and launches database, backend (`:5000`), and frontend (`:5173`):
```powershell
.\start-dev.ps1
```

### Option B: Manual Setup
#### 1. Initialize & Seed PostgreSQL
**Using built-in Embedded PostgreSQL:**
```bash
cd backend
npx prisma generate
npx tsx scripts/bootstrap-db.ts
npm run dev:db
```
*(Or against your own PostgreSQL instance: `npx prisma generate && npx prisma migrate deploy && npm run prisma:seed`.)*

#### 2. Start Backend & Frontend
```bash
# Terminal 1 (backend/)
npm run dev

# Terminal 2 (frontend/)
npm run dev
```
Open **http://localhost:5173**.

**Seeded Demo Credentials:**
- **Student:** `student@onetutor.edu` / `Student@123`
- **Admin:** `admin@onetutor.edu` / `Admin@123`

---

## Testing Instructions

Run the automated Vitest + Supertest integration suite (automatically boots an isolated UTF-8 PostgreSQL instance, applies migrations, and seeds data):
```bash
cd backend
npm run test:db
```

Run the Keploy v2 HTTP YAML API test suite:
```bash
cd backend
npm run test:keploy
```

Build both production bundles:
```bash
cd backend && npm run build
cd ../frontend && npm run build
```

---

## Hackathon Sponsor Integrations

- **Google Gemini (`GEMINI_API_KEY`):** Powers adaptive Socratic tutoring, 4 tutor personalities, multilingual responses, quiz generation, and short-answer evaluation ([gemini.service.ts](backend/src/services/gemini.service.ts)). **Fallback behavior:** When `GEMINI_API_KEY` is unset (the default local configuration), the platform runs transparently in **`adaptive-fallback` mode** (`aiProvider: "adaptive-fallback"`), preserving the full PostgreSQL-backed tutoring and assessment flow; live Gemini responses activate automatically once a valid key is supplied, and Gemini integration paths are tested in `backend/tests/integrations.test.ts` using local HTTP mocks.
- **Olostep (`OLOSTEP_API_KEY`):** Searches permitted public websites (`/v1/searches`) and extracts Markdown content (`/v1/scrapes`) into `LearningResource` records to ground AI Tutor explanations with clickable source citations ([olostep.service.ts](backend/src/services/olostep.service.ts)). Requires an `OLOSTEP_API_KEY` for live requests and is verified with local HTTP mocks in automated tests.
- **n8n (`N8N_WEBHOOK_URL`, `N8N_WEBHOOK_SECRET`):** Automates daily study reminders, weekly progress reports, weak-topic revision alerts, quiz completion notifications, and study plan syncs ([n8n.service.ts](backend/src/services/n8n.service.ts), [n8n/workflows/](n8n/workflows/)). Deliveries are audited in `AutomationLog` and tested against local HTTP webhook mocks when no live n8n URL is configured.
- **Keploy:** Defines `api.keploy.io/v1beta1` `kind: Http` test specs in [backend/keploy/](backend/keploy/) with repeatable execution via `npm run test:keploy`.
- **Bitsbee Ops (Optional):** Investigated `ops.homingo.co.in`; because no public third-party REST orchestration API exists, it is documented as optional alongside a local PostgreSQL-backed human-supervised `AgentApprovalTask` approval queue (`/api/integrations/approvals`).
- **.xyz Domain Readiness:** Reverse-proxy & automatic TLS templates provided in [deploy/](deploy/) (`Caddyfile.xyz`, `nginx-xyz.conf`, `docker-compose.xyz.yml`). No `.xyz` domain is currently registered or deployed.

---

## Screenshots

All screenshots below were captured directly from the live running OneTutor application at `http://localhost:5173`.

### Landing Page
![OneTutor Landing Page](./docs/screenshots/01-landing-page.png)

### Home Command Center
![OneTutor Home Command Center](./docs/screenshots/02-home-command-center.png)

### AI Tutor Studio
![OneTutor AI Tutor Studio](./docs/screenshots/03-ai-tutor-studio.png)

### Quiz Arena
![OneTutor Quiz Arena](./docs/screenshots/04-quiz-arena.png)

### Interactive Knowledge Map
![OneTutor Interactive Knowledge Map](./docs/screenshots/05-knowledge-map.png)

---

## Future Improvements

1. Expanded multilingual voice & regional curriculum support beyond English, Hindi, and Gujarati.
2. Richer curriculum subject packs and automated prerequisite graph generation.
3. Institutional classroom/cohort dashboards and LMS (LTI / Google Classroom) sync.
4. Long-term longitudinal retention modeling across semesters.

---

## Hackathon Project Description

Developed as a full-stack technical EdTech project for the **Smart India Hackathon**, **OneTutor — A Tutor for Every Learner** addresses the gap between passive content-delivery apps and real 1-on-1 human tutoring. By combining a closed-loop diagnostic workflow (`Diagnose -> Explain -> Practice -> Verify -> Adapt`) with PostgreSQL-backed mastery tracking and adaptive AI explanations, OneTutor ensures learners build genuine, verifiable understanding rather than merely accumulating screen time.

- **Project Presentation Deck:** [ONETUTOR — A Tutor for Every Learner (PDF)](<./docs/ONETUTOR — A Tutor for Every Learner (2).pdf>)
