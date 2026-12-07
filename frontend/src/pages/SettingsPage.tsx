import React, { useState } from 'react';
import { CheckCircle2, KeyRound, Moon, Sun, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { apiRequest, ApiError, setStoredToken } from '../lib/api';
import { Language } from '../types';
import { Card, CardHeader } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

const GRADES = [
  'Grade 5',
  'Grade 6',
  'Grade 7',
  'Grade 8',
  'Grade 9',
  'Grade 10',
  'Grade 11',
  'Grade 12',
  'College / University',
  'Educator',
];

const SUBJECT_OPTIONS = [
  { slug: 'mathematics', label: 'Mathematics' },
  { slug: 'physics', label: 'Physics' },
  { slug: 'chemistry', label: 'Chemistry' },
  { slug: 'biology', label: 'Biology' },
  { slug: 'english', label: 'English' },
  { slug: 'computer-science', label: 'Computer Science' },
];

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const { notify } = useToast();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [grade, setGrade] = useState(user?.profile?.grade ?? 'Grade 8');
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    user?.profile?.preferredLanguage ?? 'ENGLISH'
  );
  const [subjectPreferences, setSubjectPreferences] = useState<string[]>(
    user?.profile?.subjectPreferences ?? ['mathematics', 'physics']
  );
  const [learningGoals, setLearningGoals] = useState(
    user?.profile?.learningGoals ?? ''
  );
  const [dailyQuestionGoal, setDailyQuestionGoal] = useState(
    user?.profile?.dailyQuestionGoal ?? 10
  );

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPwd, setSavingPwd] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  const toggleSubject = (slug: string) => {
    setSubjectPreferences((prev) =>
      prev.includes(slug)
        ? prev.length > 1
          ? prev.filter((s) => s !== slug)
          : prev
        : [...prev, slug]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSavingProfile(true);

    try {
      await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName,
          grade,
          preferredLanguage,
          subjectPreferences,
          learningGoals,
          dailyQuestionGoal,
        }),
      });
      await refreshUser();
      setProfileMsg('Profile and learning preferences saved.');
      notify('Preferences Saved', 'Your AI Tutor and quiz defaults have been updated.', 'success');
    } catch (err) {
      setProfileErr(err instanceof ApiError ? err.message : 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');
    setSavingPwd(true);

    try {
      const data = await apiRequest<{ token: string; message: string }>(
        '/auth/change-password',
        {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        }
      );
      setStoredToken(data.token);
      setCurrentPassword('');
      setNewPassword('');
      setPwdMsg('Password updated successfully.');
      notify('Password Updated', 'Older sessions were securely revoked.', 'success');
    } catch (err) {
      setPwdErr(err instanceof ApiError ? err.message : 'Failed to update password');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
          Student Profile & Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Customize how your AI Personal Tutor adapts explanations, language, appearance, and daily targets.
        </p>
      </div>

      {/* Appearance Theme Selector */}
      <Card>
        <CardHeader
          title="Appearance & Workspace Theme"
          subtitle="Switch between crisp Light Mode and low-glare Dark Mode"
          action={
            theme === 'dark' ? (
              <Moon className="h-4 w-4 text-violet-400" />
            ) : (
              <Sun className="h-4 w-4 text-amber-500" />
            )
          }
        />
        <div className="grid gap-3 p-6 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`flex items-center justify-between rounded-2xl border p-4 text-left transition cursor-pointer ${
              theme === 'light'
                ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20'
                : 'border-slate-200 hover:border-blue-300 dark:border-slate-800 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                <Sun className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">Light Theme</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  High-clarity white canvas with dark navy sidebar
                </div>
              </div>
            </div>
            {theme === 'light' && <CheckCircle2 className="h-5 w-5 text-blue-600" />}
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`flex items-center justify-between rounded-2xl border p-4 text-left transition cursor-pointer ${
              theme === 'dark'
                ? 'border-violet-500 bg-violet-950/30 ring-2 ring-violet-500/25'
                : 'border-slate-200 hover:border-blue-300 dark:border-slate-800 dark:hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-violet-300">
                <Moon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 dark:text-white">Dark Theme</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Deep slate studio palette for focused evening study
                </div>
              </div>
            </div>
            {theme === 'dark' && <CheckCircle2 className="h-5 w-5 text-violet-400" />}
          </button>
        </div>
      </Card>

      {/* Learning Preferences */}
      <Card>
        <CardHeader
          title="Learning Preferences"
          subtitle="Used by the AI Tutor and Adaptive Quiz Engine"
          action={<UserCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" />}
        />
        <form onSubmit={handleSaveProfile} className="space-y-5 p-6">
          {profileMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" /> {profileMsg}
            </div>
          )}
          {profileErr && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
              {profileErr}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Email (Read-Only)
              </label>
              <input
                type="email"
                disabled
                value={user?.email ?? ''}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Grade / Level
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Preferred Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as Language)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                <option value="ENGLISH">English</option>
                <option value="HINDI">Hindi (हिंदी)</option>
                <option value="GUJARATI">Gujarati (ગુજરાતી)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Daily Question Goal
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={dailyQuestionGoal}
                onChange={(e) => setDailyQuestionGoal(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              Subject Preferences
            </label>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUBJECT_OPTIONS.map((sub) => {
                const selected = subjectPreferences.includes(sub.slug);
                return (
                  <button
                    key={sub.slug}
                    type="button"
                    onClick={() => toggleSubject(sub.slug)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
              Personal Learning Goals
            </label>
            <textarea
              rows={3}
              value={learningGoals}
              onChange={(e) => setLearningGoals(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={savingProfile}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      {/* Account Security */}
      <Card>
        <CardHeader
          title="Account Security"
          subtitle="Update your password (invalidates older sessions)"
          action={<KeyRound className="h-4 w-4 text-purple-600 dark:text-purple-400" />}
        />
        <form onSubmit={handleChangePassword} className="space-y-4 p-6">
          {pwdMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
              {pwdMsg}
            </div>
          )}
          {pwdErr && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
              {pwdErr}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" variant="secondary" loading={savingPwd}>
              Update Password
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
