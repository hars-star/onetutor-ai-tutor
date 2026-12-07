import { Link } from 'react-router-dom';
import { Award, BookOpen, Flame, Globe, Settings, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLearningOS } from '../context/LearningOSContext';
import { DEMO_ACHIEVEMENTS } from '../data/communityData';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export function ProfilePage() {
  const { user } = useAuth();
  const { xp, completedLessonIds, notes, flashcards } = useLearningOS();
  const level = Math.floor(xp / 500) + 1;

  const initials = (user?.fullName || 'OT')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Profile Hero */}
      <Card className="overflow-hidden">
        <div className="h-28 bg-gradient-to-r from-[#09112B] via-[#1D4ED8] to-[#7C3AED]" />
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-white bg-gradient-to-br from-blue-600 to-violet-600 font-display text-2xl font-extrabold text-white shadow-lg dark:border-slate-900">
                {initials}
              </div>
              <div className="pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
                    {user?.fullName}
                  </h1>
                  <Badge tone="purple">Level {level} Scholar</Badge>
                  <Badge tone="blue">{user?.role}</Badge>
                </div>
                <p className="text-xs text-slate-500">
                  {user?.email} · {user?.profile?.grade ?? 'Grade 9'} ·{' '}
                  {user?.profile?.preferredLanguage ?? 'ENGLISH'}
                </p>
              </div>
            </div>

            <Link
              to="/app/settings"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Settings className="h-3.5 w-3.5" /> Edit Profile & Settings
            </Link>
          </div>
        </div>
      </Card>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Zap className="h-4 w-4 text-blue-600" /> Total XP
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            {xp}
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Flame className="h-4 w-4 text-amber-500" /> Active Streak
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            {user?.profile?.currentStreak ?? 0} days
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <BookOpen className="h-4 w-4 text-emerald-600" /> Lessons Done
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            {completedLessonIds.length}
          </div>
        </Card>
        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Globe className="h-4 w-4 text-purple-600" /> Notes & Cards
          </div>
          <div className="mt-2 font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            {notes.length + flashcards.length}
          </div>
        </Card>
      </div>

      {/* Learning Goals & Focus Subjects */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader title="Learning Goals & Preferences" />
          <div className="space-y-4 p-6 text-sm">
            <div>
              <div className="text-xs font-bold uppercase text-slate-400">Personal Goal</div>
              <p className="mt-1 text-slate-700 dark:text-slate-300">
                {user?.profile?.learningGoals ?? 'Build strong conceptual foundations.'}
              </p>
            </div>
            <div>
              <div className="text-xs font-bold uppercase text-slate-400">Preferred Subjects</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(user?.profile?.subjectPreferences ?? ['mathematics', 'physics']).map((s) => (
                  <Badge key={s} tone="blue">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Unlocked Badges"
            action={<Award className="h-4 w-4 text-amber-500" />}
          />
          <div className="space-y-2.5 p-6">
            {DEMO_ACHIEVEMENTS.filter((a) => a.unlocked).map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800"
              >
                <span className="font-bold text-slate-900 dark:text-white">{a.title}</span>
                <Badge tone="amber">{a.tier}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
