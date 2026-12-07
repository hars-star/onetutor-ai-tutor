import { Link, NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, GraduationCap, LogOut, X } from 'lucide-react';
import { NAV_SECTIONS } from './navigationConfig';
import { useAuth } from '../../context/AuthContext';
import { useLearningOS } from '../../context/LearningOSContext';

export function Sidebar({
  collapsed,
  onToggleCollapse,
  onCloseMobile,
  onLogout,
}: {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onCloseMobile?: () => void;
  onLogout: () => void;
}) {
  const { user } = useAuth();
  const { xp } = useLearningOS();
  const level = Math.floor(xp / 500) + 1;
  const levelProgress = Math.round(((xp % 500) / 500) * 100);

  return (
    <div
      className={`flex h-full flex-col border-r border-slate-800/80 bg-[#090F22] text-slate-200 transition-all duration-200 ${
        collapsed ? 'w-20' : 'w-68'
      }`}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-4">
        <Link to="/app/home" onClick={onCloseMobile} className="flex items-center gap-3 overflow-hidden">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-violet-600 shadow-lg shadow-blue-600/25">
            <GraduationCap className="h-5.5 w-5.5 text-white" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-display text-base font-extrabold tracking-tight text-white">
                OneTutor
              </div>
              <div className="truncate text-[10px] font-medium text-blue-300/90">
                Learning Operating System
              </div>
            </div>
          )}
        </Link>

        {onCloseMobile ? (
          <button
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            onClick={onToggleCollapse}
            className="hidden rounded-lg border border-slate-800 bg-slate-900/70 p-1.5 text-slate-400 hover:text-white lg:inline-flex cursor-pointer"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_SECTIONS.map((section) => {
          const visibleItems = section.items.filter(
            (item) => !item.roles || (user && item.roles.includes(user.role))
          );
          if (visibleItems.length === 0) return null;

          return (
            <div key={section.title}>
              {!collapsed && (
                <div className="mb-1.5 px-3 text-[10px] font-bold tracking-widest text-slate-500">
                  {section.title}
                </div>
              )}
              <div className="space-y-1">
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={onCloseMobile}
                      title={collapsed ? item.label : undefined}
                      className={({ isActive }) =>
                        `group flex items-center justify-between rounded-xl px-3 py-2 text-[13px] font-medium transition-all ${
                          isActive
                            ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-blue-600/20'
                            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`
                      }
                    >
                      <div className="flex items-center gap-3 overflow-hidden">
                        <Icon className="h-4 w-4 shrink-0" />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </div>
                      {!collapsed && item.badge && (
                        <span className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-200">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* XP Level Card & Sign Out */}
      <div className="border-t border-slate-800/80 p-3">
        {!collapsed && (
          <div className="mb-3 rounded-xl border border-slate-800 bg-slate-900/90 p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-white">Level {level} Scholar</span>
              <span className="font-semibold text-blue-300">{xp} XP</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-400 to-violet-400"
                style={{ width: `${levelProgress}%` }}
              />
            </div>
          </div>
        )}
        <button
          onClick={onLogout}
          title="Sign Out"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );
}
