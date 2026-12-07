import React, { useState } from 'react';
import { CheckCircle2, KeyRound, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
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

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [grade, setGrade] = useState(user?.profile?.grade ?? 'Grade 8');
  const [preferredLanguage, setPreferredLanguage] = useState<Language>(
    user?.profile?.preferredLanguage ?? 'ENGLISH'
  );
  const [subjectPreferences, setSubjectPreferences] = useState<string[]>(
    user?.profile?.subjectPreferences ?? ['mathematics', 'science']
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
    } catch (err) {
      setPwdErr(err instanceof ApiError ? err.message : 'Failed to update password');
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-950">
          Student Profile & Account Settings
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Customize how your AI Personal Tutor adapts explanations, language, and daily targets.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Learning Preferences"
          subtitle="Used by the AI Tutor and Adaptive Quiz Engine"
          action={<UserCheck className="h-4 w-4 text-blue-600" />}
        />
        <form onSubmit={handleSaveProfile} className="space-y-5 p-6">
          {profileMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" /> {profileMsg}
            </div>
          )}
          {profileErr && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {profileErr}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Email (Read-Only)
              </label>
              <input
                type="email"
                disabled
                value={user?.email ?? ''}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Grade / Level
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
              >
                {GRADES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Preferred Language
              </label>
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as Language)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm"
              >
                <option value="ENGLISH">English</option>
                <option value="HINDI">Hindi (हिंदी)</option>
                <option value="GUJARATI">Gujarati (ગુજરાતી)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Daily Question Goal
              </label>
              <input
                type="number"
                min={1}
                max={100}
                value={dailyQuestionGoal}
                onChange={(e) => setDailyQuestionGoal(Number(e.target.value))}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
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
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase text-slate-500">
              Personal Learning Goals
            </label>
            <textarea
              rows={3}
              value={learningGoals}
              onChange={(e) => setLearningGoals(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={savingProfile}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>

      <Card>
        <CardHeader
          title="Account Security"
          subtitle="Update your password (invalidates older sessions)"
          action={<KeyRound className="h-4 w-4 text-purple-600" />}
        />
        <form onSubmit={handleChangePassword} className="space-y-4 p-6">
          {pwdMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              {pwdMsg}
            </div>
          )}
          {pwdErr && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {pwdErr}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                Current Password
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-slate-500">
                New Password (min 8 chars)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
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
