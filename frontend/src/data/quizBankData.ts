import { BankQuestion, MistakeItem, MockExamSpec } from '../types/learningOS';
import { Difficulty } from '../types';

const SEED_ITEMS: Array<{
  subjectSlug: string;
  subjectName: string;
  topicTitle: string;
  conceptTag: string;
  difficulty: Difficulty;
  prompt: string;
  correct: string;
  wrong: [string, string, string];
  explanation: string;
}> = [
  {
    subjectSlug: 'mathematics',
    subjectName: 'Mathematics',
    topicTitle: 'Linear Equations & Balancing',
    conceptTag: 'Inverse Operations',
    difficulty: 'FOUNDATIONAL',
    prompt: 'Solve for x: 3x + 7 = 22',
    correct: 'x = 5',
    wrong: ['x = 3', 'x = 15', 'x = 29/3'],
    explanation: 'Subtract 7 from both sides (3x = 15), then divide both sides by 3 to get x = 5.',
  },
  {
    subjectSlug: 'mathematics',
    subjectName: 'Mathematics',
    topicTitle: 'Linear Equations & Balancing',
    conceptTag: 'Distributive Property',
    difficulty: 'INTERMEDIATE',
    prompt: 'Solve for x: 2(x - 3) = 14',
    correct: 'x = 10',
    wrong: ['x = 4', 'x = 8.5', 'x = 7'],
    explanation: 'Divide both sides by 2 to get x - 3 = 7, then add 3 to obtain x = 10.',
  },
  {
    subjectSlug: 'mathematics',
    subjectName: 'Mathematics',
    topicTitle: 'Quadratic Functions & Roots',
    conceptTag: 'Discriminant',
    difficulty: 'INTERMEDIATE',
    prompt: 'For ax^2 + bx + c = 0, if b^2 - 4ac > 0, how many distinct real roots exist?',
    correct: '2 distinct real roots',
    wrong: ['0 real roots', '1 repeated real root', 'Infinitely many roots'],
    explanation: 'A strictly positive discriminant yields two distinct real solutions.',
  },
  {
    subjectSlug: 'mathematics',
    subjectName: 'Mathematics',
    topicTitle: 'Ratios & Proportions',
    conceptTag: 'Unit Rate',
    difficulty: 'FOUNDATIONAL',
    prompt: 'A train travels 240 km in 3 hours at constant speed. How far does it travel in 5 hours?',
    correct: '400 km',
    wrong: ['320 km', '360 km', '480 km'],
    explanation: 'The unit rate is 240 / 3 = 80 km/h. Over 5 hours: 80 * 5 = 400 km.',
  },
  {
    subjectSlug: 'physics',
    subjectName: 'Physics',
    topicTitle: "Newton's Laws of Motion",
    conceptTag: 'Net Force (F=ma)',
    difficulty: 'FOUNDATIONAL',
    prompt: 'A 4 kg box experiences 20 N right and 8 N left. What is its acceleration?',
    correct: '3 m/s^2 to the right',
    wrong: ['7 m/s^2 to the right', '5 m/s^2 to the left', '12 m/s^2 to the right'],
    explanation: 'First find net force: 20 N - 8 N = 12 N right. Then a = F_net / m = 12 / 4 = 3 m/s^2.',
  },
  {
    subjectSlug: 'physics',
    subjectName: 'Physics',
    topicTitle: "Newton's Laws of Motion",
    conceptTag: 'Inertia',
    difficulty: 'FOUNDATIONAL',
    prompt: 'An asteroid drifts in deep space with zero net external force. What happens to its velocity?',
    correct: 'It stays constant in magnitude and direction',
    wrong: ['It slows down until stopping', 'It accelerates continuously', 'Its mass drops to zero'],
    explanation: 'Newton’s First Law states zero net force produces zero acceleration.',
  },
  {
    subjectSlug: 'physics',
    subjectName: 'Physics',
    topicTitle: "Electric Circuits & Ohm's Law",
    conceptTag: "Ohm's Law",
    difficulty: 'INTERMEDIATE',
    prompt: 'Two 6-ohm resistors are connected in series across a 24 V battery. What is the circuit current?',
    correct: '2 A',
    wrong: ['4 A', '8 A', '0.5 A'],
    explanation: 'Series resistance R_eq = 6 + 6 = 12 ohms. Current I = V / R_eq = 24 / 12 = 2 A.',
  },
  {
    subjectSlug: 'physics',
    subjectName: 'Physics',
    topicTitle: 'Work, Energy & Conservation',
    conceptTag: 'Kinetic Energy',
    difficulty: 'INTERMEDIATE',
    prompt: 'If a car’s speed doubles while its mass stays constant, its kinetic energy:',
    correct: 'Increases by a factor of 4',
    wrong: ['Doubles', 'Halves', 'Stays the same'],
    explanation: 'Because KE = 0.5 * m * v^2, doubling v multiplies KE by 2^2 = 4.',
  },
  {
    subjectSlug: 'chemistry',
    subjectName: 'Chemistry',
    topicTitle: 'Balancing Chemical Equations',
    conceptTag: 'Conservation of Mass',
    difficulty: 'FOUNDATIONAL',
    prompt: 'Which balanced equation correctly represents water formation from hydrogen and oxygen?',
    correct: '2H2 + O2 -> 2H2O',
    wrong: ['H2 + O2 -> H2O', 'H2 + O -> H2O', '2H2 + 2O2 -> 2H2O'],
    explanation: 'Left side has 4 H and 2 O atoms; right side (2H2O) also has 4 H and 2 O atoms.',
  },
  {
    subjectSlug: 'chemistry',
    subjectName: 'Chemistry',
    topicTitle: 'Atomic Structure & Bonding',
    conceptTag: 'Covalent Bonding',
    difficulty: 'FOUNDATIONAL',
    prompt: 'Why do two non-metal atoms typically form a covalent bond instead of an ionic bond?',
    correct: 'Both have high electronegativity and share valence electron pairs',
    wrong: ['Non-metals have no electrons', 'They share protons in the nucleus', 'One always becomes a noble gas ion with zero charge'],
    explanation: 'Covalent bonding stabilizes both non-metals by sharing valence electron pairs.',
  },
  {
    subjectSlug: 'chemistry',
    subjectName: 'Chemistry',
    topicTitle: 'Acids, Bases & the pH Scale',
    conceptTag: 'pH Logarithmic Scale',
    difficulty: 'INTERMEDIATE',
    prompt: 'A solution changes from pH 7 to pH 4. How did its hydrogen ion [H+] concentration change?',
    correct: 'Increased 1,000-fold',
    wrong: ['Increased 3-fold', 'Decreased 1,000-fold', 'Increased 30-fold'],
    explanation: 'Each 1-unit drop in pH increases [H+] by 10x, so 3 units = 10^3 = 1,000x.',
  },
  {
    subjectSlug: 'biology',
    subjectName: 'Biology',
    topicTitle: 'Cell Structure & Organelles',
    conceptTag: 'Mitochondria & ATP',
    difficulty: 'FOUNDATIONAL',
    prompt: 'Which organelle performs aerobic cellular respiration to generate ATP?',
    correct: 'Mitochondrion',
    wrong: ['Ribosome', 'Golgi body', 'Vacuole'],
    explanation: 'Mitochondria convert pyruvate and oxygen into ATP energy for the cell.',
  },
  {
    subjectSlug: 'biology',
    subjectName: 'Biology',
    topicTitle: 'Photosynthesis & Cellular Respiration',
    conceptTag: 'Photosynthesis Products',
    difficulty: 'INTERMEDIATE',
    prompt: 'Which gas is released as a byproduct during the light-dependent reactions of photosynthesis?',
    correct: 'Oxygen (O2)',
    wrong: ['Carbon monoxide (CO)', 'Nitrogen (N2)', 'Methane (CH4)'],
    explanation: 'Splitting water molecules in photosystem II releases O2 gas.',
  },
  {
    subjectSlug: 'biology',
    subjectName: 'Biology',
    topicTitle: 'Genetics & Mendelian Inheritance',
    conceptTag: 'Punnett Squares',
    difficulty: 'INTERMEDIATE',
    prompt: 'Crossing Aa with aa yields what probability of an aa offspring?',
    correct: '50%',
    wrong: ['25%', '75%', '0%'],
    explanation: 'Possible genotypes are Aa, Aa, aa, aa — half (50%) are homozygous recessive aa.',
  },
  {
    subjectSlug: 'english',
    subjectName: 'English',
    topicTitle: 'Active & Passive Voice Precision',
    conceptTag: 'Active Clarity',
    difficulty: 'FOUNDATIONAL',
    prompt: 'Convert to active voice: "The experiment was designed by the eighth-grade team."',
    correct: 'The eighth-grade team designed the experiment.',
    wrong: ['Designing the experiment was done.', 'The experiment has been designed.', 'By the team, designing happened.'],
    explanation: 'Placing the actor ("The eighth-grade team") as the grammatical subject creates active voice.',
  },
  {
    subjectSlug: 'english',
    subjectName: 'English',
    topicTitle: 'Structured Persuasive Writing',
    conceptTag: 'Comma Splice Repair',
    difficulty: 'INTERMEDIATE',
    prompt: 'Which revision fixes the comma splice: "I studied the chapter, I aced the quiz."?',
    correct: 'I studied the chapter; I aced the quiz.',
    wrong: ['I studied, the chapter I aced the quiz.', 'I studied the chapter I aced the quiz.', 'I studied the chapter: aced quiz.'],
    explanation: 'Two independent clauses cannot be joined with just a comma; use a semicolon or coordinating conjunction.',
  },
  {
    subjectSlug: 'computer-science',
    subjectName: 'Computer Science',
    topicTitle: 'Recursion & Base Cases',
    conceptTag: 'Base Case Termination',
    difficulty: 'INTERMEDIATE',
    prompt: 'In recursive factorial(n), what should factorial(0) return so recursion terminates cleanly?',
    correct: '1',
    wrong: ['0', '-1', 'factorial(-1)'],
    explanation: 'By mathematical definition and base-case safety, 0! = 1 stops the recursion cleanly.',
  },
  {
    subjectSlug: 'computer-science',
    subjectName: 'Computer Science',
    topicTitle: 'Algorithmic Complexity (Big-O)',
    conceptTag: 'Binary Search Complexity',
    difficulty: 'ADVANCED',
    prompt: 'What is the worst-case time complexity of binary search on a sorted array of n items?',
    correct: 'O(log n)',
    wrong: ['O(1)', 'O(n)', 'O(n^2)'],
    explanation: 'Each comparison halves the remaining search space, taking at most log2(n) steps.',
  },
];

// Expand deterministically to 108 rich questions across variants & difficulties
export const SAMPLE_QUESTION_BANK: BankQuestion[] = (() => {
  const result: BankQuestion[] = [];
  const variants: Array<{ label: string; diffOverride?: Difficulty }> = [
    { label: 'Core Check' },
    { label: 'Concept Application', diffOverride: 'INTERMEDIATE' },
    { label: 'Transfer Challenge', diffOverride: 'ADVANCED' },
    { label: 'Diagnostic Drill', diffOverride: 'FOUNDATIONAL' },
    { label: 'Exam Prep Check' },
    { label: 'Mastery Verification', diffOverride: 'INTERMEDIATE' },
  ];

  variants.forEach((variant, vIdx) => {
    SEED_ITEMS.forEach((item, iIdx) => {
      const id = `q-bank-${vIdx * SEED_ITEMS.length + iIdx + 1}`;
      const options = [item.correct, ...item.wrong];
      // Deterministic rotation so correct answer isn't always option A
      const shift = (vIdx + iIdx) % options.length;
      const rotated = [...options.slice(shift), ...options.slice(0, shift)];

      result.push({
        id,
        subjectSlug: item.subjectSlug,
        subjectName: item.subjectName,
        topicTitle: item.topicTitle,
        difficulty: variant.diffOverride ?? item.difficulty,
        prompt:
          vIdx === 0
            ? item.prompt
            : `[${variant.label}] ${item.prompt}`,
        options: rotated,
        correctAnswer: item.correct,
        explanation: item.explanation,
        conceptTag: item.conceptTag,
      });
    });
  });

  return result;
})();

export const MOCK_EXAMS: MockExamSpec[] = [
  {
    id: 'mock-stem-diagnostic',
    title: 'STEM Diagnostic Readiness Exam',
    subjectName: 'Multi-Subject STEM',
    durationMinutes: 20,
    difficulty: 'INTERMEDIATE',
    description:
      'Timed 12-question cross-subject assessment covering Algebra, Mechanics, Stoichiometry, and Cell Biology.',
    questionIds: SAMPLE_QUESTION_BANK.slice(0, 12).map((q) => q.id),
  },
  {
    id: 'mock-math-olympiad',
    title: 'Mathematics Mastery Timed Mock',
    subjectName: 'Mathematics',
    durationMinutes: 15,
    difficulty: 'INTERMEDIATE',
    description:
      'Focuses on linear equations, quadratic discriminants, and proportional reasoning under exam timing.',
    questionIds: SAMPLE_QUESTION_BANK.filter((q) => q.subjectSlug === 'mathematics')
      .slice(0, 10)
      .map((q) => q.id),
  },
  {
    id: 'mock-physics-circuits',
    title: "Physics Force & Energy Exam",
    subjectName: 'Physics',
    durationMinutes: 15,
    difficulty: 'FOUNDATIONAL',
    description:
      'Tests Newton’s laws, free-body reasoning, Ohm’s law, and kinetic energy scaling.',
    questionIds: SAMPLE_QUESTION_BANK.filter((q) => q.subjectSlug === 'physics')
      .slice(0, 10)
      .map((q) => q.id),
  },
  {
    id: 'mock-cs-algorithms',
    title: 'Computer Science Logic & Big-O Mock',
    subjectName: 'Computer Science',
    durationMinutes: 12,
    difficulty: 'ADVANCED',
    description:
      'Evaluates recursion base cases, binary search invariants, and asymptotic scaling.',
    questionIds: SAMPLE_QUESTION_BANK.filter((q) => q.subjectSlug === 'computer-science')
      .slice(0, 8)
      .map((q) => q.id),
  },
];

export const INITIAL_DEMO_MISTAKES: MistakeItem[] = [
  {
    id: 'mistake-demo-1',
    subjectName: 'Physics',
    topicTitle: "Newton's Laws of Motion",
    conceptTag: 'Net Force (F=ma)',
    questionPrompt: 'A 4 kg box experiences 20 N right and 8 N left. What is its acceleration?',
    wrongAnswer: '7 m/s^2 to the right',
    correctAnswer: '3 m/s^2 to the right',
    options: [
      '3 m/s^2 to the right',
      '7 m/s^2 to the right',
      '5 m/s^2 to the left',
      '12 m/s^2 to the right',
    ],
    explanation:
      'You added the two opposing forces (20 + 8 = 28 N) instead of subtracting opposite directions. Subtract first: F_net = 20 - 8 = 12 N, then a = 12 / 4 = 3 m/s^2.',
    occurrences: 2,
    resolved: false,
    recordedAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    id: 'mistake-demo-2',
    subjectName: 'Chemistry',
    topicTitle: 'Acids, Bases & the pH Scale',
    conceptTag: 'pH Logarithmic Scale',
    questionPrompt: 'A solution changes from pH 7 to pH 4. How did its hydrogen ion [H+] concentration change?',
    wrongAnswer: 'Increased 30-fold',
    correctAnswer: 'Increased 1,000-fold',
    options: [
      'Increased 1,000-fold',
      'Increased 3-fold',
      'Decreased 1,000-fold',
      'Increased 30-fold',
    ],
    explanation:
      'The pH scale is base-10 logarithmic, not linear. A 3-unit decrease equals 10^3 = 1,000 times higher [H+].',
    occurrences: 1,
    resolved: false,
    recordedAt: new Date(Date.now() - 172800000).toISOString(),
  },
];
