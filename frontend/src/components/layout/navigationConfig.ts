import {
  AlertCircle,
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Bot,
  BrainCircuit,
  CalendarCheck,
  Compass,
  FileText,
  Flame,
  GraduationCap,
  Home,
  Layers,
  Library,
  LucideIcon,
  Network,
  Plug,
  Route,
  Settings,
  ShieldCheck,
  Sparkles,
  Timer,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { UserRole } from '../../types';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
  roles?: UserRole[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'OVERVIEW',
    items: [
      { to: '/app/home', label: 'Home', icon: Home },
      { to: '/app/my-learning', label: 'My Learning', icon: GraduationCap },
      { to: '/app/tutor', label: 'AI Tutor', icon: Bot, badge: 'AI' },
      { to: '/app/discover', label: 'Discover', icon: Compass },
    ],
  },
  {
    title: 'LEARN',
    items: [
      { to: '/app/learning-paths', label: 'Learning Paths', icon: Route },
      { to: '/app/courses', label: 'My Courses', icon: BookOpen },
      { to: '/app/subjects', label: 'Subject Library', icon: Library },
      { to: '/app/lessons', label: 'Interactive Lessons', icon: Layers },
      { to: '/app/flashcards', label: 'Flashcards', icon: BookMarked },
      { to: '/app/notes', label: 'Notes', icon: FileText },
    ],
  },
  {
    title: 'PRACTICE',
    items: [
      { to: '/app/quizzes', label: 'Quiz Arena', icon: Sparkles },
      { to: '/app/mock-exams', label: 'Mock Exams', icon: Timer },
      { to: '/app/challenges', label: 'Daily Challenges', icon: Flame },
      { to: '/app/mistakes', label: 'Mistake Notebook', icon: AlertCircle },
    ],
  },
  {
    title: 'INTELLIGENCE',
    items: [
      { to: '/app/analytics', label: 'Learning Analytics', icon: BarChart3 },
      { to: '/app/knowledge-map', label: 'Knowledge Map', icon: Network },
      { to: '/app/gaps', label: 'Learning Gaps', icon: BrainCircuit },
      { to: '/app/study-plan', label: 'AI Study Planner', icon: CalendarCheck },
    ],
  },
  {
    title: 'COMMUNITY',
    items: [
      { to: '/app/leaderboard', label: 'Leaderboard', icon: Trophy },
      { to: '/app/achievements', label: 'Achievements', icon: Award },
      { to: '/app/study-groups', label: 'Study Groups', icon: Users },
    ],
  },
  {
    title: 'PERSONAL',
    items: [
      { to: '/app/profile', label: 'My Profile', icon: User },
      { to: '/app/integrations', label: 'Integrations', icon: Plug },
      { to: '/app/settings', label: 'Settings', icon: Settings },
    ],
  },
  {
    title: 'ADMIN',
    items: [
      {
        to: '/admin',
        label: 'Admin Command Center',
        icon: ShieldCheck,
        roles: ['ADMIN'],
      },
    ],
  },
];
