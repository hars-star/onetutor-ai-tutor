import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  BookMarked,
  BookmarkPlus,
  Bot,
  CheckCircle2,
  ChevronRight,
  Download,
  Play,
  Sparkles,
} from 'lucide-react';
import { ALL_DEMO_LESSONS, DEMO_COURSES } from '../data/coursesData';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function InteractiveLessonsPage() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const { completedLessonIds, toggleLessonComplete, addFlashcard, addNote } = useLearningOS();
  const { notify } = useToast();

  const currentLesson =
    ALL_DEMO_LESSONS.find((l) => l.id === lessonId) ?? ALL_DEMO_LESSONS[0];
  const currentCourse =
    DEMO_COURSES.find((c) => c.id === currentLesson.courseId) ?? DEMO_COURSES[0];

  const [activeChapter, setActiveChapter] = useState(0);
  const [checkpointPick, setCheckpointPick] = useState('');
  const [checkpointChecked, setCheckpointChecked] = useState(false);

  const isCompleted = completedLessonIds.includes(currentLesson.id);
  const isCorrect = checkpointPick === currentLesson.checkpointQuestion.correctAnswer;

  const lessonIdx = currentCourse.lessons.findIndex((l) => l.id === currentLesson.id);
  const nextLesson = currentCourse.lessons[lessonIdx + 1];

  const handleSelectLesson = (id: string) => {
    setCheckpointPick('');
    setCheckpointChecked(false);
    setActiveChapter(0);
    navigate(`/app/lessons/${id}`);
  };

  const handleDownloadNotes = () => {
    const blob = new Blob([currentLesson.notesMarkdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentLesson.id}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Notes Downloaded', `${currentLesson.title} notes saved (.md).`, 'success');
  };

  const handleSaveNote = () => {
    addNote({
      title: `${currentLesson.title} — Lesson Notes`,
      subjectName: currentCourse.subjectName,
      tags: ['Interactive Lesson', currentCourse.title],
      content: currentLesson.notesMarkdown,
      source: 'LESSON',
    });
    notify('Added to Notes', 'Lesson summary saved in your Notes workspace (+20 XP).', 'success');
  };

  const handleCreateFlashcard = () => {
    addFlashcard({
      subjectName: currentCourse.subjectName,
      deckName: currentCourse.title,
      front: currentLesson.checkpointQuestion.prompt,
      back: `${currentLesson.checkpointQuestion.correctAnswer} — ${currentLesson.checkpointQuestion.explanation}`,
      hint: currentLesson.moduleTitle,
    });
    notify('Flashcard Created', 'Added to your Flashcards collection (+15 XP).', 'success');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Chapter Navigation Sidebar */}
      <div className="space-y-4 lg:col-span-4">
        <Card>
          <CardHeader
            title={currentCourse.title}
            subtitle={`${currentCourse.subjectName} · Chapter Navigation`}
          />
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {currentCourse.lessons.map((l, idx) => {
              const active = l.id === currentLesson.id;
              const done = completedLessonIds.includes(l.id);
              return (
                <button
                  key={l.id}
                  onClick={() => handleSelectLesson(l.id)}
                  className={`flex w-full items-center justify-between gap-2 px-5 py-3.5 text-left text-xs transition cursor-pointer ${
                    active
                      ? 'bg-blue-50/80 font-bold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        done ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                      }`}
                    />
                    <span className="truncate">
                      {idx + 1}. {l.title}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] text-slate-400">{l.durationMinutes}m</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-4">
          <div className="text-xs font-bold uppercase text-slate-500">Switch Course Studio</div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {DEMO_COURSES.slice(0, 6).map((c) => (
              <button
                key={c.id}
                onClick={() => handleSelectLesson(c.lessons[0].id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  c.id === currentCourse.id
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {c.subjectName}
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Interactive Lesson Studio */}
      <div className="space-y-6 lg:col-span-8">
        <Card className="overflow-hidden">
          <div className={`bg-gradient-to-r ${currentCourse.accentGradient} p-6 text-white`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold">
                {currentLesson.moduleTitle}
              </span>
              <span className="rounded-full bg-black/20 px-3 py-0.5 text-xs font-medium">
                {currentLesson.durationMinutes} min · Interactive Lesson
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold">{currentLesson.title}</h1>
            <p className="mt-1 text-sm text-white/90">{currentLesson.summary}</p>
          </div>

          {/* Interactive Video Walkthrough Placeholder */}
          <div className="border-b border-slate-100 bg-slate-950 p-6 text-white dark:border-slate-800">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 to-indigo-950 p-6 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase text-blue-300">
                  <Play className="h-4 w-4 fill-blue-400 text-blue-400" /> Interactive Video Concept Module
                </div>
                <div className="mt-1 font-display text-lg font-bold">{currentLesson.videoTitle}</div>
                <p className="mt-1 text-xs text-slate-300">
                  Chapter {activeChapter + 1}: {currentLesson.videoChapters[activeChapter]?.label} (
                  {currentLesson.videoChapters[activeChapter]?.timestamp})
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {currentLesson.videoChapters.map((ch, idx) => (
                  <button
                    key={ch.timestamp}
                    onClick={() => setActiveChapter(idx)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      activeChapter === idx
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {ch.timestamp} · {ch.label.slice(0, 18)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Structured Lesson Blocks */}
          <div className="space-y-6 p-6">
            {currentLesson.contentBlocks.map((block) => (
              <div key={block.heading} className="space-y-3">
                <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
                  {block.heading}
                </h2>
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {block.body}
                </p>
                {block.formulaOrCode && (
                  <pre className="overflow-x-auto rounded-xl border border-blue-200 bg-slate-950 p-4 font-mono text-xs text-blue-200 dark:border-slate-800">
                    <code>{block.formulaOrCode}</code>
                  </pre>
                )}
                {block.keyPoint && (
                  <div className="rounded-xl border-l-4 border-violet-600 bg-violet-50/70 px-4 py-2.5 text-xs font-medium text-violet-950 dark:bg-violet-950/30 dark:text-violet-200">
                    <strong>Key Takeaway:</strong> {block.keyPoint}
                  </div>
                )}
              </div>
            ))}

            {/* Quick Tools Row */}
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-5 dark:border-slate-800">
              <Button size="sm" variant="outline" onClick={handleDownloadNotes}>
                <Download className="h-3.5 w-3.5" /> Download Notes (.md)
              </Button>
              <Button size="sm" variant="outline" onClick={handleSaveNote}>
                <BookmarkPlus className="h-3.5 w-3.5" /> Save to Notes
              </Button>
              <Button size="sm" variant="outline" onClick={handleCreateFlashcard}>
                <BookMarked className="h-3.5 w-3.5" /> Create Flashcard
              </Button>
              <Link
                to={`/app/tutor?prompt=${encodeURIComponent(`Help me understand ${currentLesson.title}`)}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
              >
                <Bot className="h-3.5 w-3.5" /> Discuss with AI Tutor
              </Link>
            </div>
          </div>
        </Card>

        {/* Lesson Knowledge Checkpoint */}
        <Card>
          <CardHeader
            title="Knowledge Checkpoint"
            subtitle="Verify understanding before marking this lesson complete"
            action={<Badge tone="purple">+50 XP on Completion</Badge>}
          />
          <div className="space-y-4 p-6">
            <p className="text-sm font-bold text-slate-900 dark:text-white">
              {currentLesson.checkpointQuestion.prompt}
            </p>
            <div className="grid gap-2">
              {currentLesson.checkpointQuestion.options.map((opt) => (
                <label
                  key={opt}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-xs font-medium transition ${
                    checkpointPick === opt
                      ? 'border-blue-600 bg-blue-50/70 font-semibold dark:bg-blue-950/40'
                      : 'border-slate-200 hover:border-blue-300 dark:border-slate-700'
                  }`}
                >
                  <input
                    type="radio"
                    name="checkpoint"
                    checked={checkpointPick === opt}
                    onChange={() => {
                      setCheckpointPick(opt);
                      setCheckpointChecked(false);
                    }}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>

            {checkpointChecked && (
              <div
                className={`rounded-xl border p-3.5 text-xs ${
                  isCorrect
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
                    : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200'
                }`}
              >
                <strong>{isCorrect ? 'Correct!' : 'Review this concept:'}</strong>{' '}
                {currentLesson.checkpointQuestion.explanation}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!checkpointPick}
                onClick={() => setCheckpointChecked(true)}
              >
                <Sparkles className="h-3.5 w-3.5" /> Check Answer
              </Button>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant={isCompleted ? 'secondary' : 'primary'}
                  onClick={() => {
                    toggleLessonComplete(currentLesson.id);
                    notify(
                      isCompleted ? 'Lesson Unmarked' : 'Lesson Completed!',
                      isCompleted ? 'Removed completion mark.' : 'Earned +50 XP!',
                      'success'
                    );
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isCompleted ? 'Completed ✓' : 'Mark Lesson Complete'}
                </Button>

                {nextLesson && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => handleSelectLesson(nextLesson.id)}
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
