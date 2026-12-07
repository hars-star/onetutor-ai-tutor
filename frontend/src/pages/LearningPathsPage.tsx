import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, CheckCircle2, Route, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { MasteryStatus, Topic } from '../types';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';

interface LearningPathItem {
  id: string;
  slug: string;
  name: string;
  description: string;
  masteredCount: number;
  totalTopics: number;
  averageMastery: number;
  topics: Array<
    Topic & {
      progress: {
        masteryScore: number;
        status: MasteryStatus;
        needsRevision: boolean;
      };
    }
  >;
}

export function LearningPathsPage() {
  const [paths, setPaths] = useState<LearningPathItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ paths: LearningPathItem[] }>('/subjects/learning-paths')
      .then((d) => setPaths(d.paths))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
          Subject-Wise Learning Paths
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Structured topic progressions overlaid with your real PostgreSQL mastery scores.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {paths.map((path) => (
          <Card key={path.id}>
            <CardHeader
              title={path.name}
              subtitle={`${path.masteredCount}/${path.totalTopics} topics mastered`}
              action={
                <Badge tone="blue">
                  <Route className="h-3.5 w-3.5" /> {path.averageMastery}%
                </Badge>
              }
            />
            <div className="p-6">
              <ProgressBar value={path.averageMastery} />
              <div className="mt-5 space-y-3">
                {path.topics.map((topic, idx) => (
                  <div
                    key={topic.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-200 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {idx + 1}
                        </span>
                        <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {topic.title}
                        </span>
                        {topic.progress.status === 'MASTERED' && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        )}
                      </div>
                      <div className="mt-1 pl-7 text-[11px] text-slate-500">
                        {topic.gradeLevel} · Mastery: {topic.progress.masteryScore}% ·{' '}
                        {topic.progress.status.replace('_', ' ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/app/tutor?subjectId=${path.id}&topicId=${topic.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                      >
                        <Bot className="h-3 w-3" /> Learn
                      </Link>
                      <Link
                        to={`/app/quizzes?subjectId=${path.id}&topicId=${topic.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        <Sparkles className="h-3 w-3" /> Quiz
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
