import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Calendar,
  CalendarCheck,
  Clock,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { apiRequest } from '../lib/api';
import { StudyPlanItem, Subject } from '../types';
import { DEMO_EXAM_COUNTDOWNS } from '../data/communityData';
import { useToast } from '../context/ToastContext';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';

const WEEKLY_SCHEDULE = [
  { day: 'Mon', focus: 'Mathematics — Linear & Quadratic Drills', mins: 45, slot: '4:00 PM' },
  { day: 'Tue', focus: 'Physics — Free-Body & Net Force Gap Fix', mins: 40, slot: '5:00 PM' },
  { day: 'Wed', focus: 'Chemistry — Equation Balancing & pH', mins: 35, slot: '4:30 PM' },
  { day: 'Thu', focus: 'AI Tutor Socratic Check + Flashcards', mins: 30, slot: '5:00 PM' },
  { day: 'Fri', focus: 'Computer Science — Recursion & Big-O', mins: 45, slot: '4:00 PM' },
  { day: 'Sat', focus: 'Timed STEM Mock Exam Simulation', mins: 60, slot: '10:30 AM' },
  { day: 'Sun', focus: 'Mistake Notebook Review & Weekly Report', mins: 30, slot: '11:00 AM' },
];

export function StudyPlanPage() {
  const { notify } = useToast();
  const [plans, setPlans] = useState<StudyPlanItem[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [priority, setPriority] = useState<'HIGH' | 'MEDIUM' | 'LOW'>('MEDIUM');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      apiRequest<{ studyPlans: StudyPlanItem[] }>('/study-plans'),
      apiRequest<{ subjects: Subject[] }>('/subjects'),
    ]).then(([sp, sub]) => {
      setPlans(sp.studyPlans);
      setSubjects(sub.subjects);
    });
  }, []);

  const handleAutoGenerate = async () => {
    setGenerating(true);
    try {
      const data = await apiRequest<{ studyPlans: StudyPlanItem[]; newlyCreatedCount: number }>(
        '/study-plans/generate',
        { method: 'POST' }
      );
      setPlans(data.studyPlans);
      notify(
        'AI Study Plan Refreshed',
        `Generated ${data.newlyCreatedCount} adaptive tasks from your weak topics.`,
        'success'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    setSaving(true);
    try {
      const data = await apiRequest<{ studyPlan: StudyPlanItem }>('/study-plans', {
        method: 'POST',
        body: JSON.stringify({
          title,
          description,
          subjectId: subjectId || null,
          priority,
          planType: 'NEXT_LESSON',
        }),
      });
      setPlans((prev) => [data.studyPlan, ...prev]);
      setTitle('');
      setDescription('');
      setShowForm(false);
      notify('Goal Added', 'Study mission saved to PostgreSQL.', 'success');
    } finally {
      setSaving(false);
    }
  };

  const toggleComplete = async (item: StudyPlanItem) => {
    const data = await apiRequest<{ studyPlan: StudyPlanItem }>(`/study-plans/${item.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isCompleted: !item.isCompleted }),
    });
    setPlans((prev) => prev.map((p) => (p.id === item.id ? data.studyPlan : p)));
  };

  const deleteItem = async (id: string) => {
    await apiRequest(`/study-plans/${id}`, { method: 'DELETE' });
    setPlans((prev) => prev.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            AI Study Planner & Weekly Timetable
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Weekly schedule, exam countdowns, subject time allocation, and live adaptive missions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button onClick={handleAutoGenerate} loading={generating}>
            <RefreshCw className="h-4 w-4" /> AI Auto-Generate Plan
          </Button>
          <Button variant="outline" onClick={() => setShowForm((v) => !v)}>
            <Plus className="h-4 w-4" /> Add Mission
          </Button>
        </div>
      </div>

      {showForm && (
        <Card className="p-6">
          <form onSubmit={handleCreateCustom} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Mission title"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 sm:col-span-2"
              />
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'HIGH' | 'MEDIUM' | 'LOW')}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="HIGH">High Priority</option>
                <option value="MEDIUM">Medium Priority</option>
                <option value="LOW">Low Priority</option>
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                <option value="">General Study</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Success criteria or topic goal..."
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950 sm:col-span-2"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={saving}>
                Save Mission
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Weekly Calendar & Timetable */}
      <Card>
        <CardHeader
          title="Weekly Study Calendar & Time Allocation"
          subtitle="Recommended 285 min/week adaptive cadence (sample timetable)"
          action={<Calendar className="h-4 w-4 text-blue-600" />}
        />
        <div className="grid gap-3 p-6 sm:grid-cols-2 lg:grid-cols-7">
          {WEEKLY_SCHEDULE.map((slot) => (
            <div
              key={slot.day}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-950/50"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-display text-sm font-extrabold text-blue-600 dark:text-blue-400">
                    {slot.day}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400">{slot.slot}</span>
                </div>
                <p className="mt-2 text-xs font-semibold leading-snug text-slate-800 dark:text-slate-200">
                  {slot.focus}
                </p>
              </div>
              <div className="mt-3 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                <Clock className="h-3 w-3" /> {slot.mins} mins
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Live Missions */}
        <Card className="lg:col-span-8">
          <CardHeader
            title="Adaptive Revision & Learning Missions"
            subtitle="Live tasks persisted in PostgreSQL"
            action={<CalendarCheck className="h-4 w-4 text-purple-600" />}
          />
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="flex flex-col justify-between gap-3 px-6 py-4 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={plan.isCompleted}
                    onChange={() => toggleComplete(plan)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 cursor-pointer"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm font-bold ${
                          plan.isCompleted
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {plan.title}
                      </span>
                      <Badge tone={plan.priority === 'HIGH' ? 'rose' : 'blue'}>
                        {plan.priority}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {plan.description}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {plan.subject && plan.topic && (
                    <>
                      <Link
                        to={`/app/tutor?subjectId=${plan.subject.id}&topicId=${plan.topic.id}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300"
                      >
                        <Bot className="h-3.5 w-3.5" /> Tutor
                      </Link>
                      <Link
                        to={`/app/quizzes?subjectId=${plan.subject.id}&topicId=${plan.topic.id}`}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Quiz
                      </Link>
                    </>
                  )}
                  <button
                    onClick={() => deleteItem(plan.id)}
                    className="rounded p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Exam Priorities */}
        <Card className="lg:col-span-4">
          <CardHeader title="Exam Priorities" subtitle="Sample countdowns" />
          <div className="space-y-3 p-5">
            {DEMO_EXAM_COUNTDOWNS.map((ex) => {
              const days = Math.max(
                1,
                Math.ceil((new Date(ex.targetDate).getTime() - Date.now()) / 86400000)
              );
              return (
                <div
                  key={ex.id}
                  className="rounded-xl border border-slate-100 p-3.5 text-xs dark:border-slate-800"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 dark:text-white">{ex.title}</span>
                    <Badge tone={days <= 7 ? 'amber' : 'blue'}>{days}d left</Badge>
                  </div>
                  <div className="mt-1 text-slate-500">
                    {ex.subjectName} · Readiness: {ex.readinessPct}%
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
