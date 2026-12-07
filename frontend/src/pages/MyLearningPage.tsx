import { Link } from 'react-router-dom';
import { BookMarked, BookOpen, Bot, CheckCircle2, FileText, Flame, Sparkles } from 'lucide-react';
import { DEMO_COURSES } from '../data/coursesData';
import { useLearningOS } from '../context/LearningOSContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';

export function MyLearningPage() {
  const { enrolledCourseIds, completedLessonIds, flashcards, notes, mistakes, xp } = useLearningOS();

  const enrolledCourses = DEMO_COURSES.filter((c) => enrolledCourseIds.includes(c.id));
  const dueCards = flashcards.filter((f) => f.confidence === 'NEW' || f.confidence === 'AGAIN' || f.confidence === 'HARD');
  const openMistakes = mistakes.filter((m) => !m.resolved);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            My Learning Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Your active courses, spaced-repetition reviews, study notes, and unresolved concept gaps.
          </p>
        </div>
        <Badge tone="blue">{xp} Total XP</Badge>
      </div>

      {/* Quick Action Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link
          to="/app/flashcards"
          className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-blue-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Flashcards Due</span>
            <BookMarked className="h-4.5 w-4.5 text-blue-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
            {dueCards.length}
          </div>
          <p className="mt-1 text-xs text-blue-600 dark:text-blue-400">Start spaced review →</p>
        </Link>

        <Link
          to="/app/mistakes"
          className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-amber-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Open Mistakes</span>
            <Flame className="h-4.5 w-4.5 text-amber-500" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
            {openMistakes.length}
          </div>
          <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">Review & retry →</p>
        </Link>

        <Link
          to="/app/notes"
          className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-purple-300 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Saved Notes</span>
            <FileText className="h-4.5 w-4.5 text-purple-600" />
          </div>
          <div className="mt-2 font-display text-3xl font-extrabold text-slate-950 dark:text-white">
            {notes.length}
          </div>
          <p className="mt-1 text-xs text-purple-600 dark:text-purple-400">Open Notebook →</p>
        </Link>

        <Link
          to="/app/tutor"
          className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-600 to-violet-600 p-5 text-white shadow-sm transition hover:opacity-95"
        >
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-blue-100">
            <span>AI Personal Tutor</span>
            <Bot className="h-4.5 w-4.5" />
          </div>
          <div className="mt-2 font-display text-xl font-extrabold">Ask Any Question</div>
          <p className="mt-1 text-xs text-blue-100">English · Hindi · Gujarati →</p>
        </Link>
      </div>

      {/* Enrolled Courses Progress */}
      <Card>
        <CardHeader
          title="Enrolled Courses"
          subtitle="Structured learning studios with interactive checkpoints (demo courses)"
          action={
            <Link to="/app/discover" className="text-xs font-semibold text-blue-600 hover:underline">
              Browse Catalog →
            </Link>
          }
        />
        <div className="grid gap-4 p-6 md:grid-cols-2">
          {enrolledCourses.map((course) => {
            const done = course.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
            const pct = Math.round((done / course.lessons.length) * 100);
            const nextLesson =
              course.lessons.find((l) => !completedLessonIds.includes(l.id)) ?? course.lessons[0];

            return (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 p-5 dark:border-slate-800"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="blue">{course.subjectName}</Badge>
                    <Badge tone="purple">{course.level}</Badge>
                  </div>
                  <Link
                    to={`/app/courses/${course.id}`}
                    className="mt-3 block font-display text-lg font-bold text-slate-950 hover:text-blue-600 dark:text-white"
                  >
                    {course.title}
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">{course.description}</p>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <span>
                        {done}/{course.lessons.length} lessons completed
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <ProgressBar value={pct} />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={`/app/lessons/${nextLesson.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white"
                    >
                      <BookOpen className="h-3.5 w-3.5" /> Continue: {nextLesson.title.slice(0, 26)}
                    </Link>
                    <Link
                      to={`/app/courses/${course.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Syllabus
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Recent Notes */}
      <Card>
        <CardHeader
          title="Recent Study Notes"
          action={
            <Link to="/app/notes" className="text-xs font-semibold text-blue-600 hover:underline">
              Manage Notes →
            </Link>
          }
        />
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {notes.slice(0, 3).map((note) => (
            <div key={note.id} className="flex items-center justify-between gap-3 px-6 py-4">
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">{note.title}</div>
                <div className="mt-0.5 text-xs text-slate-500">
                  {note.subjectName} · Source: {note.source.replace('_', ' ')}
                </div>
              </div>
              <Link
                to="/app/notes"
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <Sparkles className="h-3.5 w-3.5" /> Open
              </Link>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
