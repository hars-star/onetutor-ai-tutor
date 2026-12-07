export type UserRole = 'STUDENT' | 'ADMIN';
export type Language = 'ENGLISH' | 'HINDI' | 'GUJARATI';
export type Difficulty = 'FOUNDATIONAL' | 'INTERMEDIATE' | 'ADVANCED';
export type TutorActionType = 'ASK' | 'EXAMPLE' | 'SIMPLER' | 'STEP_BY_STEP' | 'PRACTICE' | 'FOLLOW_UP';
export type QuestionType = 'MCQ' | 'SHORT_ANSWER';
export type MasteryStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'NEEDS_REVISION' | 'MASTERED';

export interface StudentProfile {
  id: string;
  userId: string;
  grade: string;
  preferredLanguage: Language;
  subjectPreferences: string[];
  learningGoals: string;
  dailyQuestionGoal: number;
  currentStreak: number;
  longestStreak: number;
  lastStudyDate?: string | null;
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  isActive?: boolean;
  lastActiveAt?: string;
  createdAt?: string;
  profile: StudentProfile | null;
}

export interface Topic {
  id: string;
  subjectId: string;
  slug: string;
  title: string;
  description: string;
  gradeLevel: string;
  difficulty: Difficulty;
  orderIndex: number;
  keyConcepts: string[];
}

export interface Subject {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  orderIndex: number;
  topics: Topic[];
}

export interface LearningResource {
  id: string;
  query: string;
  title: string;
  url: string;
  snippet: string;
  markdownContent: string;
  keyTakeaways?: string[];
  provider: string;
  createdAt: string;
}

export interface TutorMessage {
  id: string;
  conversationId: string;
  sender: 'USER' | 'ASSISTANT' | 'SYSTEM';
  actionType: TutorActionType;
  content: string;
  metadata?: {
    detectedGaps?: string[];
    suggestedNextStep?: string;
    followUpPrompts?: string[];
    references?: Array<{ id: string; title: string; url: string }>;
    aiProvider?: string;
  } | null;
  createdAt: string;
}

export interface Conversation {
  id: string;
  userId: string;
  subjectId: string | null;
  topicId: string | null;
  title: string;
  language: Language;
  grade: string;
  difficulty: Difficulty;
  detectedGaps: string[];
  createdAt: string;
  updatedAt: string;
  subject?: { id: string; name: string; slug: string; color: string } | null;
  topic?: { id: string; title: string; slug: string } | null;
  messages?: TutorMessage[];
  _count?: { messages: number };
}

export interface QuizQuestion {
  id: string;
  questionType: QuestionType;
  prompt: string;
  options: string[] | null;
  conceptTag: string;
  difficulty: Difficulty;
  orderIndex: number;
  correctAnswer?: string;
  explanation?: string;
}

export interface Quiz {
  id: string;
  subjectId: string;
  topicId: string;
  title: string;
  difficulty: Difficulty;
  language: Language;
  grade: string;
  isAdaptive: boolean;
  subject: { id: string; name: string; slug: string; color: string };
  topic: { id: string; title: string; slug: string };
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  score: number;
  maxScore: number;
  percentage: number;
  correctCount: number;
  totalQuestions: number;
  difficultyAtStart: Difficulty;
  recommendedNextDifficulty: Difficulty;
  aiSummary: string | null;
  weakConcepts: string[];
  completedAt: string;
  quiz: {
    id: string;
    title: string;
    subject: { id: string; name: string; color?: string };
    topic: { id: string; title: string };
  };
  answers?: Array<{
    id: string;
    userAnswer: string;
    isCorrect: boolean;
    scoreAwarded: number;
    aiFeedback: string;
    question: QuizQuestion;
  }>;
}

export interface StudyPlanItem {
  id: string;
  title: string;
  description: string;
  planType: 'WEAK_TOPIC_REMEDIATION' | 'NEXT_LESSON' | 'DAILY_GOAL' | 'REVISION';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  targetDate: string;
  isCompleted: boolean;
  completedAt: string | null;
  subject?: { id: string; name: string; slug: string; color: string } | null;
  topic?: { id: string; title: string; slug: string } | null;
}

export interface ProgressOverview {
  profile: StudentProfile | null;
  todayActivity: {
    activityDate: string;
    questionsAnswered: number;
    tutorMessages: number;
    quizzesCompleted: number;
  };
  summary: {
    overallMastery: number;
    overallAccuracy: number;
    totalQuestionsAnswered: number;
    totalCorrect: number;
    topicsMastered: number;
    topicsNeedingRevision: number;
    topicsInProgress: number;
    quizzesCompleted: number;
    currentStreak: number;
    longestStreak: number;
  };
  subjectAnalytics: Array<{
    subjectId: string;
    subjectName: string;
    slug: string;
    color: string;
    totalTopics: number;
    studiedTopics: number;
    masteredTopics: number;
    averageMastery: number;
    accuracy: number;
  }>;
  scoreHistory: Array<{
    attemptId: string;
    date: string;
    quizTitle: string;
    topicTitle: string;
    subjectName: string;
    percentage: number;
    difficulty: Difficulty;
  }>;
  dailyTrend: Array<{
    activityDate: string;
    questionsAnswered: number;
    tutorMessages: number;
    quizzesCompleted: number;
  }>;
  topicProgress: Array<{
    id: string;
    subjectId: string;
    topicId: string;
    masteryScore: number;
    status: MasteryStatus;
    questionsAnswered: number;
    correctAnswers: number;
    incorrectAnswers: number;
    repeatedMistakes: number;
    quizzesTaken: number;
    lastQuizScore: number | null;
    currentDifficulty: Difficulty;
    needsRevision: boolean;
    lastStudiedAt: string;
    subject: { id: string; name: string; slug: string; color: string };
    topic: { id: string; title: string; slug: string; difficulty: Difficulty };
  }>;
  recommendations: {
    weakTopics: Array<{
      topicId: string;
      topicTitle: string;
      subjectId: string;
      subjectName: string;
      masteryScore: number;
      repeatedMistakes: number;
      recommendedDifficulty: Difficulty;
    }>;
    nextLesson: {
      topicId: string;
      topicTitle: string;
      subjectId: string;
      subjectName: string;
      difficulty: Difficulty;
      reason: string;
    } | null;
    improvementDelta: number;
  };
}
