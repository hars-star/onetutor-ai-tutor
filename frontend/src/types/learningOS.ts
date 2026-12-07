import { Difficulty } from './index';

export type TutorPersonality =
  | 'PATIENT_TEACHER'
  | 'EXAM_COACH'
  | 'CONCEPT_EXPLORER'
  | 'SOCRATIC_MENTOR';

export interface CourseLesson {
  id: string;
  courseId: string;
  moduleTitle: string;
  title: string;
  durationMinutes: number;
  summary: string;
  videoTitle: string;
  videoChapters: Array<{ timestamp: string; label: string }>;
  contentBlocks: Array<{
    heading: string;
    body: string;
    formulaOrCode?: string;
    keyPoint?: string;
  }>;
  checkpointQuestion: {
    prompt: string;
    options: string[];
    correctAnswer: string;
    explanation: string;
  };
  notesMarkdown: string;
}

export interface CourseItem {
  id: string;
  slug: string;
  title: string;
  subjectSlug: string;
  subjectName: string;
  level: Difficulty;
  gradeRange: string;
  description: string;
  instructor: {
    name: string;
    credential: string;
    bio: string;
  };
  accentGradient: string;
  outcomes: string[];
  estimatedHours: number;
  isDemo: true;
  lessons: CourseLesson[];
}

export interface BankQuestion {
  id: string;
  subjectSlug: string;
  subjectName: string;
  topicTitle: string;
  difficulty: Difficulty;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  conceptTag: string;
}

export interface MockExamSpec {
  id: string;
  title: string;
  subjectName: string;
  durationMinutes: number;
  difficulty: Difficulty;
  description: string;
  questionIds: string[];
}

export interface FlashcardItem {
  id: string;
  subjectName: string;
  deckName: string;
  front: string;
  back: string;
  hint?: string;
  confidence: 'NEW' | 'AGAIN' | 'HARD' | 'GOOD' | 'EASY';
  nextReviewLabel: string;
  reviewCount: number;
}

export interface StudentNote {
  id: string;
  title: string;
  subjectName: string;
  tags: string[];
  content: string;
  source: 'AI_TUTOR' | 'LESSON' | 'MANUAL';
  updatedAt: string;
}

export interface MistakeItem {
  id: string;
  subjectName: string;
  topicTitle: string;
  conceptTag: string;
  questionPrompt: string;
  wrongAnswer: string;
  correctAnswer: string;
  options: string[];
  explanation: string;
  occurrences: number;
  resolved: boolean;
  recordedAt: string;
}

export interface ChallengeItem {
  id: string;
  title: string;
  description: string;
  cadence: 'DAILY' | 'WEEKLY';
  xpReward: number;
  subjectName: string;
  question: BankQuestion;
  completed: boolean;
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  category: 'MASTERY' | 'CONSISTENCY' | 'EXPLORER' | 'COMMUNITY';
  xpBonus: number;
  unlocked: boolean;
  progressLabel: string;
  tier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM';
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  grade: string;
  xp: number;
  streak: number;
  masteryAvg: number;
  isDemo: boolean;
  isCurrentUser?: boolean;
}

export interface StudyGroupItem {
  id: string;
  name: string;
  subjectName: string;
  gradeLevel: string;
  membersCount: number;
  weeklyGoal: string;
  activePrompt: string;
  joined: boolean;
  isDemo: true;
}

export interface ExamCountdown {
  id: string;
  title: string;
  subjectName: string;
  targetDate: string;
  readinessPct: number;
}
