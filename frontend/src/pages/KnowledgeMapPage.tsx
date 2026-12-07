import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, CheckCircle2, Network, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { MasteryStatus, Topic } from '../types';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

interface KnowledgeSubject {
  id: string;
  name: string;
  description: string;
  averageMastery: number;
  topics: Array<
    Topic & {
      progress: {
        masteryScore: number;
        status: MasteryStatus;
        repeatedMistakes: number;
        needsRevision: boolean;
      };
    }
  >;
}

export function KnowledgeMapPage() {
  const [paths, setPaths] = useState<KnowledgeSubject[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<
    (KnowledgeSubject['topics'][0] & { subjectName: string }) | null
  >(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ paths: KnowledgeSubject[] }>('/subjects/learning-paths')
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
          Interactive Knowledge Map
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Subjects → Chapters → Concepts with live mastery indicators. Click any topic node to inspect.
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-2 text-xs">
        <Badge tone="green">Mastered (&gt;= 80%)</Badge>
        <Badge tone="blue">In Progress</Badge>
        <Badge tone="amber">Needs Revision (&lt; 60%)</Badge>
        <Badge tone="slate">Not Started</Badge>
      </div>

      <div className="space-y-6">
        {paths.map((subject) => (
          <Card key={subject.id}>
            <CardHeader
              title={subject.name}
              subtitle={subject.description}
              action={
                <Badge tone="blue">
                  <Network className="h-3.5 w-3.5" /> {subject.averageMastery}% Subject Mastery
                </Badge>
              }
            />
            <div className="p-6">
              <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
                {subject.topics.map((topic, idx) => {
                  const st = topic.progress.status;
                  const nodeClass =
                    st === 'MASTERED'
                      ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                      : st === 'NEEDS_REVISION'
                      ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                      : st === 'IN_PROGRESS'
                      ? 'border-blue-300 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/30'
                      : 'border-slate-200 bg-slate-50/60 dark:border-slate-800 dark:bg-slate-950/50';

                  return (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => setSelectedTopic({ ...topic, subjectName: subject.name })}
                      className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${nodeClass}`}
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
                          <span>Chapter {idx + 1}</span>
                          <span>{topic.progress.masteryScore}%</span>
                        </div>
                        <div className="mt-1.5 font-display text-sm font-bold text-slate-950 dark:text-white">
                          {topic.title}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap gap-1">
                        {topic.keyConcepts.slice(0, 2).map((kc) => (
                          <span
                            key={kc}
                            className="rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700 dark:bg-slate-900/70 dark:text-slate-300"
                          >
                            {kc}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={Boolean(selectedTopic)}
        onClose={() => setSelectedTopic(null)}
        title={selectedTopic?.title ?? ''}
        subtitle={`${selectedTopic?.subjectName} · ${selectedTopic?.gradeLevel} · ${selectedTopic?.difficulty}`}
      >
        {selectedTopic && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">{selectedTopic.description}</p>
            <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
              <div className="text-xs font-bold uppercase text-slate-500">Key Concept Nodes</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {selectedTopic.keyConcepts.map((kc) => (
                  <Badge key={kc} tone="purple">
                    <CheckCircle2 className="h-3 w-3" /> {kc}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs dark:bg-slate-950">
              <span>Current Mastery:</span>
              <strong className="text-sm text-blue-600">
                {selectedTopic.progress.masteryScore}% ({selectedTopic.progress.status.replace('_', ' ')})
              </strong>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <Link
                to={`/app/tutor?subjectId=${selectedTopic.subjectId}&topicId=${selectedTopic.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-xs font-semibold text-white"
              >
                <Bot className="h-4 w-4" /> Explore with AI Tutor
              </Link>
              <Link
                to={`/app/quizzes?subjectId=${selectedTopic.subjectId}&topicId=${selectedTopic.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                <Sparkles className="h-4 w-4" /> Take Mastery Quiz
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
