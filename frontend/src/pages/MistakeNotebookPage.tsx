import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, Bot, CheckCircle2, RotateCcw } from 'lucide-react';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export function MistakeNotebookPage() {
  const { mistakes, resolveMistake } = useLearningOS();
  const { notify } = useToast();

  const [filter, setFilter] = useState<'OPEN' | 'RESOLVED'>('OPEN');
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [retryPick, setRetryPick] = useState('');

  const visible = mistakes.filter((m) => (filter === 'OPEN' ? !m.resolved : m.resolved));

  const handleRetrySubmit = (id: string, correctAnswer: string) => {
    if (!retryPick) return;
    if (retryPick === correctAnswer) {
      resolveMistake(id);
      setRetryingId(null);
      setRetryPick('');
      notify('Mistake Resolved!', 'Mastered the concept on retry (+40 XP).', 'success');
    } else {
      notify('Still Missed', 'Check the Tutor explanation and try again!', 'warning');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Mistake Notebook
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every missed quiz or mock exam question lands here so you can diagnose and resolve gaps.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            onClick={() => setFilter('OPEN')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              filter === 'OPEN'
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Needs Review ({mistakes.filter((m) => !m.resolved).length})
          </button>
          <button
            onClick={() => setFilter('RESOLVED')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              filter === 'RESOLVED'
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Resolved ({mistakes.filter((m) => m.resolved).length})
          </button>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={filter === 'OPEN' ? 'Zero unresolved mistakes!' : 'No resolved mistakes yet'}
          description={
            filter === 'OPEN'
              ? 'Great work! Take an Adaptive Quiz or Mock Exam to challenge yourself further.'
              : 'Retry open items in Needs Review to move them here.'
          }
        />
      ) : (
        <div className="space-y-4">
          {visible.map((m) => (
            <Card key={m.id} className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="blue">{m.subjectName}</Badge>
                  <Badge tone="purple">{m.conceptTag}</Badge>
                  <Badge tone={m.resolved ? 'green' : 'amber'}>
                    {m.resolved ? 'Resolved ✓' : `${m.occurrences}x missed`}
                  </Badge>
                </div>
                <span className="text-xs text-slate-400">
                  {new Date(m.recordedAt).toLocaleDateString()}
                </span>
              </div>

              <h3 className="mt-3 font-display text-base font-bold text-slate-950 dark:text-white">
                {m.questionPrompt}
              </h3>

              <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                <div className="rounded-xl bg-rose-50 p-3 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200">
                  <strong>Your Mistake:</strong> {m.wrongAnswer}
                </div>
                <div className="rounded-xl bg-emerald-50 p-3 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200">
                  <strong>Correct Concept:</strong> {m.correctAnswer}
                </div>
              </div>

              <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/50 p-3 text-xs leading-relaxed text-slate-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-slate-300">
                <AlertCircle className="mr-1 inline h-3.5 w-3.5 text-blue-600" />
                <strong>Why it happened:</strong> {m.explanation}
              </div>

              {retryingId === m.id && (
                <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-700 dark:bg-slate-950">
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Retry to verify mastery (+40 XP):
                  </div>
                  {m.options.map((opt) => (
                    <label key={opt} className="flex cursor-pointer items-center gap-2 text-xs">
                      <input
                        type="radio"
                        name={`retry-${m.id}`}
                        checked={retryPick === opt}
                        onChange={() => setRetryPick(opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                  <div className="flex gap-2 pt-2">
                    <Button
                      size="sm"
                      onClick={() => handleRetrySubmit(m.id, m.correctAnswer)}
                    >
                      Verify Retry
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRetryingId(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2">
                {!m.resolved && retryingId !== m.id && (
                  <Button
                    size="sm"
                    onClick={() => {
                      setRetryingId(m.id);
                      setRetryPick('');
                    }}
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Retry Question
                  </Button>
                )}
                <Link
                  to={`/app/tutor?prompt=${encodeURIComponent(
                    `I missed "${m.questionPrompt}" (${m.conceptTag}). Can you explain why?`
                  )}`}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                >
                  <Bot className="h-3.5 w-3.5" /> Explain with AI Tutor
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
