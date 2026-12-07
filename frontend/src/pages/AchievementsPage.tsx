import { Award, CheckCircle2, Lock } from 'lucide-react';
import { DEMO_ACHIEVEMENTS } from '../data/communityData';
import { useLearningOS } from '../context/LearningOSContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';

export function AchievementsPage() {
  const { mistakes, studyGroups, xp } = useLearningOS();

  const resolvedCount = mistakes.filter((m) => m.resolved).length;
  const joinedCount = studyGroups.filter((g) => g.joined).length;

  const computed = DEMO_ACHIEVEMENTS.map((ach) => {
    if (ach.id === 'ach-4' && resolvedCount >= 3) {
      return { ...ach, unlocked: true, progressLabel: 'Completed' };
    }
    if (ach.id === 'ach-6' && joinedCount >= 1) {
      return { ...ach, unlocked: true, progressLabel: `${joinedCount} group joined` };
    }
    return ach;
  });

  const unlockedCount = computed.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Achievements & Mastery Badges
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Earned by demonstrating real understanding, consistency, and community collaboration.
          </p>
        </div>
        <Badge tone="blue">
          {unlockedCount}/{computed.length} Unlocked · {xp} XP
        </Badge>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {computed.map((ach) => (
          <Card
            key={ach.id}
            className={`p-6 transition ${
              ach.unlocked
                ? 'border-blue-200 bg-gradient-to-br from-white to-blue-50/40 dark:border-blue-800 dark:from-slate-900 dark:to-blue-950/20'
                : 'opacity-75'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-2xl ${
                  ach.unlocked
                    ? 'bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-400 dark:bg-slate-800'
                }`}
              >
                {ach.unlocked ? <Award className="h-5 w-5" /> : <Lock className="h-5 w-5" />}
              </div>
              <Badge
                tone={
                  ach.tier === 'PLATINUM'
                    ? 'purple'
                    : ach.tier === 'GOLD'
                    ? 'amber'
                    : ach.tier === 'SILVER'
                    ? 'blue'
                    : 'slate'
                }
              >
                {ach.tier} · +{ach.xpBonus} XP
              </Badge>
            </div>

            <h2 className="mt-4 font-display text-base font-bold text-slate-950 dark:text-white">
              {ach.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {ach.description}
            </p>

            <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold">
              {ach.unlocked ? (
                <span className="flex items-center gap-1 text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" /> {ach.progressLabel}
                </span>
              ) : (
                <span className="text-slate-500">Progress: {ach.progressLabel}</span>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
