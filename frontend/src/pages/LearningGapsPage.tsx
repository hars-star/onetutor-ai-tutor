import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Bot, CheckCircle2, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { ProgressOverview } from '../types';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';

export function LearningGapsPage() {
  const [overview, setOverview] = useState<ProgressOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<ProgressOverview>('/progress/overview')
      .then(setOverview)
      .finally(() => setLoading(false));
  }, []);

  if (loading || !overview) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />;
  }

  const weakTopics = overview.topicProgress.filter((t) => t.needsRevision || t.masteryScore < 60);
  const strongTopics = overview.topicProgress.filter((t) => t.masteryScore >= 80);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
          Learning Gaps & Strengths Diagnosis
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Pinpoint weak concepts detected by quiz mistakes and compare them against mastered strengths.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weak Topics */}
        <Card className="border-amber-200/80 dark:border-amber-900">
          <CardHeader
            title={`Priority Knowledge Gaps (${weakTopics.length})`}
            subtitle="Topics below 60% mastery or with repeated mistakes"
            action={<AlertTriangle className="h-4 w-4 text-amber-500" />}
          />
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {weakTopics.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                No priority gaps flagged right now!
              </div>
            ) : (
              weakTopics.map((wt) => (
                <div key={wt.id} className="space-y-3 p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {wt.topic.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {wt.subject.name} · {wt.repeatedMistakes} repeated mistakes
                      </div>
                    </div>
                    <Badge tone="amber">{wt.masteryScore}% mastery</Badge>
                  </div>
                  <ProgressBar value={wt.masteryScore} colorClass="from-amber-500 to-rose-500" />
                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/app/tutor?subjectId=${wt.subjectId}&topicId=${wt.topicId}&prompt=${encodeURIComponent(
                        `Help me fix my learning gap in ${wt.topic.title}`
                      )}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3 py-1.5 text-xs font-semibold text-white"
                    >
                      <Bot className="h-3.5 w-3.5" /> Fix with AI Tutor
                    </Link>
                    <Link
                      to={`/app/quizzes?subjectId=${wt.subjectId}&topicId=${wt.topicId}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Re-test Topic
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Strong Topics */}
        <Card className="border-emerald-200/80 dark:border-emerald-900">
          <CardHeader
            title={`Verified Strong Topics (${strongTopics.length})`}
            subtitle="Concepts where you have demonstrated >= 80% accuracy-weighted mastery"
            action={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
          />
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {strongTopics.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                Score &gt;= 80% on a quiz to verify your first mastered strength!
              </div>
            ) : (
              strongTopics.map((st) => (
                <div key={st.id} className="space-y-2.5 p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">
                        {st.topic.title}
                      </div>
                      <div className="text-xs text-slate-500">
                        {st.subject.name} · {st.correctAnswers}/{st.questionsAnswered} correct
                      </div>
                    </div>
                    <Badge tone="green">{st.masteryScore}% Mastered</Badge>
                  </div>
                  <ProgressBar value={st.masteryScore} colorClass="from-emerald-500 to-teal-500" />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
