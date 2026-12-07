import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  Clock,
  Download,
  GraduationCap,
  Play,
  Sparkles,
} from 'lucide-react';
import { DEMO_COURSES } from '../data/coursesData';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';

export function CourseDetailPage() {
  const { courseId } = useParams();
  const { completedLessonIds, enrolledCourseIds, toggleEnrollCourse, addFlashcard } = useLearningOS();
  const { notify } = useToast();

  const course = DEMO_COURSES.find((c) => c.id === courseId) ?? DEMO_COURSES[0];
  const enrolled = enrolledCourseIds.includes(course.id);
  const doneCount = course.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
  const pct = Math.round((doneCount / course.lessons.length) * 100);

  // Group lessons by moduleTitle
  const modules = Array.from(new Set(course.lessons.map((l) => l.moduleTitle))).map((modTitle) => ({
    title: modTitle,
    lessons: course.lessons.filter((l) => l.moduleTitle === modTitle),
  }));

  const handleDownloadCourseNotes = () => {
    const md = course.lessons.map((l) => l.notesMarkdown).join('\n---\n\n');
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${course.slug}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
    notify('Notes Downloaded', `Exported ${course.title} study guide (.md).`, 'success');
  };

  const handleCreateCourseFlashcard = () => {
    const first = course.lessons[0];
    addFlashcard({
      subjectName: course.subjectName,
      deckName: course.title,
      front: first.checkpointQuestion.prompt,
      back: `${first.checkpointQuestion.correctAnswer} — ${first.checkpointQuestion.explanation}`,
      hint: first.moduleTitle,
    });
    notify('Flashcard Created', `Added checkpoint card to ${course.title} deck (+15 XP).`, 'success');
  };

  return (
    <div className="space-y-6">
      <Link
        to="/app/courses"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Courses
      </Link>

      {/* Course Banner */}
      <div className={`rounded-3xl bg-gradient-to-r ${course.accentGradient} p-6 text-white shadow-xl sm:p-8`}>
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/20 px-3 py-0.5 text-xs font-bold">
                {course.subjectName}
              </span>
              <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-semibold">
                {course.level} · {course.gradeRange}
              </span>
              <span className="rounded-full bg-black/20 px-3 py-0.5 text-xs font-medium">
                Sample Curriculum Course
              </span>
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
              {course.title}
            </h1>
            <p className="mt-2 text-sm text-white/90">{course.description}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                to={`/app/lessons/${course.lessons[0].id}`}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 shadow-sm hover:bg-blue-50"
              >
                <Play className="h-4 w-4 text-blue-600" /> Start First Lesson
              </Link>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toggleEnrollCourse(course.id)}
              >
                {enrolled ? 'Enrolled ✓' : 'Enroll in Course'}
              </Button>
              <Button variant="secondary" size="sm" onClick={handleDownloadCourseNotes}>
                <Download className="h-4 w-4" /> Download Notes
              </Button>
              <Button variant="secondary" size="sm" onClick={handleCreateCourseFlashcard}>
                <BookMarked className="h-4 w-4" /> Save Flashcard
              </Button>
            </div>
          </div>

          <div className="min-w-[240px] rounded-2xl border border-white/20 bg-black/20 p-5 backdrop-blur-sm">
            <div className="text-xs font-semibold text-white/80">Course Progress</div>
            <div className="mt-1 font-display text-3xl font-extrabold">{pct}%</div>
            <div className="mt-2">
              <ProgressBar value={pct} colorClass="from-white to-blue-200" />
            </div>
            <div className="mt-2 text-xs text-white/80">
              {doneCount} of {course.lessons.length} lessons completed · {course.estimatedHours} hrs
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Modules & Lessons */}
        <div className="space-y-4 lg:col-span-8">
          {modules.map((mod) => (
            <Card key={mod.title}>
              <CardHeader title={mod.title} subtitle={`${mod.lessons.length} interactive lessons`} />
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {mod.lessons.map((lesson) => {
                  const completed = completedLessonIds.includes(lesson.id);
                  return (
                    <div
                      key={lesson.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-6 py-4"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                            completed
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-slate-100 text-slate-500 dark:bg-slate-800'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                        </div>
                        <div>
                          <Link
                            to={`/app/lessons/${lesson.id}`}
                            className="text-sm font-bold text-slate-900 hover:text-blue-600 dark:text-white"
                          >
                            {lesson.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-slate-500">{lesson.summary}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="h-3.5 w-3.5" /> {lesson.durationMinutes}m
                        </span>
                        <Link
                          to={`/app/lessons/${lesson.id}`}
                          className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-600 dark:bg-slate-800"
                        >
                          {completed ? 'Review' : 'Start'}
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>

        {/* Instructor & Learning Outcomes */}
        <div className="space-y-4 lg:col-span-4">
          <Card>
            <CardHeader
              title="Learning Outcomes"
              action={<Sparkles className="h-4 w-4 text-purple-600" />}
            />
            <ul className="space-y-2.5 p-6 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              {course.outcomes.map((out) => (
                <li key={out} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{out}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Course Instructor"
              action={<GraduationCap className="h-4 w-4 text-blue-600" />}
            />
            <div className="p-6">
              <div className="font-display text-base font-bold text-slate-950 dark:text-white">
                {course.instructor.name}
              </div>
              <Badge tone="blue" className="mt-1">
                {course.instructor.credential}
              </Badge>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {course.instructor.bio}
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
