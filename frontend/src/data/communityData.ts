import {
  AchievementBadge,
  ChallengeItem,
  ExamCountdown,
  FlashcardItem,
  LeaderboardEntry,
  StudentNote,
  StudyGroupItem,
} from '../types/learningOS';
import { SAMPLE_QUESTION_BANK } from './quizBankData';

export const DEMO_30_DAY_ACTIVITY: Array<{
  day: string;
  questions: number;
  minutes: number;
  xp: number;
}> = Array.from({ length: 30 }, (_, idx) => {
  const d = new Date(Date.now() - (29 - idx) * 86400000);
  const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const baseQ = 6 + ((idx * 5) % 14);
  return {
    day: label,
    questions: idx === 29 ? 12 : baseQ,
    minutes: 18 + ((idx * 7) % 35),
    xp: (idx === 29 ? 12 : baseQ) * 15,
  };
});

export const INITIAL_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-1',
    subjectName: 'Physics',
    deckName: "Newton's Laws & Dynamics",
    front: "What does Newton's Second Law state when multiple forces act on an object?",
    back: 'Acceleration equals the vector NET force divided by mass: a = F_net / m. Always combine opposing forces before dividing.',
    hint: 'Think tug-of-war before dividing by kg.',
    confidence: 'HARD',
    nextReviewLabel: 'Due in 12 hours',
    reviewCount: 2,
  },
  {
    id: 'fc-2',
    subjectName: 'Mathematics',
    deckName: 'Algebra & Quadratics',
    front: 'What does the discriminant (b^2 - 4ac) tell us about a quadratic equation?',
    back: '> 0: two distinct real roots; = 0: one repeated real root (vertex touches x-axis); < 0: two complex conjugate roots.',
    hint: 'It sits inside the square root of the quadratic formula.',
    confidence: 'GOOD',
    nextReviewLabel: 'Due in 2 days',
    reviewCount: 4,
  },
  {
    id: 'fc-3',
    subjectName: 'Chemistry',
    deckName: 'Acids, Bases & Reactions',
    front: 'How much does [H+] ion concentration change when pH drops by 2 units?',
    back: 'It increases by 10^2 = 100 times because the pH scale is base-10 logarithmic.',
    hint: 'pH = -log10[H+]',
    confidence: 'NEW',
    nextReviewLabel: 'Due now',
    reviewCount: 0,
  },
  {
    id: 'fc-4',
    subjectName: 'Computer Science',
    deckName: 'Recursion & Big-O',
    front: 'What are the two mandatory components of every terminating recursive function?',
    back: '1) At least one Base Case that returns without recursing; 2) A Recursive Step that strictly shrinks input toward the base case.',
    hint: 'Without step 1, stack overflow occurs.',
    confidence: 'EASY',
    nextReviewLabel: 'Due in 5 days',
    reviewCount: 5,
  },
  {
    id: 'fc-5',
    subjectName: 'Biology',
    deckName: 'Cell Bioenergetics',
    front: 'Compare the inputs and outputs of Photosynthesis vs Cellular Respiration.',
    back: 'Photosynthesis uses CO2 + H2O + Light -> Glucose + O2. Respiration uses Glucose + O2 -> CO2 + H2O + ATP.',
    hint: 'They are complementary metabolic cycles.',
    confidence: 'GOOD',
    nextReviewLabel: 'Due tomorrow',
    reviewCount: 3,
  },
];

export const INITIAL_NOTES: StudentNote[] = [
  {
    id: 'note-1',
    title: "Net Force Mental Check — Newton's 2nd Law",
    subjectName: 'Physics',
    tags: ['Newton', 'Free-Body Diagram', 'Gap Fixed'],
    content:
      '## Key Rule\nNever divide a single force by mass when multiple forces act.\n\n1. Choose a positive axis.\n2. Sum forces with signs: `F_net = F_right - F_left`.\n3. Compute `a = F_net / m`.',
    source: 'AI_TUTOR',
    updatedAt: new Date(Date.now() - 3600000 * 6).toISOString(),
  },
  {
    id: 'note-2',
    title: 'Balancing Equations — Never Touch Subscripts',
    subjectName: 'Chemistry',
    tags: ['Stoichiometry', 'Exam Trap'],
    content:
      'Changing a subscript changes the actual molecule (H2O vs H2O2). Always place stoichiometric coefficients **in front** of formulas.',
    source: 'LESSON',
    updatedAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
];

export const INITIAL_CHALLENGES: ChallengeItem[] = [
  {
    id: 'chal-daily-1',
    title: 'Daily Net-Force Precision Sprint',
    description: 'Solve today’s physics diagnostic problem without falling for the opposite-force trap.',
    cadence: 'DAILY',
    xpReward: 75,
    subjectName: 'Physics',
    question: SAMPLE_QUESTION_BANK[4],
    completed: false,
  },
  {
    id: 'chal-daily-2',
    title: 'Daily Algebra Balancing Check',
    description: 'Verify inverse operations in under 60 seconds.',
    cadence: 'DAILY',
    xpReward: 60,
    subjectName: 'Mathematics',
    question: SAMPLE_QUESTION_BANK[0],
    completed: false,
  },
  {
    id: 'chal-weekly-1',
    title: 'Weekly Logarithmic pH Mastery',
    description: 'Prove you understand 10x logarithmic acidity jumps.',
    cadence: 'WEEKLY',
    xpReward: 200,
    subjectName: 'Chemistry',
    question: SAMPLE_QUESTION_BANK[10],
    completed: false,
  },
];

export const DEMO_ACHIEVEMENTS: AchievementBadge[] = [
  {
    id: 'ach-1',
    title: 'First Concept Mastered',
    description: 'Achieve >= 80% verified mastery in any curriculum topic.',
    category: 'MASTERY',
    xpBonus: 150,
    unlocked: true,
    progressLabel: 'Completed',
    tier: 'GOLD',
  },
  {
    id: 'ach-2',
    title: '4-Day Focus Streak',
    description: 'Complete genuine quiz or tutor sessions 4 days in a row.',
    category: 'CONSISTENCY',
    xpBonus: 100,
    unlocked: true,
    progressLabel: '4 / 4 days',
    tier: 'SILVER',
  },
  {
    id: 'ach-3',
    title: 'Polyglot Learner',
    description: 'Practice tutoring or quizzes across English, Hindi, or Gujarati.',
    category: 'EXPLORER',
    xpBonus: 120,
    unlocked: false,
    progressLabel: '1 / 2 languages',
    tier: 'SILVER',
  },
  {
    id: 'ach-4',
    title: 'Mistake Transformer',
    description: 'Resolve 3 mistakes inside your Mistake Notebook by re-answering correctly.',
    category: 'MASTERY',
    xpBonus: 200,
    unlocked: false,
    progressLabel: '1 / 3 resolved',
    tier: 'PLATINUM',
  },
  {
    id: 'ach-5',
    title: 'Research-Grounded Scholar',
    description: 'Attach an Olostep public educational reference inside an AI Tutor session.',
    category: 'EXPLORER',
    xpBonus: 100,
    unlocked: false,
    progressLabel: '0 / 1 attached',
    tier: 'BRONZE',
  },
  {
    id: 'ach-6',
    title: 'Study Circle Contributor',
    description: 'Join a peer study group and tackle a shared weekly challenge.',
    category: 'COMMUNITY',
    xpBonus: 80,
    unlocked: false,
    progressLabel: '0 / 1 group joined',
    tier: 'BRONZE',
  },
];

export const DEMO_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, name: 'Diya Sharma (Demo)', grade: 'Grade 10', xp: 3420, streak: 14, masteryAvg: 91, isDemo: true },
  { rank: 2, name: 'Rohan Mehta (Demo)', grade: 'Grade 9', xp: 2980, streak: 11, masteryAvg: 87, isDemo: true },
  { rank: 3, name: 'Ananya Verma (Demo)', grade: 'Grade 10', xp: 2740, streak: 9, masteryAvg: 84, isDemo: true },
  { rank: 4, name: 'Kabir Shah (Demo)', grade: 'Grade 9', xp: 2310, streak: 6, masteryAvg: 79, isDemo: true },
  { rank: 5, name: 'Meera Joshi (Demo)', grade: 'Grade 8', xp: 1890, streak: 5, masteryAvg: 74, isDemo: true },
];

export const DEMO_STUDY_GROUPS: StudyGroupItem[] = [
  {
    id: 'sg-1',
    name: 'Newton & Kinematics Problem Solvers',
    subjectName: 'Physics',
    gradeLevel: 'Grades 9–10',
    membersCount: 18,
    weeklyGoal: 'Complete 3 free-body diagram drills with >= 80% accuracy',
    activePrompt: 'How do you separate normal force from gravitational force on an inclined plane?',
    joined: true,
    isDemo: true,
  },
  {
    id: 'sg-2',
    name: 'Algebra & Quadratic Foundations Circle',
    subjectName: 'Mathematics',
    gradeLevel: 'Grades 8–10',
    membersCount: 24,
    weeklyGoal: 'Master factoring & discriminant predictions',
    activePrompt: 'Share a quadratic equation where completing the square is faster than factoring.',
    joined: false,
    isDemo: true,
  },
  {
    id: 'sg-3',
    name: 'Bilingual STEM Learners (EN / HI / GU)',
    subjectName: 'Multi-Subject',
    gradeLevel: 'All Grades',
    membersCount: 31,
    weeklyGoal: 'Explain 2 core science principles in your native language',
    activePrompt: 'Translate the intuition behind Osmosis into everyday Hindi or Gujarati examples!',
    joined: false,
    isDemo: true,
  },
  {
    id: 'sg-4',
    name: 'CS Recursion & Big-O Guild',
    subjectName: 'Computer Science',
    gradeLevel: 'Grades 10–12',
    membersCount: 15,
    weeklyGoal: 'Trace 5 recursive algorithms without stack overflow bugs',
    activePrompt: 'When should you convert a recursive solution into iterative dynamic programming?',
    joined: false,
    isDemo: true,
  },
];

export const DEMO_EXAM_COUNTDOWNS: ExamCountdown[] = [
  {
    id: 'ex-1',
    title: 'Midterm Physics Mechanics Unit',
    subjectName: 'Physics',
    targetDate: new Date(Date.now() + 86400000 * 6).toISOString(),
    readinessPct: 62,
  },
  {
    id: 'ex-2',
    title: 'Algebra & Linear Systems Test',
    subjectName: 'Mathematics',
    targetDate: new Date(Date.now() + 86400000 * 11).toISOString(),
    readinessPct: 86,
  },
  {
    id: 'ex-3',
    title: 'Chemical Reactions & pH Lab Quiz',
    subjectName: 'Chemistry',
    targetDate: new Date(Date.now() + 86400000 * 16).toISOString(),
    readinessPct: 68,
  },
];
