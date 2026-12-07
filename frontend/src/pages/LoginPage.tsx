import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, Lock, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { ApiError } from '../lib/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedIn = await login(email, password);
      navigate(loggedIn.role === 'ADMIN' ? '/admin' : '/app/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (role: 'STUDENT' | 'ADMIN') => {
    if (role === 'ADMIN') {
      setEmail('admin@onetutor.edu');
      setPassword('Admin@123');
    } else {
      setEmail('student@onetutor.edu');
      setPassword('Student@123');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-white p-8 shadow-2xl">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600">
            <GraduationCap className="h-6 w-6 text-white" />
          </div>
          <div>
            <div className="font-display text-lg font-bold text-slate-950">OneTutor</div>
            <div className="text-xs text-slate-500">A Tutor For Every Learner</div>
          </div>
        </Link>

        <h1 className="mt-6 font-display text-2xl font-extrabold text-slate-950">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Sign in to continue your personalized learning path.
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Email Address
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
          </div>

          <Button type="submit" loading={loading} className="w-full">
            Sign In to Workspace
          </Button>
        </form>

        <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-800">
            <Sparkles className="h-3.5 w-3.5" /> Quick Demo Access
          </div>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('STUDENT')}
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
            >
              Fill Student Demo
            </button>
            <button
              type="button"
              onClick={() => fillDemo('ADMIN')}
              className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-purple-700 hover:bg-purple-50 cursor-pointer"
            >
              Fill Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to OneTutor?{' '}
          <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-700">
            Create a student account
          </Link>
        </p>
      </div>
    </div>
  );
}
