import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, Moon, Search, Sparkles, Sun, X } from 'lucide-react';
import { NAV_SECTIONS } from './navigationConfig';
import { DEMO_COURSES } from '../../data/coursesData';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) onClose();
      } else if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const entries = useMemo(() => {
    const navItems = NAV_SECTIONS.flatMap((sec) =>
      sec.items
        .filter((item) => !item.roles || (user && item.roles.includes(user.role)))
        .map((item) => ({
          id: `nav-${item.to}`,
          title: item.label,
          subtitle: `Navigate to ${sec.title}`,
          kind: 'Page',
          action: () => navigate(item.to),
        }))
    );

    const courseItems = DEMO_COURSES.map((c) => ({
      id: c.id,
      title: c.title,
      subtitle: `${c.subjectName} · ${c.lessons.length} lessons (${c.level})`,
      kind: 'Course',
      action: () => navigate(`/app/courses/${c.id}`),
    }));

    const quickActions = [
      {
        id: 'act-theme',
        title: `Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Theme`,
        subtitle: 'Appearance preference',
        kind: 'Action',
        action: () => toggleTheme(),
      },
      {
        id: 'act-tutor',
        title: 'Start New AI Tutor Conversation',
        subtitle: 'Ask any question with Gemini & Olostep',
        kind: 'Action',
        action: () => navigate('/app/tutor'),
      },
    ];

    const all = [...quickActions, ...navItems, ...courseItems];
    const q = query.trim().toLowerCase();
    if (!q) return all.slice(0, 14);
    return all
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.kind.toLowerCase().includes(q)
      )
      .slice(0, 14);
  }, [query, user, theme, navigate, toggleTheme]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="animate-fade-slide relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
          <Search className="h-4.5 w-4.5 text-slate-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search pages, courses, AI Tutor, or commands..."
            className="flex-1 bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800/80">
          {entries.length === 0 ? (
            <div className="px-6 py-8 text-center text-xs text-slate-500">
              No matching pages or courses found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            entries.map((entry) => (
              <button
                key={entry.id}
                onClick={() => {
                  entry.action();
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-blue-50/60 dark:hover:bg-slate-800/70 cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-blue-600 dark:bg-slate-800 dark:text-blue-400">
                    {entry.kind === 'Course' ? (
                      <BookOpen className="h-4 w-4" />
                    ) : entry.id === 'act-theme' ? (
                      theme === 'dark' ? (
                        <Sun className="h-4 w-4" />
                      ) : (
                        <Moon className="h-4 w-4" />
                      )
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900 dark:text-white">
                      {entry.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {entry.subtitle}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {entry.kind}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
