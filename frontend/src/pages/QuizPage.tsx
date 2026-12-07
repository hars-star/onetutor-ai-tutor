import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Award,
  Bot,
  CheckCircle2,
  Clock,
  Flag,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { Language, Quiz, QuizAttempt, Subject } from '../types';
import { useAuth } from '../context/AuthContext';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

export function QuizPage() {
  const { user } = useAuth();
  const { recordMistake, addXp } = useLearningOS();
  const { notify } = useToast();
  const [searchParams] = useSearchParams();

  const [tab, setTab] = useState<'take' | 'history'>('take');
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [history, setHistory] = useState<QuizAttempt[]>([]);

  const [subjectId, setSubjectId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [difficulty, setDifficulty] = useState<
    'ADAPTIVE' | 'FOUNDATIONAL' | 'INTERMEDIATE' | 'ADVANCED'
  >('ADAPTIVE');
  const [language, setLanguage] = useState<Language>(
    user?.profile?.preferredLanguage ?? 'ENGLISH'
  );
  const [questionCount, setQuestionCount] = useState(5);
  const [includeShortAnswer, setIncludeShortAnswer] = useState(true);

  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [evaluatedAttempt, setEvaluatedAttempt] = useState<QuizAttempt | null>(null);
  const [masteryUpdate, setMasteryUpdate] = useState<{
    masteryScore: number;
    status: string;
    recommendedNextDifficulty: string;
    needsRevision: boolean;
  } | null>(null);

  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function init() {
      try {
        const [subData, histData] = await Promise.all([
          apiRequest<{ subjects: Subject[] }>('/subjects'),
          apiRequest<{ attempts: QuizAttempt[] }>('/quizzes/history'),
        ]);
        setSubjects(subData.subjects);
        setHistory(histData.attempts);

        const paramSub = searchParams.get('subjectId');
        const paramTop = searchParams.get('topicId');
        if (paramSub) {
          setSubjectId(paramSub);
          const s = subData.subjects.find((item) => item.id === paramSub);
          setTopicId(paramTop || s?.topics[0]?.id || '');
        } else if (subData.subjects[0]) {
          setSubjectId(subData.subjects[0].id);
          setTopicId(subData.subjects[0].topics[0]?.id || '');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load Quiz Arena');
      }
    }
    init();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const currentSubject = subjects.find((s) => s.id === subjectId);
  const topics = currentSubject?.topics ?? [];

  const handleGenerate = async () => {
    if (!subjectId || !topicId) return;
    setError('');
    setGenerating(true);
    setEvaluatedAttempt(null);
    setMasteryUpdate(null);

    try {
      const data = await apiRequest<{ quiz: Quiz }>('/quizzes/generate', {
        method: 'POST',
        body: JSON.stringify({
          subjectId,
          topicId,
          difficulty,
          language,
          questionCount,
          includeShortAnswer,
        }),
      });
      setActiveQuiz(data.quiz);
      setAnswers({});
      setFlaggedIds([]);
      setCurrentIdx(0);
      setTab('take');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz');
    } finally {
      setGenerating(false);
    }
  };

  const toggleFlag = (qId: string) => {
    setFlaggedIds((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    setError('');
    setSubmitting(true);
    try {
      const formatted = activeQuiz.questions.map((q) => ({
        questionId: q.id,
        userAnswer: answers[q.id] ?? '',
      }));

      const data = await apiRequest<{
        attempt: QuizAttempt;
        progressUpdate: {
          masteryScore: number;
          status: string;
          recommendedNextDifficulty: string;
          needsRevision: boolean;
        };
      }>(`/quizzes/${activeQuiz.id}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers: formatted }),
      });

      // Automatically log incorrect answers into Mistake Notebook
      data.attempt.answers?.forEach((ans) => {
        if (!ans.isCorrect && ans.question.options && ans.question.options.length > 0) {
          recordMistake({
            subjectName: data.attempt.quiz.subject.name,
            topicTitle: data.attempt.quiz.topic.title,
            conceptTag: ans.question.conceptTag,
            questionPrompt: ans.question.prompt,
            wrongAnswer: ans.userAnswer || '(Skipped)',
            correctAnswer: ans.question.correctAnswer || '',
            options: ans.question.options,
            explanation: ans.aiFeedback,
          });
        }
      });

      const earnedXp = Math.max(20, Math.round(data.attempt.percentage));
      addXp(earnedXp);
      notify('Assessment Evaluated', `Scored ${data.attempt.percentage}% (+${earnedXp} XP)!`, 'success');

      setEvaluatedAttempt(data.attempt);
      setMasteryUpdate(data.progressUpdate);
      setActiveQuiz(null);
      const hist = await apiRequest<{ attempts: QuizAttempt[] }>('/quizzes/history');
      setHistory(hist.attempts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to evaluate quiz');
    } finally {
      setSubmitting(false);
    }
  };

  const inspectPastAttempt = async (attemptId: string) => {
    const data = await apiRequest<{ attempt: QuizAttempt }>(`/quizzes/attempt/${attemptId}`);
    setEvaluatedAttempt(data.attempt);
    setMasteryUpdate(null);
    setActiveQuiz(null);
    setTab('take');
  };

  const currentQuestion = activeQuiz?.questions[currentIdx];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Quiz Arena — Adaptive Assessments
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            AI-generated MCQ & short-answer assessments with question navigation, review flags, and
            live mastery updates.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            onClick={() => setTab('take')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'take'
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Quiz Arena
          </button>
          <button
            onClick={() => setTab('history')}
            className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
              tab === 'history'
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Attempt History ({history.length})
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      )}

      {tab === 'history' ? (
        <Card>
          <CardHeader
            title="Assessment History"
            subtitle="Inspect past quiz evaluations, concept gaps, and feedback"
          />
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {history.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No quizzes completed yet.
              </div>
            ) : (
              history.map((att) => (
                <div
                  key={att.id}
                  onClick={() => inspectPastAttempt(att.id)}
                  className="flex cursor-pointer flex-col justify-between gap-3 px-6 py-4 transition hover:bg-slate-50 dark:hover:bg-slate-800/50 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {att.quiz.title}
                      </span>
                      <Badge
                        tone={att.percentage >= 80 ? 'green' : att.percentage >= 60 ? 'blue' : 'amber'}
                      >
                        {att.percentage}%
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {att.quiz.subject.name} · {att.correctCount}/{att.totalQuestions} correct ·
                      Recommended next: {att.recommendedNextDifficulty}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                    <Clock className="h-3.5 w-3.5" />
                    {new Date(att.completedAt).toLocaleDateString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      ) : (
        <>
          {!activeQuiz && (
            <Card>
              <CardHeader
                title="Configure AI Adaptive Quiz"
                subtitle="Select subject, topic, and Adaptive difficulty calibration"
              />
              <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-5">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500">
                    Subject
                  </label>
                  <select
                    value={subjectId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setSubjectId(id);
                      const found = subjects.find((s) => s.id === id);
                      setTopicId(found?.topics[0]?.id ?? '');
                    }}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold uppercase text-slate-500">
                    Topic
                  </label>
                  <select
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title} ({t.gradeLevel})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500">
                    Difficulty
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(
                        e.target.value as 'ADAPTIVE' | 'FOUNDATIONAL' | 'INTERMEDIATE' | 'ADVANCED'
                      )
                    }
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="ADAPTIVE">Adaptive (Auto)</option>
                    <option value="FOUNDATIONAL">Foundational</option>
                    <option value="INTERMEDIATE">Intermediate</option>
                    <option value="ADVANCED">Advanced</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-500">
                    Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                  >
                    <option value="ENGLISH">English</option>
                    <option value="HINDI">Hindi</option>
                    <option value="GUJARATI">Gujarati</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-6 py-4 dark:border-slate-800">
                <div className="flex flex-wrap items-center gap-6">
                  <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <span>Questions:</span>
                    <select
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-sm font-semibold dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value={3}>3</option>
                      <option value={5}>5</option>
                      <option value={7}>7</option>
                    </select>
                  </label>

                  <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={includeShortAnswer}
                      onChange={(e) => setIncludeShortAnswer(e.target.checked)}
                    />
                    <span>Include Short-Answer Prompts</span>
                  </label>
                </div>

                <Button onClick={handleGenerate} loading={generating}>
                  <Play className="h-4 w-4" /> Launch Quiz
                </Button>
              </div>
            </Card>
          )}

          {/* Active Quiz Arena Runner with Navigator */}
          {activeQuiz && currentQuestion && (
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="p-6 lg:col-span-8">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
                  <div>
                    <div className="text-xs font-bold uppercase text-blue-600">
                      Question {currentIdx + 1} of {activeQuiz.questions.length} ·{' '}
                      {currentQuestion.conceptTag}
                    </div>
                    <h2 className="mt-0.5 font-display text-lg font-bold text-slate-950 dark:text-white">
                      {activeQuiz.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleFlag(currentQuestion.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                      flaggedIds.includes(currentQuestion.id)
                        ? 'border-amber-400 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {flaggedIds.includes(currentQuestion.id) ? 'Flagged' : 'Mark for Review'}
                  </button>
                </div>

                <p className="mt-5 text-base font-semibold text-slate-900 dark:text-white">
                  {currentQuestion.prompt}
                </p>

                {currentQuestion.questionType === 'MCQ' && currentQuestion.options ? (
                  <div className="mt-4 grid gap-2.5">
                    {currentQuestion.options.map((opt) => {
                      const selected = answers[currentQuestion.id] === opt;
                      return (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm transition ${
                            selected
                              ? 'border-blue-600 bg-blue-50/70 font-semibold dark:bg-blue-950/40'
                              : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={currentQuestion.id}
                            checked={selected}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [currentQuestion.id]: opt }))
                            }
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    rows={4}
                    value={answers[currentQuestion.id] ?? ''}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [currentQuestion.id]: e.target.value }))
                    }
                    placeholder="Explain your conceptual reasoning clearly..."
                    className="mt-4 w-full rounded-xl border border-slate-200 p-3.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
                  />
                )}

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    Previous
                  </Button>
                  <div className="flex gap-2">
                    {currentIdx < activeQuiz.questions.length - 1 ? (
                      <Button
                        size="sm"
                        onClick={() =>
                          setCurrentIdx((i) => Math.min(activeQuiz.questions.length - 1, i + 1))
                        }
                      >
                        Next Question
                      </Button>
                    ) : (
                      <Button size="sm" onClick={handleSubmitQuiz} loading={submitting}>
                        <Sparkles className="h-4 w-4" /> Submit Assessment
                      </Button>
                    )}
                  </div>
                </div>
              </Card>

              {/* Question Navigator Palette */}
              <Card className="p-5 lg:col-span-4">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Question Navigator
                </div>
                <div className="mt-4 grid grid-cols-5 gap-2">
                  {activeQuiz.questions.map((q, idx) => {
                    const answered = Boolean(answers[q.id]?.trim());
                    const flagged = flaggedIds.includes(q.id);
                    const isCurr = idx === currentIdx;
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIdx(idx)}
                        className={`rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${
                          isCurr
                            ? 'ring-2 ring-blue-600 '
                            : ''
                        }${
                          flagged
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : answered
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 space-y-1 text-[11px] text-slate-500">
                  <div>Green: Answered · Amber: Marked for Review</div>
                </div>
                <Button
                  className="mt-6 w-full"
                  onClick={handleSubmitQuiz}
                  loading={submitting}
                >
                  Submit & Evaluate Now
                </Button>
              </Card>
            </div>
          )}

          {/* Evaluation Breakdown */}
          {evaluatedAttempt && (
            <Card className="overflow-hidden border-blue-200 dark:border-blue-900">
              <div className="bg-gradient-to-r from-slate-950 via-blue-950 to-violet-950 p-6 text-white">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase text-blue-300">
                      <Award className="h-4 w-4" /> Assessment Evaluated
                    </div>
                    <h2 className="mt-1 font-display text-2xl font-extrabold">
                      {evaluatedAttempt.quiz.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-300">{evaluatedAttempt.aiSummary}</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 px-6 py-4 text-center">
                    <div className="font-display text-3xl font-extrabold">
                      {evaluatedAttempt.percentage}%
                    </div>
                    <div className="text-xs text-blue-200">
                      {evaluatedAttempt.correctCount}/{evaluatedAttempt.totalQuestions} correct
                    </div>
                  </div>
                </div>

                {masteryUpdate && (
                  <div className="mt-4 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-white/15 px-3 py-1 font-semibold">
                      Updated Topic Mastery: {masteryUpdate.masteryScore}% ({masteryUpdate.status})
                    </span>
                    <span className="rounded-full bg-white/15 px-3 py-1 font-semibold">
                      Next Adaptive Level: {masteryUpdate.recommendedNextDifficulty}
                    </span>
                  </div>
                )}

                {evaluatedAttempt.weakConcepts.length > 0 && (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-amber-300">Weak concepts:</span>
                    {evaluatedAttempt.weakConcepts.map((c) => (
                      <span
                        key={c}
                        className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-200"
                      >
                        {c}
                      </span>
                    ))}
                    <Link
                      to={`/app/tutor?subjectId=${evaluatedAttempt.quiz.subject.id}&topicId=${evaluatedAttempt.quiz.topic.id}&prompt=${encodeURIComponent(
                        `Explain ${evaluatedAttempt.weakConcepts.join(', ')} step-by-step`
                      )}`}
                      className="ml-auto inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-slate-900"
                    >
                      <Bot className="h-3.5 w-3.5 text-blue-600" /> Review with AI Tutor
                    </Link>
                  </div>
                )}
              </div>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {evaluatedAttempt.answers?.map((ans, idx) => (
                  <div key={ans.id} className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">
                        {idx + 1}. {ans.question.prompt}
                      </div>
                      {ans.isCorrect ? (
                        <Badge tone="green">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                        </Badge>
                      ) : (
                        <Badge tone="rose">
                          <XCircle className="h-3.5 w-3.5" /> Added to Mistake Notebook
                        </Badge>
                      )}
                    </div>
                    <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
                      <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950">
                        <span className="font-bold text-slate-500">Your Answer:</span>{' '}
                        {ans.userAnswer || '(Skipped)'}
                      </div>
                      <div className="rounded-xl bg-emerald-50/70 p-3 dark:bg-emerald-950/30">
                        <span className="font-bold text-emerald-700 dark:text-emerald-300">
                          Expected:
                        </span>{' '}
                        {ans.question.correctAnswer}
                      </div>
                    </div>
                    <p className="mt-2.5 rounded-xl border border-blue-100 bg-blue-50/50 p-3 text-xs text-slate-700 dark:border-blue-900 dark:bg-blue-950/30 dark:text-slate-300">
                      <strong>Feedback:</strong> {ans.aiFeedback}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
