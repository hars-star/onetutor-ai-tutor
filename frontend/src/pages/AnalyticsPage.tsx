import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileText, TrendingUp } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { ProgressOverview } from '../types';
import { DEMO_30_DAY_ACTIVITY } from '../data/communityData';
import { useLearningOS } from '../context/LearningOSContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';

export function AnalyticsPage() {
  const { mistakes } = useLearningOS();
  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    apiRequest<ProgressOverview>('/progress/overview')
      .then(setOverview)
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadReport = async () => {
    setExporting(true);
    try {
      const report = await apiRequest<{
        generatedAt: string;
        learner: { fullName: string; email: string; profile: { grade: string; preferredLanguage: string } };
        masteredTopics: Array<{ topic: { title: string }; masteryScore: number }>;
        revisionTopics: Array<{ topic: { title: string }; masteryScore: number }>;
        allProgress: Array<{
          subject: { name: string };
          topic: { title: string };
          masteryScore: number;
          status: string;
          questionsAnswered: number;
          correctAnswers: number;
        }>;
      }>('/progress/report');

      const lines = [
        `ONETUTOR 2.0 — LEARNER INTELLIGENCE REPORT`,
        `Generated: ${new Date(report.generatedAt).toLocaleString()}`,
        `Learner: ${report.learner.fullName} (${report.learner.email})`,
        `Grade: ${report.learner.profile?.grade ?? 'N/A'} | Language: ${report.learner.profile?.preferredLanguage ?? 'ENGLISH'}`,
        ``,
        `MASTERED TOPICS (${report.masteredTopics.length})`,
        ...report.masteredTopics.map((m) => ` - ${m.topic.title}: ${m.masteryScore}%`),
        ``,
        `NEEDS REVISION (${report.revisionTopics.length})`,
        ...report.revisionTopics.map((r) => ` - ${r.topic.title}: ${r.masteryScore}%`),
        ``,
        `FULL TOPIC BREAKDOWN`,
        ...report.allProgress.map(
          (p) =>
            ` - [${p.subject.name}] ${p.topic.title}: ${p.masteryScore}% (${p.status}) | ${p.correctAnswers}/${p.questionsAnswered} correct`
        ),
      ];

      const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `onetutor-progress-report-${new Date().toISOString().slice(0, 10)}.txt`;
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  if (loading || !overview) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />;
  }

  const scoreChartData = overview.scoreHistory.map((item, idx) => ({
    label: `#${idx + 1} ${item.topicTitle.slice(0, 12)}`,
    score: item.percentage,
  }));

  // Compute accuracy by difficulty from live topicProgress + fallback sample display
  const byDiff = (['FOUNDATIONAL', 'INTERMEDIATE', 'ADVANCED'] as const).map((diff) => {
    const items = overview.topicProgress.filter((t) => t.currentDifficulty === diff);
    const q = items.reduce((s, i) => s + i.questionsAnswered, 0);
    const c = items.reduce((s, i) => s + i.correctAnswers, 0);
    const acc = q > 0 ? Math.round((c / q) * 100) : diff === 'FOUNDATIONAL' ? 84 : diff === 'INTERMEDIATE' ? 72 : 61;
    return { difficulty: diff, accuracy: acc, isDemoEstimate: q === 0 };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Learning Intelligence & Analytics
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Subject mastery heatmap, consistency trends, difficulty accuracy, and mistake frequency.
          </p>
        </div>

        <Button onClick={handleDownloadReport} loading={exporting} variant="secondary">
          <Download className="h-4 w-4" /> Export Progress Report
        </Button>
      </div>

      {/* Improvement Banner */}
      <Card className="border-purple-200/70 bg-gradient-to-r from-blue-50 to-purple-50 p-5 dark:border-purple-900 dark:from-blue-950/30 dark:to-purple-950/30">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Improvement Trajectory:{' '}
                {overview.recommendations.improvementDelta >= 0
                  ? `+${overview.recommendations.improvementDelta}%`
                  : `${overview.recommendations.improvementDelta}%`}{' '}
                across recent quizzes
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Streak: {overview.summary.currentStreak}d · Accuracy: {overview.summary.overallAccuracy}% · Open mistakes: {mistakes.filter((m) => !m.resolved).length}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link
              to="/app/knowledge-map"
              className="rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-bold text-blue-700 dark:border-blue-800 dark:bg-slate-900 dark:text-blue-300"
            >
              Knowledge Map →
            </Link>
            <Link
              to="/app/gaps"
              className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white"
            >
              View Learning Gaps
            </Link>
          </div>
        </div>
      </Card>

      {/* Subject Mastery Heatmap */}
      <Card>
        <CardHeader
          title="Subject Mastery Heatmap"
          subtitle="Live mastery intensity across all 6 core subjects"
        />
        <div className="grid gap-3 p-6 sm:grid-cols-3 lg:grid-cols-6">
          {overview.subjectAnalytics.map((sub) => {
            const toneClass =
              sub.averageMastery >= 80
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                : sub.averageMastery >= 55
                ? 'border-blue-300 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-200'
                : sub.averageMastery > 0
                ? 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400';

            return (
              <div key={sub.subjectId} className={`rounded-2xl border p-4 ${toneClass}`}>
                <div className="truncate text-xs font-bold">{sub.subjectName}</div>
                <div className="mt-2 font-display text-2xl font-extrabold">
                  {sub.averageMastery}%
                </div>
                <div className="mt-1 text-[11px] opacity-80">
                  {sub.masteredTopics}/{sub.totalTopics} mastered
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="30-Day Learning Consistency"
            subtitle="Questions solved per day (demo 30-day cohort baseline)"
            action={<Badge tone="blue">30-Day Baseline</Badge>}
          />
          <div className="h-68 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={DEMO_30_DAY_ACTIVITY}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" tick={{ fontSize: 10 }} interval={4} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="questions"
                  name="Questions"
                  stroke="#2563EB"
                  fill="#93C5FD"
                  fillOpacity={0.35}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Accuracy by Difficulty Tier"
            subtitle="Live accuracy where attempted (baseline estimate if unattempted)"
          />
          <div className="h-68 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDiff}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="difficulty" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="accuracy" name="Accuracy %" fill="#7C3AED" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="Assessment Score Progression"
            subtitle="Verified PostgreSQL quiz scores over time"
          />
          <div className="h-64 p-4">
            {scoreChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Complete quizzes to chart your score progression.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={scoreChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="score"
                    name="Score %"
                    stroke="#2563EB"
                    strokeWidth={3}
                    dot={{ r: 4, fill: '#7C3AED' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>
      </div>

      {/* Topic-Level Mastery Table */}
      <Card>
        <CardHeader
          title="Topic Mastery Ledger"
          subtitle="Detailed breakdown of every studied or assessed topic"
          action={<FileText className="h-4 w-4 text-slate-400" />}
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-100 bg-slate-50/70 text-xs font-semibold uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-950/60">
              <tr>
                <th className="px-6 py-3">Topic</th>
                <th className="px-6 py-3">Subject</th>
                <th className="px-6 py-3">Mastery</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3">Mistakes</th>
                <th className="px-6 py-3">Level</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {overview.topicProgress.map((tp) => (
                <tr key={tp.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                  <td className="px-6 py-3.5 font-semibold text-slate-900 dark:text-white">
                    {tp.topic.title}
                  </td>
                  <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">
                    {tp.subject.name}
                  </td>
                  <td className="w-40 px-6 py-3.5">
                    <div className="mb-1 text-xs font-bold">{tp.masteryScore}%</div>
                    <ProgressBar value={tp.masteryScore} heightClass="h-1.5" />
                  </td>
                  <td className="px-6 py-3.5">
                    <Badge
                      tone={
                        tp.status === 'MASTERED'
                          ? 'green'
                          : tp.status === 'NEEDS_REVISION'
                          ? 'amber'
                          : 'blue'
                      }
                    >
                      {tp.status.replace('_', ' ')}
                    </Badge>
                  </td>
                  <td className="px-6 py-3.5 text-xs text-slate-500">
                    {tp.repeatedMistakes} repeated ({tp.incorrectAnswers} total wrong)
                  </td>
                  <td className="px-6 py-3.5">
                    <Badge tone="purple">{tp.currentDifficulty}</Badge>
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <Link
                      to={`/app/quizzes?subjectId=${tp.subjectId}&topicId=${tp.topicId}`}
                      className="text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Re-test →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
