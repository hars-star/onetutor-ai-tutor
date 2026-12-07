import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Compass, Search, Sparkles } from 'lucide-react';
import { DEMO_COURSES } from '../data/coursesData';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';

export function DiscoverPage() {
  const { enrolledCourseIds, toggleEnrollCourse } = useLearningOS();
  const { notify } = useToast();

  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');

  const subjects = ['ALL', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Computer Science'];
  const levels = ['ALL', 'FOUNDATIONAL', 'INTERMEDIATE', 'ADVANCED'];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return DEMO_COURSES.filter((c) => {
      if (subjectFilter !== 'ALL' && c.subjectName !== subjectFilter) return false;
      if (levelFilter !== 'ALL' && c.level !== levelFilter) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q) &&
        !c.subjectName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [search, subjectFilter, levelFilter]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <Compass className="h-3.5 w-3.5" /> 12 Curated Courses · 72 Interactive Lessons (Demo Catalog)
            </div>
            <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">
              Discover Your Next Mastery Track
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-blue-100">
              Every course pairs structured lessons with AI Tutor checkpoints, flashcards, and adaptive quizzes.
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search courses by title, topic, or skill..."
              className="w-full rounded-xl border border-slate-200 py-2 pr-3 pl-9 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s === 'ALL' ? 'All Subjects' : s}
              </option>
            ))}
          </select>

          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950"
          >
            {levels.map((l) => (
              <option key={l} value={l}>
                {l === 'ALL' ? 'All Levels' : l}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {/* Course Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((course) => {
          const enrolled = enrolledCourseIds.includes(course.id);
          return (
            <Card key={course.id} className="flex flex-col justify-between overflow-hidden">
              <div>
                <div className={`h-2 w-full bg-gradient-to-r ${course.accentGradient}`} />
                <div className="p-5">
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
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {course.description}
                  </p>

                  <div className="mt-4 flex items-center gap-4 text-[11px] font-medium text-slate-500">
                    <span className="flex items-center gap-1">
                      <BookOpen className="h-3.5 w-3.5" /> {course.lessons.length} lessons
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {course.estimatedHours}h
                    </span>
                    <span>{course.gradeRange}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3 dark:border-slate-800 dark:bg-slate-950/40">
                <Link
                  to={`/app/courses/${course.id}`}
                  className="text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
                >
                  View Syllabus →
                </Link>
                <Button
                  size="sm"
                  variant={enrolled ? 'outline' : 'primary'}
                  onClick={() => {
                    toggleEnrollCourse(course.id);
                    notify(
                      enrolled ? 'Unenrolled' : 'Enrolled!',
                      `${course.title} ${enrolled ? 'removed from' : 'added to'} My Courses.`,
                      'info'
                    );
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {enrolled ? 'Enrolled' : 'Enroll'}
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
