import { Link } from 'react-router-dom';
import { Bot, CheckCircle2, Users } from 'lucide-react';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export function StudyGroupsPage() {
  const { studyGroups, toggleJoinGroup } = useLearningOS();
  const { notify } = useToast();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
              Community Study Groups
            </h1>
            <Badge tone="slate">Demo Study Circles</Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Join peer study circles, share weekly goals, and tackle discussion prompts with AI Tutor.
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {studyGroups.map((group) => (
          <Card key={group.id} className="flex flex-col justify-between p-6">
            <div>
              <div className="flex items-center justify-between gap-2">
                <Badge tone="blue">{group.subjectName}</Badge>
                <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
                  <Users className="h-3.5 w-3.5" /> {group.membersCount} learners · {group.gradeLevel}
                </span>
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-slate-950 dark:text-white">
                {group.name}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                <strong>Weekly Circle Goal:</strong> {group.weeklyGoal}
              </p>

              <div className="mt-4 rounded-xl border border-purple-100 bg-purple-50/50 p-3.5 text-xs text-slate-700 dark:border-purple-900 dark:bg-purple-950/30 dark:text-slate-200">
                <strong className="text-purple-700 dark:text-purple-300">Active Discussion Prompt:</strong>{' '}
                {group.activePrompt}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
              <Link
                to={`/app/tutor?prompt=${encodeURIComponent(group.activePrompt)}`}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline dark:text-blue-400"
              >
                <Bot className="h-3.5 w-3.5" /> Explore Prompt with AI Tutor
              </Link>

              <Button
                size="sm"
                variant={group.joined ? 'outline' : 'primary'}
                onClick={() => {
                  toggleJoinGroup(group.id);
                  notify(
                    group.joined ? 'Left Study Group' : 'Joined Study Group!',
                    group.name,
                    'info'
                  );
                }}
              >
                {group.joined ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Joined
                  </>
                ) : (
                  'Join Circle'
                )}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
