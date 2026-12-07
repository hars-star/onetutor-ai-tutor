import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Clock, Flag, Play, Timer, XCircle } from 'lucide-react';
import { MOCK_EXAMS, SAMPLE_QUESTION_BANK } from '../data/quizBankData';
import { BankQuestion, MockExamSpec } from '../types/learningOS';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function MockExamsPage() {
  const { recordMistake, addXp } = useLearningOS();
  const { notify } = useToast();

  const [activeExam, setActiveExam] = useState<MockExamSpec | null>(null);
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<{
    examTitle: string;
    scorePct: number;
    correct: number;
    total: number;
    details: Array<{ q: BankQuestion; picked: string; ok: boolean }>;
  } | null>(null);

  const startExam = (exam: MockExamSpec) => {
    const qs = exam.questionIds
      .map((id) => SAMPLE_QUESTION_BANK.find((q) => q.id === id))
      .filter((q): q is BankQuestion => Boolean(q));
    setActiveExam(exam);
    setQuestions(qs);
    setCurrentIdx(0);
    setAnswers({});
    setFlagged([]);
    setResult(null);
    setSecondsLeft(exam.durationMinutes * 60);
  };

  const finishExam = (autoSubmitted = false) => {
    if (!activeExam) return;
    let correct = 0;
    const details = questions.map((q) => {
      const picked = answers[q.id] ?? '';
      const ok = picked === q.correctAnswer;
      if (ok) {
        correct += 1;
      } else {
        recordMistake({
          subjectName: q.subjectName,
          topicTitle: q.topicTitle,
          conceptTag: q.conceptTag,
          questionPrompt: q.prompt,
          wrongAnswer: picked || '(Timed Out / Skipped)',
          correctAnswer: q.correctAnswer,
          options: q.options,
          explanation: q.explanation,
        });
      }
      return { q, picked, ok };
    });

    const scorePct = Math.round((correct / Math.max(1, questions.length)) * 100);
    const earned = Math.max(40, scorePct);
    addXp(earned);
    notify(
      autoSubmitted ? 'Time Expired — Auto-Submitted' : 'Mock Exam Completed',
      `Scored ${scorePct}% (${correct}/${questions.length}) · +${earned} XP`,
      scorePct >= 75 ? 'success' : 'warning'
    );

    setResult({
      examTitle: activeExam.title,
      scorePct,
      correct,
      total: questions.length,
      details,
    });
    setActiveExam(null);
  };

  useEffect(() => {
    if (!activeExam || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          finishExam(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam, secondsLeft]);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
          Timed Mock Examinations
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Simulate real exam pressure with countdown auto-submit, review flagging, and mistake capture.
        </p>
      </div>

      {!activeExam && !result && (
        <div className="grid gap-5 md:grid-cols-2">
          {MOCK_EXAMS.map((exam) => (
            <Card key={exam.id} className="flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="blue">{exam.subjectName}</Badge>
                  <Badge tone="purple">{exam.difficulty}</Badge>
                </div>
                <h2 className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
                  {exam.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {exam.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-3 text-xs font-semibold text-slate-500">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {exam.durationMinutes} mins
                  </span>
                  <span>{exam.questionIds.length} questions</span>
                </div>
                <Button size="sm" onClick={() => startExam(exam)}>
                  <Play className="h-3.5 w-3.5" /> Start Exam
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {activeExam && questions[currentIdx] && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div>
                <div className="text-xs font-bold uppercase text-blue-600">
                  {activeExam.title} · Q{currentIdx + 1}/{questions.length}
                </div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {questions[currentIdx].subjectName} · {questions[currentIdx].conceptTag}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-mono text-sm font-bold ${
                    secondsLeft < 60
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'bg-slate-900 text-white dark:bg-slate-800'
                  }`}
                >
                  <Timer className="h-4 w-4" /> {mins}:{secs}
                </span>
              </div>
            </div>

            <p className="mt-5 text-base font-semibold text-slate-900 dark:text-white">
              {questions[currentIdx].prompt}
            </p>

            <div className="mt-4 grid gap-2.5">
              {questions[currentIdx].options.map((opt) => {
                const qId = questions[currentIdx].id;
                const picked = answers[qId] === opt;
                return (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${
                      picked
                        ? 'border-blue-600 bg-blue-50/70 font-semibold dark:bg-blue-950/40'
                        : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name={qId}
                      checked={picked}
                      onChange={() => setAnswers((p) => ({ ...p, [qId]: opt }))}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const id = questions[currentIdx].id;
                  setFlagged((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
                }}
              >
                <Flag className="h-3.5 w-3.5" />
                {flagged.includes(questions[currentIdx].id) ? 'Unflag' : 'Mark for Review'}
              </Button>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={currentIdx === 0}
                  onClick={() => setCurrentIdx((i) => i - 1)}
                >
                  Prev
                </Button>
                {currentIdx < questions.length - 1 ? (
                  <Button size="sm" onClick={() => setCurrentIdx((i) => i + 1)}>
                    Next
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => finishExam(false)}>
                    Finish & Grade
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-5 lg:col-span-4">
            <div className="text-xs font-bold uppercase text-slate-500">Exam Navigator</div>
            <div className="mt-4 grid grid-cols-4 gap-2">
              {questions.map((q, idx) => {
                const isDone = Boolean(answers[q.id]);
                const isFlag = flagged.includes(q.id);
                return (
                  <button
                    key={q.id}
                    onClick={() => setCurrentIdx(idx)}
                    className={`rounded-xl py-2.5 text-xs font-bold cursor-pointer ${
                      idx === currentIdx ? 'ring-2 ring-blue-600 ' : ''
                    }${
                      isFlag
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : isDone
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <Button className="mt-6 w-full" onClick={() => finishExam(false)}>
              Submit Exam Now
            </Button>
          </Card>
        </div>
      )}

      {result && (
        <Card className="overflow-hidden">
          <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-violet-950 p-6 text-white">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase text-blue-300">
                  <Award className="h-4 w-4" /> Mock Exam Report
                </div>
                <h2 className="mt-1 font-display text-2xl font-extrabold">{result.examTitle}</h2>
              </div>
              <div className="text-right">
                <div className="font-display text-4xl font-extrabold">{result.scorePct}%</div>
                <div className="text-xs text-blue-200">
                  {result.correct}/{result.total} correct
                </div>
              </div>
            </div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {result.details.map((d, idx) => (
              <div key={d.q.id} className="p-5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {idx + 1}. {d.q.prompt}
                  </span>
                  {d.ok ? (
                    <Badge tone="green">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                    </Badge>
                  ) : (
                    <Badge tone="rose">
                      <XCircle className="h-3.5 w-3.5" /> Review
                    </Badge>
                  )}
                </div>
                <p className="mt-2 text-slate-600 dark:text-slate-400">
                  Your answer: <strong>{d.picked || 'Skipped'}</strong> · Correct:{' '}
                  <strong className="text-emerald-700 dark:text-emerald-300">
                    {d.q.correctAnswer}
                  </strong>
                </p>
                <p className="mt-1 text-slate-500">{d.q.explanation}</p>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-100 p-5 dark:border-slate-800">
            <Button onClick={() => setResult(null)}>Back to Mock Exams</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
