import { useState } from 'react';
import { Flame, Trophy, Zap } from 'lucide-react';
import { DEMO_LEADERBOARD } from '../data/communityData';
import { useAuth } from '../context/AuthContext';
import { useLearningOS } from '../context/LearningOSContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export function LeaderboardPage() {
  const { user } = useAuth();
  const { xp } = useLearningOS();
  const [scope, setScope] = useState<'WEEKLY' | 'ALL_TIME'>('WEEKLY');

  const multiplier = scope === 'WEEKLY' ? 1 : 2.2;
  const rows = [
    ...DEMO_LEADERBOARD.map((e) => ({
      ...e,
      xp: Math.round(e.xp * multiplier),
    })),
    {
      rank: 0,
      name: `${user?.fullName ?? 'You'} (You)`,
      grade: user?.profile?.grade ?? 'Grade 9',
      xp: Math.round(xp * (scope === 'WEEKLY' ? 1 : 1.5)),
      streak: user?.profile?.currentStreak ?? 4,
      masteryAvg: 74,
      isDemo: false,
      isCurrentUser: true,
    },
  ]
    .sort((a, b) => b.xp - a.xp)
    .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
              Learner Leaderboard
            </h1>
            <Badge tone="amber">Sample Demo Cohort + Your Live XP</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Rankings reward verified mastery quizzes, resolved mistakes, and consistent streaks.
          </p>
        </div>

        <div className="flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            onClick={() => setScope('WEEKLY')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              scope === 'WEEKLY'
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            This Week
          </button>
          <button
            onClick={() => setScope('ALL_TIME')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
              scope === 'ALL_TIME'
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Top 3 Podium */}
      <div className="grid gap-4 sm:grid-cols-3">
        {rows.slice(0, 3).map((entry) => (
          <Card
            key={entry.name}
            className={`p-5 ${
              entry.isCurrentUser
                ? 'border-blue-400 ring-2 ring-blue-500/20'
                : ''
            }`}
          >
            <div className="flex items-center justify-between">
              <Badge tone={entry.rank === 1 ? 'amber' : entry.rank === 2 ? 'blue' : 'purple'}>
                <Trophy className="h-3.5 w-3.5" /> Rank #{entry.rank}
              </Badge>
              <span className="text-xs font-semibold text-slate-400">{entry.grade}</span>
            </div>
            <div className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
              {entry.name}
            </div>
            <div className="mt-2 flex items-center gap-4 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                <Zap className="h-3.5 w-3.5" /> {entry.xp} XP
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <Flame className="h-3.5 w-3.5" /> {entry.streak}d
              </span>
              <span>{entry.masteryAvg}% mastery</span>
            </div>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Cohort Standings"
          subtitle="Demo cohort participants are clearly labeled; your live XP updates as you learn"
        />
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {rows.map((row) => (
            <div
              key={row.name}
              className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${
                row.isCurrentUser ? 'bg-blue-50/70 dark:bg-blue-950/30' : ''
              }`}
            >
              <div className="flex items-center gap-4">
                <span className="w-6 font-display text-base font-extrabold text-slate-400">
                  #{row.rank}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {row.name}
                    </span>
                    {row.isCurrentUser ? (
                      <Badge tone="blue">Live Account</Badge>
                    ) : (
                      <Badge tone="slate">Demo Peer</Badge>
                    )}
                  </div>
                  <div className="text-xs text-slate-500">
                    {row.grade} · Avg Mastery: {row.masteryAvg}%
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs font-bold">
                <span className="flex items-center gap-1 text-amber-600">
                  <Flame className="h-3.5 w-3.5" /> {row.streak}d
                </span>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
                  {row.xp} XP
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
