import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Library, Sparkles } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Subject } from '../types';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export function SubjectLibraryPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ subjects: Subject[] }>('/subjects')
      .then((d) => setSubjects(d.subjects))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800" />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
          Subject Library
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Explore every live PostgreSQL curriculum subject, topic, and core concept.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {subjects.map((sub) => (
          <Card key={sub.id}>
            <CardHeader
              title={sub.name}
              subtitle={sub.description}
              action={<Library className="h-4 w-4 text-blue-600" />}
            />
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {sub.topics.map((topic) => (
                <div
                  key={topic.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white">
                        {topic.title}
                      </span>
                      <Badge tone="purple">{topic.difficulty}</Badge>
                      <Badge tone="slate">{topic.gradeLevel}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Key concepts: {topic.keyConcepts.join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/app/tutor?subjectId=${sub.id}&topicId=${topic.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                    >
                      <Bot className="h-3.5 w-3.5" /> Tutor
                    </Link>
                    <Link
                      to={`/app/quizzes?subjectId=${sub.id}&topicId=${topic.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-600 dark:bg-slate-800"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Quiz
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
