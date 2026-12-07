# OneTutor — System Architecture & Data Flow

![OneTutor System Architecture](./architecture-diagram.svg)

## 1. Four-Layer Architecture

OneTutor separates presentation, authenticated API orchestration, AI/adaptive pedagogy, and relational persistence into four modular layers:

```mermaid
flowchart TB
    subgraph Client["1. Client Layer — React + TypeScript + Vite + Tailwind CSS"]
        UI["Learning OS UI (25+ Routes · Light/Dark · ⌘K Command Palette)"]
        Ctx["AuthContext · ThemeContext · ToastContext · LearningOSContext"]
        UI --> Ctx
    end

    subgraph API["2. Backend API Layer — Node.js + Express + TypeScript"]
        Sec["Helmet · CORS · Rate Limiters · Zod Validation"]
        Auth["JWT + DB tokenVersion Auth · RBAC (STUDENT / ADMIN)"]
        Routes["REST Routes: /auth /profile /subjects /tutor /quizzes /progress /study-plans /research /automation /integrations /admin"]
        Sec --> Auth --> Routes
    end

    subgraph Services["3. AI & Adaptive Intelligence Services (Server-Side Only)"]
        Gem["Gemini Service (@google/genai + adaptive-fallback)"]
        Adap["Adaptive Mastery Engine (Accuracy · Difficulty · Consistency · Mistake Penalty)"]
        Olo["Olostep Service (POST /v1/searches · /v1/scrapes)"]
        N8n["n8n Webhook Dispatcher (Reminders · Reports · Alerts)"]
    end

    subgraph Data["4. Persistence Layer — PostgreSQL 17 + Prisma ORM"]
        DB[("PostgreSQL 17 · 16 Relational Models")]
    end

    Ctx -->|HTTPS / JSON + Bearer JWT| Sec
    Routes --> Gem
    Routes --> Adap
    Routes --> Olo
    Routes --> N8n
    Routes --> DB
    Adap --> DB
    N8n --> DB
```

---

## 2. Closed-Loop Intelligent Tutoring Workflow

Every tutoring and assessment interaction feeds into a persistent diagnostic loop rather than a stateless Q&A chat:

```mermaid
flowchart LR
    A["1. Diagnose<br/>Inspect mistakes, gaps & mastery"] --> B["2. Explain<br/>Adapt depth, personality & EN/HI/GU"]
    B --> C["3. Practice<br/>Generate MCQ + Short-Answer quiz"]
    C --> D["4. Verify<br/>Grade answers & compute masteryScore"]
    D --> E["5. Adapt<br/>Update difficulty & StudyPlan"]
    E --> A
```

---

## 3. Security & Request Boundary

1. **Zero Frontend Secrets:** `GEMINI_API_KEY`, `OLOSTEP_API_KEY`, `N8N_WEBHOOK_SECRET`, and `JWT_SECRET` live strictly on the Node.js server (`backend/src/config/env.ts`).
2. **Stateful Token Revocation:** `User.tokenVersion` in PostgreSQL is embedded in every JWT and checked in `requireAuth`; signing out or changing passwords immediately invalidates older tokens.
3. **Role Isolation:** Administrative analytics and user-management routes (`/api/admin/*`) enforce `requireRole('ADMIN')`.
4. **Honest Integration Telemetry:** If external keys are absent (`GEMINI_API_KEY`, `OLOSTEP_API_KEY`, `N8N_WEBHOOK_URL`), the API explicitly reports `adaptive-fallback` or `NOT_CONFIGURED` / `503` without fabricating external successes.
