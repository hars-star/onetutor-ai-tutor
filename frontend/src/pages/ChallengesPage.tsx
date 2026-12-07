import { useState } from 'react';
import { CheckCircle2, Flame, Trophy, Zap } from 'lucide-react';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function ChallengesPage() {
  const { challenges, completeChallenge, xp } = useLearningOS();
  const { notify } = useToast();
  const [picks, setPicks] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});

  const submitChallenge = (challengeId: string) => {
    const ch = challenges.find((c) => c.id === challengeId);
    if (!ch) return;
    const picked = picks[challengeId];
    if (!picked) return;

    if (picked === ch.question.correctAnswer) {
      completeChallenge(ch.id);
      setFeedback((p) => ({
        ...p,
        [ch.id]: `Correct! ${ch.question.explanation}`,
      }));
      notify('Challenge Completed!', `Earned +${ch.xpReward} XP!`, 'success');
    } else {
      setFeedback((p) => ({
        ...p,
        [ch.id]: `Not quite — hint: focus on ${ch.question.conceptTag}. Try again!`,
      }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Daily & Weekly Mastery Challenges
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            High-impact conceptual sprints to earn bonus XP and protect your streak.
          </p>
        </div>
        <Badge tone="blue">
          <Zap className="h-3.5 w-3.5" /> {xp} XP
        </Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {challenges.map((ch) => (
          <Card key={ch.id}>
            <CardHeader
              title={ch.title}
              subtitle={`${ch.subjectName} · ${ch.description}`}
              action={
                <Badge tone={ch.completed ? 'green' : ch.cadence === 'WEEKLY' ? 'purple' : 'amber'}>
                  {ch.completed ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Claimed
                    </>
                  ) : (
                    <>
                      {ch.cadence === 'WEEKLY' ? <Trophy className="h-3 w-3" /> : <Flame className="h-3 w-3" />}
                      +{ch.xpReward} XP
                    </>
                  )}
                </Badge>
              }
            />
            <div className="space-y-4 p-6">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {ch.question.prompt}
              </p>

              <div className="grid gap-2">
                {ch.question.options.map((opt) => (
                  <label
                    key={opt}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-xs font-medium ${
                      picks[ch.id] === opt
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <input
                      type="radio"
                      name={ch.id}
                      disabled={ch.completed}
                      checked={picks[ch.id] === opt}
                      onChange={() => setPicks((p) => ({ ...p, [ch.id]: opt }))}
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>

              {feedback[ch.id] && (
                <div className="rounded-xl bg-blue-50/70 p-3 text-xs text-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
                  {feedback[ch.id]}
                </div>
              )}

              {!ch.completed && (
                <Button
                  size="sm"
                  disabled={!picks[ch.id]}
                  onClick={() => submitChallenge(ch.id)}
                >
                  Verify & Claim +{ch.xpReward} XP
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
