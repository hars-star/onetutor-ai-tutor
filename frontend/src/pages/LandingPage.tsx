import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  Bot,
  CheckCircle2,
  Globe,
  GraduationCap,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Target,
  Timer,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const SHOWCASE_TABS = [
  {
    id: 'tutor',
    label: 'AI Tutor Studio',
    headline: 'A patient Socratic mentor that finds the exact step where you are stuck',
    body: 'Switch between Patient Teacher, Exam Coach, Concept Explorer, and Socratic Mentor in English, Hindi, or Gujarati — grounded with live Olostep educational references.',
    metrics: ['4 Tutor Personalities', 'Olostep Web Citations', 'Save Directly to Notes'],
  },
  {
    id: 'mastery',
    label: 'Knowledge Intelligence',
    headline: 'Mastery verified by accuracy & transfer problems — never passive watch time',
    body: 'Visualize your Knowledge Map across subjects, chapters, and topics. Repeated mistakes automatically trigger adaptive difficulty adjustments and targeted Mistake Notebook drills.',
    metrics: ['Topic Mastery Heatmap', 'Mistake Notebook', 'Spaced Flashcards'],
  },
  {
    id: 'arena',
    label: 'Exam Prep Arena',
    headline: 'Timed mock exams, AI-generated adaptive quizzes, and instant rubric feedback',
    body: 'Evaluate both multiple-choice and conceptual short-answer responses with Gemini semantic grading, full question navigators, and automated n8n revision reminders.',
    metrics: ['108+ Question Bank', 'AI Short-Answer Grading', 'Timed Mock Simulator'],
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState(SHOWCASE_TABS[0].id);

  const currentTab = SHOWCASE_TABS.find((t) => t.id === activeTab) ?? SHOWCASE_TABS[0];

  return (
    <div className="min-h-screen bg-white text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 shadow-lg shadow-blue-600/20">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-slate-950 dark:text-white">
                OneTutor
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 dark:text-slate-400 sm:block">
                Learning Operating System
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              onClick={toggleTheme}
              aria-label="Toggle Theme"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-900 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>
            {user ? (
              <Link
                to="/app/home"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-violet-700"
              >
                Open Learning OS <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-violet-700"
                >
                  Start Free <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#070B19] via-[#0D1530] to-[#161A42] py-20 text-white sm:py-28">
        <div className="pointer-events-none absolute inset-0 opacity-35">
          <div className="absolute -top-32 left-1/4 h-[420px] w-[420px] rounded-full bg-blue-600 blur-3xl" />
          <div className="absolute -bottom-24 right-1/5 h-[420px] w-[420px] rounded-full bg-violet-600 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-500/10 px-4 py-1.5 text-xs font-semibold text-blue-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-300" />
              OneTutor 2.0 · Powered by Google Gemini, Olostep & n8n
            </div>
            <h1 className="mt-6 font-display text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
              Every mind is different.{' '}
              <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-violet-400 bg-clip-text text-transparent">
                Every learning journey should be too.
              </span>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-slate-300">
              A complete AI-powered Learning Operating System that pinpoints where a learner is
              stuck, adapts explanations in English, Hindi, or Gujarati, and proves real mastery
              through interactive lessons, timed mock exams, and spaced repetition.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to={user ? '/app/home' : '/register'}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-violet-600 px-6 py-3.5 text-base font-semibold text-white shadow-xl shadow-blue-600/30 hover:from-blue-600 hover:to-violet-700"
              >
                {user ? 'Launch Workspace' : 'Create Student Account'} <ArrowRight className="h-5 w-5" />
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-6 py-3.5 text-base font-semibold text-white hover:bg-slate-800"
              >
                Explore Demo Workspace
              </Link>
            </div>
          </div>

          {/* Interactive Workspace Showcase */}
          <div className="mt-16 rounded-3xl border border-slate-700/80 bg-slate-900/90 p-6 shadow-2xl backdrop-blur sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div className="flex flex-wrap gap-2">
                {SHOWCASE_TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                      activeTab === t.id
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow'
                        : 'bg-slate-800/70 text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-300">
                Live PostgreSQL + AI Backend Connected
              </span>
            </div>

            <div className="mt-6 grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <h2 className="font-display text-2xl font-bold text-white">{currentTab.headline}</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">{currentTab.body}</p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  {currentTab.metrics.map((m) => (
                    <span
                      key={m}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1 text-xs font-semibold text-blue-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-slate-950/90 p-5 lg:col-span-6">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-blue-300">OneTutor Live Preview</span>
                  <span>Grade 9 · Physics & Algebra</span>
                </div>
                <div className="mt-4 space-y-3 text-xs">
                  <div className="rounded-xl bg-slate-900 p-3 text-slate-200">
                    <span className="font-bold text-blue-400">Learner:</span> I keep mixing up
                    opposing forces when calculating acceleration.
                  </div>
                  <div className="rounded-xl border border-violet-500/30 bg-gradient-to-br from-blue-950/80 to-violet-950/80 p-3 text-slate-100">
                    <span className="font-bold text-violet-300">Exam Coach AI:</span> Always draw a
                    1-line net force check first: <code className="text-blue-300">F_net = F_right - F_left</code>.
                    Only then divide by mass!
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Product Pillars */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: Bot,
              title: '4-Personality AI Tutor',
              desc: 'Choose Patient Teacher, Exam Coach, Concept Explorer, or Socratic Mentor with formula/code formatting and Olostep web citations.',
            },
            {
              icon: Layers,
              title: '12 Courses · 72 Lessons',
              desc: 'Interactive lessons with chapter walkthroughs, video checkpoints, downloadable Markdown notes, and instant flashcard generation.',
            },
            {
              icon: Timer,
              title: 'Exam Prep & Mistake Notebook',
              desc: 'Timed mock exams with auto-submit, question navigator, review flags, and an intelligent Mistake Notebook to retry weak spots.',
            },
            {
              icon: Target,
              title: 'Visual Knowledge Map',
              desc: 'Inspect Subject → Chapter → Topic mastery heatmaps and pinpoint prerequisite knowledge gaps.',
            },
            {
              icon: Award,
              title: 'XP, Streaks & Spaced Flashcards',
              desc: 'Earn XP through verified mastery, compete on cohort leaderboards, and review 3D-flip flashcards with confidence scheduling.',
            },
            {
              icon: Globe,
              title: 'Multilingual & Automated',
              desc: 'Native English, Hindi, and Gujarati support plus n8n study reminders, weekly reports, and Keploy-tested APIs.',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/15 to-violet-500/15 text-blue-600 dark:text-blue-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-display text-lg font-bold text-slate-950 dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Bar */}
      <footer className="border-t border-slate-200 bg-slate-50 py-10 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <BarChart3 className="h-4 w-4 text-blue-600" />
            <span>OneTutor 2.0 — Every mind is different. Every learning journey should be too.</span>
          </div>
          <div className="flex gap-3">
            <Link to="/login" className="text-xs font-semibold text-blue-600 hover:underline">
              Demo Login
            </Link>
            <Link to="/register" className="text-xs font-semibold text-violet-600 hover:underline">
              Create Account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
