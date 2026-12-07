import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  Flame,
  Sparkles,
  Target,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { ProgressOverview, StudyPlanItem } from '../types';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';

export function DashboardPage() {
  const { user } = useAuth();
  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [plans, setPlans] = useState<StudyPlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    try {
      const [ov, sp] = await Promise.all([
        apiRequest<ProgressOverview>('/progress/overview'),
        apiRequest<{ studyPlans: StudyPlanItem[] }>('/study-plans'),
      ]);
      setOverview(ov);
      setPlans(sp.studyPlans);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const togglePlan = async (plan: StudyPlanItem) => {
    try {
      const data = await apiRequest<{ studyPlan: StudyPlanItem }>(`/study-plans/${plan.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isCompleted: !plan.isCompleted }),
      });
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? data.studyPlan : p)));
    } catch {
      // Ignore transient error
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !overview) {
    return (
      <Card className="p-6">
        <p className="text-sm font-medium text-rose-600">{error || 'Unable to load dashboard'}</p>
        <Button onClick={loadDashboard} className="mt-3" size="sm">
          Retry
        </Button>
      </Card>
    );
  }

  const dailyGoal = overview.profile?.dailyQuestionGoal ?? 10;
  const dailyDone = overview.todayActivity.questionsAnswered;
  const dailyPct = Math.min(100, Math.round((dailyDone / Math.max(1, dailyGoal)) * 100));

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-950 via-blue-950 to-purple-950 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200">
              <Sparkles className="h-3.5 w-3.5 text-purple-300" />
              {user?.profile?.grade ?? 'Grade 8'} · {user?.profile?.preferredLanguage ?? 'ENGLISH'}
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
              Welcome back, {user?.fullName.split(' ')[0]}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-slate-300">
              Goal: {overview.profile?.learningGoals ?? 'Build deep conceptual mastery.'}
            </p>
          </div>

          {/* Daily Goal Meter */}
          <div className="min-w-[240px] rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-blue-100">
              <span>Daily Mastery Goal</span>
              <span>
                {dailyDone} / {dailyGoal} questions
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-400 to-purple-400 transition-all duration-500"
                style={{ width: `${dailyPct}%` }}
              />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-1">
                <Flame className="h-3.5 w-3.5 text-amber-400" />
                {overview.summary.currentStreak} day streak
              </span>
              <span>{overview.todayActivity.tutorMessages} tutor chats today</span>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Verified Mastery
            </span>
            <Award className="h-5 w-5 text-blue-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950">
            {overview.summary.overallMastery}%
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Computed from accuracy & quiz consistency
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Quiz Accuracy
            </span>
            <Target className="h-5 w-5 text-purple-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950">
            {overview.summary.overallAccuracy}%
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {overview.summary.totalCorrect} / {overview.summary.totalQuestionsAnswered} questions
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Topics Mastered
            </span>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950">
            {overview.summary.topicsMastered}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {overview.summary.topicsInProgress} currently in progress
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Needs Revision
            </span>
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950">
            {overview.summary.topicsNeedingRevision}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {overview.summary.quizzesCompleted} assessments completed
          </p>
        </Card>
      </div>

      {/* Main 2-column Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: Adaptive Recommendation + Weak Topics */}
        <div className="space-y-6 lg:col-span-7">
          {overview.recommendations.nextLesson && (
            <Card className="overflow-hidden border-blue-200/80 bg-gradient-to-br from-white to-blue-50/40">
              <CardHeader
                title="Adaptive Next Step"
                subtitle="Recommended by your adaptive learning engine"
                action={
                  <Badge tone="purple">
                    {overview.recommendations.nextLesson.difficulty}
                  </Badge>
                }
              />
              <div className="p-6">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  {overview.recommendations.nextLesson.subjectName}
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-slate-950">
                  {overview.recommendations.nextLesson.topicTitle}
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  {overview.recommendations.nextLesson.reason}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    to={`/app/tutor?subjectId=${overview.recommendations.nextLesson.subjectId}&topicId=${overview.recommendations.nextLesson.topicId}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-purple-700"
                  >
                    <Bot className="h-4 w-4" /> Learn with AI Tutor
                  </Link>
                  <Link
                    to={`/app/quizzes?subjectId=${overview.recommendations.nextLesson.subjectId}&topicId=${overview.recommendations.nextLesson.topicId}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:border-blue-300 hover:bg-slate-50"
                  >
                    <Sparkles className="h-4 w-4 text-purple-600" /> Take Adaptive Quiz
                  </Link>
                </div>
              </div>
            </Card>
          )}

          {/* Weak Topics Flagged for Revision */}
          <Card>
            <CardHeader
              title="Concepts Needing Revision"
              subtitle="Topics with mastery below 60% or repeated mistakes"
              action={
                <Link
                  to="/app/analytics"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Full Analytics <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
            <div className="divide-y divide-slate-100">
              {overview.recommendations.weakTopics.length === 0 ? (
                <div className="p-6 text-sm text-slate-600">
                  No weak concepts flagged right now. Keep taking adaptive quizzes to verify
                  mastery across subjects!
                </div>
              ) : (
                overview.recommendations.weakTopics.map((wt) => (
                  <div
                    key={wt.topicId}
                    className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900">{wt.topicTitle}</span>
                        <Badge tone="amber">{wt.masteryScore}% mastery</Badge>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {wt.subjectName} · {wt.repeatedMistakes} repeated mistakes · Target:{' '}
                        {wt.recommendedDifficulty}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/app/tutor?subjectId=${wt.subjectId}&topicId=${wt.topicId}`}
                        className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      >
                        Review Gap
                      </Link>
                      <Link
                        to={`/app/quizzes?subjectId=${wt.subjectId}&topicId=${wt.topicId}`}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Re-test
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>

        {/* Right Column: Subject Mastery + Active Study Plan */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              title="Subject Mastery"
              subtitle="Progress across your curriculum"
              action={<BookOpen className="h-4 w-4 text-slate-400" />}
            />
            <div className="space-y-4 p-6">
              {overview.subjectAnalytics.map((sub) => (
                <div key={sub.subjectId}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">{sub.subjectName}</span>
                    <span className="font-medium text-slate-500">
                      {sub.masteredTopics}/{sub.totalTopics} mastered · {sub.averageMastery}%
                    </span>
                  </div>
                  <ProgressBar value={sub.averageMastery} />
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Your Study Plan"
              subtitle="Personalized priorities"
              action={
                <Link
                  to="/app/study-plan"
                  className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Manage All
                </Link>
              }
            />
            <div className="divide-y divide-slate-100">
              {plans.slice(0, 4).map((plan) => (
                <div key={plan.id} className="flex items-start gap-3 px-6 py-3.5">
                  <input
                    type="checkbox"
                    checked={plan.isCompleted}
                    onChange={() => togglePlan(plan)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-semibold ${
                        plan.isCompleted ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {plan.title}
                    </div>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{plan.description}</p>
                  </div>
                  <Badge
                    tone={
                      plan.priority === 'HIGH'
                        ? 'rose'
                        : plan.priority === 'MEDIUM'
                        ? 'blue'
                        : 'slate'
                    }
                  >
                    {plan.priority}
                  </Badge>
                </div>
              ))}
              {plans.length === 0 && (
                <div className="p-6 text-sm text-slate-500">
                  No active plan items yet. Visit Study Plan to auto-generate one!
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
