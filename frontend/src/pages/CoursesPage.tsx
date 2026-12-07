import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CheckCircle2, Compass } from 'lucide-react';
import { DEMO_COURSES } from '../data/coursesData';
import { useLearningOS } from '../context/LearningOSContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';

export function CoursesPage() {
  const { enrolledCourseIds, completedLessonIds } = useLearningOS();
  const [filter, setFilter] = useState<'ENROLLED' | 'ALL'>('ENROLLED');

  const list =
    filter === 'ENROLLED'
      ? DEMO_COURSES.filter((c) => enrolledCourseIds.includes(c.id))
      : DEMO_COURSES;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            My Courses
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track module completion, launch interactive lessons, and download structured notes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
            <button
              onClick={() => setFilter('ENROLLED')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                filter === 'ENROLLED'
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Enrolled ({enrolledCourseIds.length})
            </button>
            <button
              onClick={() => setFilter('ALL')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                filter === 'ALL'
                  ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              All 12 Courses
            </button>
          </div>

          <Link
            to="/app/discover"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Compass className="h-4 w-4 text-blue-600" /> Discover
          </Link>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.map((course) => {
          const done = course.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
          const pct = Math.round((done / course.lessons.length) * 100);
          const nextLesson =
            course.lessons.find((l) => !completedLessonIds.includes(l.id)) ?? course.lessons[0];

          return (
            <Card key={course.id} className="flex flex-col justify-between overflow-hidden">
              <div>
                <div className={`h-2 w-full bg-gradient-to-r ${course.accentGradient}`} />
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone="blue">{course.subjectName}</Badge>
                    <Badge tone={pct === 100 ? 'green' : 'purple'}>
                      {pct === 100 ? 'Completed' : course.level}
                    </Badge>
                  </div>
                  <Link
                    to={`/app/courses/${course.id}`}
                    className="mt-3 block font-display text-lg font-bold text-slate-950 hover:text-blue-600 dark:text-white"
                  >
                    {course.title}
                  </Link>
                  <p className="mt-1 text-xs text-slate-500">
                    Instructor: {course.instructor.name} · {course.gradeRange}
                  </p>
                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                      <span>
                        {done}/{course.lessons.length} lessons
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                <Link
                  to={`/app/courses/${course.id}`}
                  className="text-xs font-semibold text-slate-700 hover:text-blue-600 dark:text-slate-300"
                >
                  Course Details
                </Link>
                <Link
                  to={`/app/lessons/${nextLesson.id}`}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  {pct === 100 ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Review
                    </>
                  ) : (
                    <>
                      <BookOpen className="h-3.5 w-3.5" /> Resume
                    </>
                  )}
                </Link>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
