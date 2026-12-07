import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  Bot,
  Flame,
  Globe,
  LogOut,
  Menu,
  Moon,
  Plug,
  Search,
  Settings,
  Sun,
  User,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { useLearningOS } from '../../context/LearningOSContext';
import { apiRequest } from '../../lib/api';
import { Language } from '../../types';

export function TopBar({
  onOpenMobileMenu,
  onOpenCommandPalette,
}: {
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
}) {
  const { user, refreshUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { notifications, unreadCount, markAllRead, notify } = useToast();
  const { xp } = useLearningOS();
  const navigate = useNavigate();

  const [showNotifs, setShowNotifs] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [updatingLang, setUpdatingLang] = useState(false);

  const handleLanguageSwitch = async (lang: Language) => {
    setUpdatingLang(true);
    try {
      await apiRequest('/profile', {
        method: 'PUT',
        body: JSON.stringify({ preferredLanguage: lang }),
      });
      await refreshUser();
      notify('Language Updated', `Tutor & quizzes switched to ${lang}.`, 'success');
    } catch {
      notify('Could not update language', 'Please retry in Settings.', 'error');
    } finally {
      setUpdatingLang(false);
    }
  };

  const handleLogout = async () => {
    setShowProfileMenu(false);
    await logout();
    navigate('/login');
  };

  const initials = (user?.fullName || 'OT')
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 py-2.5 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/85 sm:px-6">
      {/* Left: Mobile Trigger & Global Search */}
      <div className="flex flex-1 items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          onClick={onOpenCommandPalette}
          className="flex w-full max-w-md items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2 text-left text-xs text-slate-500 transition hover:border-blue-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-700 cursor-pointer"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className="truncate">Search courses, lessons, AI Tutor, or pages...</span>
          </span>
          <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 sm:inline">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right: Metrics, Language, Theme, Notifications, Profile */}
      <div className="flex items-center gap-2">
        <div className="hidden items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300 xl:flex">
          <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
          <span>{user?.profile?.currentStreak ?? 0}d</span>
        </div>

        <div className="hidden items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/40 dark:text-blue-300 xl:flex">
          <Zap className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          <span>{xp} XP</span>
        </div>

        {/* Language Selector */}
        <div className="hidden items-center gap-1 rounded-xl border border-slate-200 bg-white px-2 py-1 dark:border-slate-800 dark:bg-slate-900 md:flex">
          <Globe className="h-3.5 w-3.5 text-slate-400" />
          <select
            aria-label="Global Language"
            disabled={updatingLang}
            value={user?.profile?.preferredLanguage ?? 'ENGLISH'}
            onChange={(e) => handleLanguageSwitch(e.target.value as Language)}
            className="bg-transparent text-xs font-semibold text-slate-700 outline-none dark:text-slate-200 cursor-pointer"
          >
            <option value="ENGLISH">EN</option>
            <option value="HINDI">HI</option>
            <option value="GUJARATI">GU</option>
          </select>
        </div>

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          aria-label="Toggle Light/Dark Theme"
          className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-blue-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-white cursor-pointer"
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifs((v) => !v);
              setShowProfileMenu(false);
            }}
            aria-label="Notifications"
            className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-blue-300 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div className="animate-fade-slide absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  Notification Center
                </span>
                <button
                  onClick={markAllRead}
                  className="text-[11px] font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                {notifications.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">All caught up!</div>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <div
                      key={n.id}
                      className={`px-4 py-3 text-xs ${
                        n.read ? 'opacity-65' : 'bg-blue-50/40 dark:bg-blue-950/20'
                      }`}
                    >
                      <div className="font-semibold text-slate-900 dark:text-white">{n.title}</div>
                      {n.message && (
                        <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                          {n.message}
                        </p>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* AI Tutor Quick CTA */}
        <Link
          to="/app/tutor"
          className="hidden items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:from-blue-700 hover:to-violet-700 sm:inline-flex"
        >
          <Bot className="h-3.5 w-3.5" /> Ask Tutor
        </Link>

        {/* Profile Menu */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfileMenu((v) => !v);
              setShowNotifs(false);
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1 pr-2.5 transition hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-violet-600 text-xs font-bold text-white">
              {initials}
            </div>
            <span className="hidden max-w-[100px] truncate text-xs font-semibold text-slate-800 dark:text-slate-200 sm:inline">
              {user?.fullName.split(' ')[0]}
            </span>
          </button>

          {showProfileMenu && (
            <div className="animate-fade-slide absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="border-b border-slate-100 px-4 py-2.5 dark:border-slate-800">
                <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {user?.fullName}
                </div>
                <div className="truncate text-[11px] text-slate-500">{user?.email}</div>
              </div>
              <Link
                to="/app/profile"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <User className="h-3.5 w-3.5" /> My Profile
              </Link>
              <Link
                to="/app/integrations"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Plug className="h-3.5 w-3.5" /> Sponsor Integrations
              </Link>
              <Link
                to="/app/settings"
                onClick={() => setShowProfileMenu(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Settings className="h-3.5 w-3.5" /> Settings
              </Link>
              <button
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 border-t border-slate-100 px-4 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:border-slate-800 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
