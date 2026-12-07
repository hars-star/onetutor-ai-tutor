import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CalendarClock,
  CheckCircle2,
  Flame,
  MessageSquare,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Conversation, ProgressOverview, QuizAttempt, StudyPlanItem } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLearningOS } from '../context/LearningOSContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { DEMO_COURSES } from '../data/coursesData';
import { DEMO_30_DAY_ACTIVITY, DEMO_ACHIEVEMENTS, DEMO_EXAM_COUNTDOWNS } from '../data/communityData';

export function HomeCommandCenterPage() {
  const { user } = useAuth();
  const { xp, completedLessonIds, enrolledCourseIds } = useLearningOS();

  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [plans, setPlans] = useState<StudyPlanItem[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [recentQuizzes, setRecentQuizzes] = useState<QuizAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<ProgressOverview>('/progress/overview'),
      apiRequest<{ studyPlans: StudyPlanItem[] }>('/study-plans'),
      apiRequest<{ conversations: Conversation[] }>('/tutor/conversations'),
      apiRequest<{ attempts: QuizAttempt[] }>('/quizzes/history'),
    ])
      .then(([ov, sp, cv, qh]) => {
        setOverview(ov);
        setPlans(sp.studyPlans);
        setConversations(cv.conversations);
        setRecentQuizzes(qh.attempts);
      })
      .finally(() => setLoading(false));
  }, []);

  const togglePlan = async (plan: StudyPlanItem) => {
    const data = await apiRequest<{ studyPlan: StudyPlanItem }>(`/study-plans/${plan.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCompleted: !plan.isCompleted }),
    });
    setPlans((prev) => prev.map((p) => (p.id === plan.id ? data.studyPlan : p)));
  };

  if (loading || !overview) {
    return (
      <div className="space-y-6">
        <div className="h-44 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />
          ))}
        </div>
      </div>
    );
  }

  const level = Math.floor(xp / 500) + 1;
  const dailyGoal = overview.profile?.dailyQuestionGoal ?? 10;
  const dailyDone = overview.todayActivity.questionsAnswered;
  const dailyPct = Math.min(100, Math.round((dailyDone / Math.max(1, dailyGoal)) * 100));
  const weeklyChartData = DEMO_30_DAY_ACTIVITY.slice(-7);

  const enrolledCourses = DEMO_COURSES.filter((c) => enrolledCourseIds.includes(c.id)).slice(0, 3);
  const initials = (user?.fullName || 'OT')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="space-y-6">
      {/* Editorial Hero Command Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#09112B] via-[#172554] to-[#3B0764] p-6 text-white shadow-xl sm:p-8">
        <div className="flex flex-col justify-between gap-6 xl:flex-row xl:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-500 font-display text-xl font-extrabold text-white shadow-lg">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold text-blue-200">
                  Level {level} Scholar
                </span>
                <span className="rounded-full bg-white/10 px-3 py-0.5 text-xs font-semibold text-violet-200">
                  {user?.profile?.grade ?? 'Grade 9'} · {user?.profile?.preferredLanguage ?? 'ENGLISH'}
                </span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                Good morning, {user?.fullName.split(' ')[0]}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-slate-300">
                {user?.profile?.learningGoals ?? 'Every mind is different. Focus on true conceptual mastery today.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:min-w-[340px]">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-300">
                <Flame className="h-3.5 w-3.5" /> Streak
              </div>
              <div className="mt-1 font-display text-2xl font-extrabold">
                {overview.summary.currentStreak}d
              </div>
              <div className="text-[10px] text-slate-300">Best: {overview.summary.longestStreak}d</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-blue-300">
                <Zap className="h-3.5 w-3.5" /> Total XP
              </div>
              <div className="mt-1 font-display text-2xl font-extrabold">{xp}</div>
              <div className="text-[10px] text-slate-300">Level {level}</div>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                <Target className="h-3.5 w-3.5" /> Daily Goal
              </div>
              <div className="mt-1 font-display text-2xl font-extrabold">{dailyPct}%</div>
              <div className="text-[10px] text-slate-300">
                {dailyDone}/{dailyGoal} Qs
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Primary KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Verified Mastery</span>
            <Award className="h-4.5 w-4.5 text-blue-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
            {overview.summary.overallMastery}%
          </div>
          <p className="mt-1 text-xs text-slate-500">Accuracy-weighted live score</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Quiz Accuracy</span>
            <Target className="h-4.5 w-4.5 text-violet-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
            {overview.summary.overallAccuracy}%
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {overview.summary.totalCorrect} / {overview.summary.totalQuestionsAnswered} answered
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Lessons Completed</span>
            <BookOpen className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
            {completedLessonIds.length}
          </div>
          <p className="mt-1 text-xs text-slate-500">Across {enrolledCourses.length} active courses</p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Assessments Taken</span>
            <Sparkles className="h-4.5 w-4.5 text-amber-500" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
            {overview.summary.quizzesCompleted}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {overview.summary.topicsNeedingRevision} topics flagged for revision
          </p>
        </Card>
      </div>

      {/* Charts Row: Weekly Activity + Subject Mastery */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Weekly Study Activity"
            subtitle="Questions solved & focus minutes (includes 30-day demo baseline)"
            action={<Badge tone="blue">Demo Baseline + Live</Badge>}
          />
          <div className="h-64 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={weeklyChartData}>
                <defs>
                  <linearGradient id="xpGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="questions"
                  name="Questions"
                  stroke="#2563EB"
                  strokeWidth={2.5}
                  fill="url(#xpGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="minutes"
                  name="Focus Mins"
                  stroke="#7C3AED"
                  strokeWidth={2}
                  fillOpacity={0}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Subject Mastery Breakdown"
            subtitle="Live PostgreSQL mastery % across subjects"
            action={
              <Link to="/app/knowledge-map" className="text-xs font-semibold text-blue-600 hover:underline">
                Knowledge Map →
              </Link>
            }
          />
          <div className="h-64 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview.subjectAnalytics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="subjectName" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="averageMastery" name="Mastery %" fill="#2563EB" radius={[6, 6, 0, 0]} />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#7C3AED" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Continue Learning + AI Recommendations + Upcoming Exams */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          {/* Continue Learning */}
          <Card>
            <CardHeader
              title="Continue Learning"
              subtitle="Pick up where you left off in your enrolled courses"
              action={
                <Link to="/app/courses" className="text-xs font-semibold text-blue-600 hover:underline">
                  All 12 Courses →
                </Link>
              }
            />
            <div className="grid gap-4 p-6 sm:grid-cols-3">
              {enrolledCourses.map((course) => {
                const doneCount = course.lessons.filter((l) =>
                  completedLessonIds.includes(l.id)
                ).length;
                const pct = Math.round((doneCount / course.lessons.length) * 100);
                const nextLesson =
                  course.lessons.find((l) => !completedLessonIds.includes(l.id)) ??
                  course.lessons[0];

                return (
                  <Link
                    key={course.id}
                    to={`/app/lessons/${nextLesson.id}`}
                    className="group rounded-2xl border border-slate-200 p-4 transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-800"
                  >
                    <div
                      className={`h-2 w-12 rounded-full bg-gradient-to-r ${course.accentGradient}`}
                    />
                    <div className="mt-3 text-[11px] font-bold uppercase text-blue-600 dark:text-blue-400">
                      {course.subjectName}
                    </div>
                    <div className="mt-1 font-display text-sm font-bold text-slate-950 group-hover:text-blue-600 dark:text-white">
                      {course.title}
                    </div>
                    <p className="mt-1 truncate text-[11px] text-slate-500">
                      Next: {nextLesson.title}
                    </p>
                    <div className="mt-3">
                      <ProgressBar value={pct} heightClass="h-1.5" />
                      <div className="mt-1 text-[10px] font-semibold text-slate-500">
                        {doneCount}/{course.lessons.length} lessons · {pct}%
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>

          {/* AI Recommendation & Missions */}
          <Card>
            <CardHeader
              title="Today's Personalized Missions"
              subtitle="Adaptive tasks synced with your weak topics and daily goals"
              action={
                <Link to="/app/study-plan" className="text-xs font-semibold text-blue-600 hover:underline">
                  Open Study Planner →
                </Link>
              }
            />
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {overview.recommendations.nextLesson && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-blue-50/50 px-6 py-4 dark:bg-blue-950/20">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="purple">AI Next Lesson</Badge>
                      <span className="text-xs font-bold text-slate-900 dark:text-white">
                        {overview.recommendations.nextLesson.topicTitle}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {overview.recommendations.nextLesson.reason}
                    </p>
                  </div>
                  <Link
                    to={`/app/tutor?subjectId=${overview.recommendations.nextLesson.subjectId}&topicId=${overview.recommendations.nextLesson.topicId}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    <Bot className="h-3.5 w-3.5" /> Launch Tutor
                  </Link>
                </div>
              )}

              {plans.slice(0, 4).map((plan) => (
                <div key={plan.id} className="flex items-start gap-3 px-6 py-3.5">
                  <input
                    type="checkbox"
                    checked={plan.isCompleted}
                    onChange={() => togglePlan(plan)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-bold ${
                        plan.isCompleted
                          ? 'text-slate-400 line-through'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {plan.title}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{plan.description}</p>
                  </div>
                  <Badge tone={plan.priority === 'HIGH' ? 'rose' : 'blue'}>{plan.priority}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right Column: Exam Countdown, Recent Tutor, Recent Quizzes, Achievements */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader
              title="Upcoming Exam Countdown"
              subtitle="Sample schedule & readiness targets"
              action={<CalendarClock className="h-4 w-4 text-purple-600" />}
            />
            <div className="space-y-3 p-5">
              {DEMO_EXAM_COUNTDOWNS.map((ex) => {
                const daysLeft = Math.max(
                  1,
                  Math.ceil((new Date(ex.targetDate).getTime() - Date.now()) / 86400000)
                );
                return (
                  <div
                    key={ex.id}
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">{ex.title}</span>
                      <Badge tone={daysLeft <= 7 ? 'amber' : 'blue'}>{daysLeft} days left</Badge>
                    </div>
                    <div className="mt-2 flex items-center gap-3">
                      <div className="flex-1">
                        <ProgressBar value={ex.readinessPct} heightClass="h-1.5" />
                      </div>
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">
                        {ex.readinessPct}% ready
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Recent AI Tutor & Quizzes"
              action={
                <Link to="/app/tutor" className="text-xs font-semibold text-blue-600 hover:underline">
                  Open Tutor <ArrowRight className="inline h-3 w-3" />
                </Link>
              }
            />
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {conversations.slice(0, 2).map((c) => (
                <Link
                  key={c.id}
                  to={`/app/tutor?subjectId=${c.subjectId ?? ''}&topicId=${c.topicId ?? ''}`}
                  className="flex items-center justify-between gap-2 px-5 py-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <MessageSquare className="h-4 w-4 shrink-0 text-blue-600" />
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                      {c.title}
                    </span>
                  </div>
                  <Badge tone="slate">{c.language}</Badge>
                </Link>
              ))}
              {recentQuizzes.slice(0, 2).map((q) => (
                <Link
                  key={q.id}
                  to="/app/quizzes"
                  className="flex items-center justify-between gap-2 px-5 py-3 text-xs hover:bg-slate-50 dark:hover:bg-slate-800/50"
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                      {q.quiz.title}
                    </span>
                  </div>
                  <Badge tone={q.percentage >= 80 ? 'green' : 'amber'}>{q.percentage}%</Badge>
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Achievement Showcase"
              action={
                <Link to="/app/achievements" className="text-xs font-semibold text-blue-600 hover:underline">
                  View All →
                </Link>
              }
            />
            <div className="grid grid-cols-2 gap-3 p-5">
              {DEMO_ACHIEVEMENTS.slice(0, 4).map((ach) => (
                <div
                  key={ach.id}
                  className={`rounded-xl border p-3 text-xs ${
                    ach.unlocked
                      ? 'border-blue-200 bg-blue-50/50 dark:border-blue-800/60 dark:bg-blue-950/30'
                      : 'border-slate-200 opacity-65 dark:border-slate-800'
                  }`}
                >
                  <div className="font-bold text-slate-900 dark:text-white">{ach.title}</div>
                  <div className="mt-1 text-[11px] text-slate-500">{ach.progressLabel}</div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
