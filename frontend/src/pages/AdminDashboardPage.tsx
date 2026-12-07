import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BookOpen,
  Bot,
  Database,
  Plug,
  Server,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../lib/api';
import { DEMO_COURSES } from '../data/coursesData';
import { MOCK_EXAMS, SAMPLE_QUESTION_BANK } from '../data/quizBankData';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface AdminAnalytics {
  totals: {
    totalUsers: number;
    totalStudents: number;
    activeStudents: number;
    totalConversations: number;
    totalMessages: number;
    totalQuizzes: number;
    totalAttempts: number;
    averageQuizScore: number;
  };
  subjectStats: Array<{
    subjectId: string;
    name: string;
    topicsCount: number;
    quizzesCount: number;
    conversationsCount: number;
    averageMastery: number;
    weakFlags: number;
  }>;
  dailyUsage: Array<{
    date: string;
    tutorMessages: number;
    questionsAnswered: number;
    quizzesCompleted: number;
  }>;
  recentActivity: Array<{
    attemptId: string;
    studentName: string;
    studentEmail: string;
    subject: string;
    topic: string;
    percentage: number;
    difficulty: string;
    completedAt: string;
  }>;
  systemHealth: {
    status: string;
    uptimeSeconds: number;
    dbConnected: boolean;
    dbLatencyMs: number;
    memoryRssMb: number;
    heapUsedMb: number;
    aiProvider: string;
    geminiModel: string;
    nodeVersion: string;
  };
}

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  role: 'STUDENT' | 'ADMIN';
  isActive: boolean;
  lastActiveAt: string;
  conversationsCount: number;
  quizAttemptsCount: number;
  averageMastery: number;
  profile: {
    grade: string;
    preferredLanguage: string;
  } | null;
}

type AdminTab = 'OVERVIEW' | 'USERS' | 'CURRICULUM' | 'LOGS';

export function AdminDashboardPage() {
  const { user: currentUser } = useAuth();
  const { notify } = useToast();

  const [tab, setTab] = useState<AdminTab>('OVERVIEW');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [integrations, setIntegrations] = useState<
    Array<{ id: string; name: string; status: string; details: string }>
  >([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      apiRequest<AdminAnalytics>('/admin/analytics'),
      apiRequest<{ users: AdminUserRow[] }>('/admin/users'),
      apiRequest<{ integrations: Array<{ id: string; name: string; status: string; details: string }> }>(
        '/integrations/status'
      ),
    ])
      .then(([an, us, intg]) => {
        setAnalytics(an);
        setUsers(us.users);
        setIntegrations(intg.integrations);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load admin center'))
      .finally(() => setLoading(false));
  }, []);

  const toggleUserActive = async (target: AdminUserRow) => {
    try {
      const res = await apiRequest<{ user: { id: string; isActive: boolean } }>(
        `/admin/users/${target.id}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ isActive: !target.isActive }),
        }
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? { ...u, isActive: res.user.isActive } : u))
      );
      notify(
        'User Access Updated',
        `${target.fullName} is now ${res.user.isActive ? 'Active' : 'Disabled'}.`,
        'info'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update user');
    }
  };

  if (loading || !analytics) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />;
  }

  const filteredUsers = users.filter(
    (u) =>
      u.fullName.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            <ShieldCheck className="h-4 w-4" /> Protected Admin Command Center
          </div>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Platform Telemetry, Users, Curriculum & AI Health
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          {(
            [
              ['OVERVIEW', 'Overview & Health'],
              ['USERS', `Users (${users.length})`],
              ['CURRICULUM', 'Subjects, Courses & Exams'],
              ['LOGS', 'Activity & Integrations'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === key
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {tab === 'OVERVIEW' && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Live Registered Students</span>
                <Users className="h-4 w-4 text-blue-600" />
              </div>
              <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
                {analytics.totals.totalStudents}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.totals.activeStudents} active · PostgreSQL live count
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>AI Tutor Messages</span>
                <Bot className="h-4 w-4 text-purple-600" />
              </div>
              <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
                {analytics.totals.totalMessages}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Across {analytics.totals.totalConversations} saved sessions
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>Live Quiz Accuracy</span>
                <Sparkles className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
                {analytics.totals.averageQuizScore}%
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {analytics.totals.totalAttempts} verified quiz attempts
              </p>
            </Card>

            <Card className="p-5">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                <span>System & AI Runtime</span>
                <Server className="h-4 w-4 text-slate-700 dark:text-slate-300" />
              </div>
              <div className="mt-2 font-display text-lg font-extrabold text-slate-950 dark:text-white">
                {analytics.systemHealth.aiProvider === 'google-gemini'
                  ? 'Google Gemini Live'
                  : 'Adaptive Fallback'}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                DB {analytics.systemHealth.dbLatencyMs}ms · {analytics.systemHealth.memoryRssMb} MB
              </p>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Live Subject Statistics"
                subtitle="Average learner mastery & generated quizzes per subject"
              />
              <div className="h-72 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.subjectStats}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="averageMastery" name="Avg Mastery %" fill="#2563EB" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="quizzesCount" name="Quizzes" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card>
              <CardHeader
                title="Platform Daily Usage"
                subtitle="Live PostgreSQL daily activity logs"
              />
              <div className="h-72 p-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.dailyUsage}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="questionsAnswered" name="Questions" fill="#0EA5E9" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="tutorMessages" name="Tutor Messages" fill="#7C3AED" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}

      {tab === 'USERS' && (
        <Card>
          <CardHeader
            title="Student & Administrator Accounts"
            subtitle="Manage active access and inspect learner mastery averages"
            action={
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search users..."
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none dark:border-slate-700 dark:bg-slate-950"
              />
            }
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/50">
                <tr>
                  <th className="px-6 py-3">User</th>
                  <th className="px-6 py-3">Role</th>
                  <th className="px-6 py-3">Grade / Language</th>
                  <th className="px-6 py-3">Activity</th>
                  <th className="px-6 py-3">Mastery</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="px-6 py-3.5">
                      <div className="font-semibold text-slate-900 dark:text-white">{u.fullName}</div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge tone={u.role === 'ADMIN' ? 'navy' : 'blue'}>{u.role}</Badge>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      {u.profile?.grade ?? 'N/A'} · {u.profile?.preferredLanguage ?? 'ENGLISH'}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      {u.conversationsCount} chats · {u.quizAttemptsCount} quizzes
                    </td>
                    <td className="px-6 py-3.5 font-semibold">{u.averageMastery}%</td>
                    <td className="px-6 py-3.5">
                      <Badge tone={u.isActive ? 'green' : 'rose'}>
                        {u.isActive ? 'Active' : 'Disabled'}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      {u.id !== currentUser?.id && (
                        <button
                          onClick={() => toggleUserActive(u)}
                          className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 cursor-pointer"
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'CURRICULUM' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader
              title="Live Subjects & Topics (PostgreSQL)"
              action={<Database className="h-4 w-4 text-blue-600" />}
            />
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.subjectStats.map((s) => (
                <div key={s.subjectId} className="flex items-center justify-between px-6 py-3.5 text-xs">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{s.name}</div>
                    <div className="text-slate-500">
                      {s.topicsCount} topics · {s.conversationsCount} tutor sessions
                    </div>
                  </div>
                  <Badge tone="blue">{s.averageMastery}% avg mastery</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader
              title={`Learning Studio Catalog & Assessment Bank (Demo: ${DEMO_COURSES.length} Courses)`}
              action={<BookOpen className="h-4 w-4 text-purple-600" />}
            />
            <div className="space-y-3 p-6 text-xs">
              <div className="flex justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <span>Interactive Studio Courses</span>
                <strong>{DEMO_COURSES.length} courses · 72 lessons</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <span>Curated Question Bank</span>
                <strong>{SAMPLE_QUESTION_BANK.length} calibrated questions</strong>
              </div>
              <div className="flex justify-between rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                <span>Timed Mock Exams</span>
                <strong>{MOCK_EXAMS.length} exam blueprints</strong>
              </div>
            </div>
          </Card>
        </div>
      )}

      {tab === 'LOGS' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-7">
            <CardHeader
              title="Live Student Assessment Activity"
              action={<Activity className="h-4 w-4 text-blue-600" />}
            />
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {analytics.recentActivity.map((act) => (
                <div
                  key={act.attemptId}
                  className="flex items-center justify-between gap-2 px-6 py-3.5 text-xs"
                >
                  <div>
                    <strong>{act.studentName}</strong> completed <strong>{act.topic}</strong> (
                    {act.subject})
                  </div>
                  <Badge tone={act.percentage >= 80 ? 'green' : 'amber'}>{act.percentage}%</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="lg:col-span-5">
            <CardHeader
              title="Sponsor Integrations Status"
              action={
                <Link to="/app/integrations" className="text-xs font-semibold text-blue-600 hover:underline">
                  Manage →
                </Link>
              }
            />
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {integrations.map((intg) => (
                <div key={intg.id} className="px-6 py-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                      <Plug className="h-3.5 w-3.5 text-blue-600" /> {intg.name}
                    </span>
                    <Badge tone={intg.status === 'ACTIVE' || intg.status === 'READY' ? 'green' : 'amber'}>
                      {intg.status}
                    </Badge>
                  </div>
                  <p className="mt-1 text-slate-500">{intg.details}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
