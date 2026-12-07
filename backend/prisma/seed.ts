import { PrismaClient, Difficulty, Language, UserRole } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SUBJECTS_DATA = [
  {
    slug: 'mathematics',
    name: 'Mathematics',
    description: 'Master algebraic thinking, functions, geometry, and quantitative reasoning.',
    icon: 'calculator',
    color: '#2563EB',
    orderIndex: 1,
    topics: [
      {
        slug: 'linear-equations',
        title: 'Linear Equations & Balancing',
        description: 'Understand variables, inverse operations, and multi-step equation solving.',
        gradeLevel: 'Grade 8',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 1,
        keyConcepts: ['Inverse Operations', 'Balancing Both Sides', 'Isolating Variables', 'Solution Verification'],
      },
      {
        slug: 'quadratic-functions',
        title: 'Quadratic Functions & Roots',
        description: 'Explore parabolas, factoring, completing the square, and the quadratic formula.',
        gradeLevel: 'Grade 10',
        difficulty: Difficulty.INTERMEDIATE,
        orderIndex: 2,
        keyConcepts: ['Parabola Vertex', 'Discriminant', 'Factoring Roots', 'Quadratic Formula'],
      },
      {
        slug: 'ratios-proportions',
        title: 'Ratios, Rates & Proportions',
        description: 'Apply proportional reasoning to real-world scaling, percentages, and unit rates.',
        gradeLevel: 'Grade 7',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 3,
        keyConcepts: ['Unit Rate', 'Cross Multiplication', 'Direct Proportion', 'Scale Factor'],
      },
      {
        slug: 'probability-combinatorics',
        title: 'Probability & Combinatorics',
        description: 'Analyze independent events, conditional probability, and counting principles.',
        gradeLevel: 'Grade 11',
        difficulty: Difficulty.ADVANCED,
        orderIndex: 4,
        keyConcepts: ['Sample Space', 'Independent Events', 'Permutations & Combinations', 'Conditional Probability'],
      },
    ],
  },
  {
    slug: 'physics',
    name: 'Physics',
    description: 'Discover how forces, energy, electricity, and waves govern the physical world.',
    icon: 'atom',
    color: '#7C3AED',
    orderIndex: 2,
    topics: [
      {
        slug: 'newtons-laws',
        title: "Newton's Laws of Motion",
        description: 'Connect net force, mass, inertia, and acceleration using free-body diagrams.',
        gradeLevel: 'Grade 9',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 1,
        keyConcepts: ['Inertia', 'Net Force (F=ma)', 'Action-Reaction Pairs', 'Free-Body Diagrams'],
      },
      {
        slug: 'work-energy-power',
        title: 'Work, Energy & Conservation',
        description: 'Track kinetic energy, gravitational potential energy, and energy conservation.',
        gradeLevel: 'Grade 10',
        difficulty: Difficulty.INTERMEDIATE,
        orderIndex: 2,
        keyConcepts: ['Kinetic Energy', 'Potential Energy', 'Conservation of Energy', 'Mechanical Power'],
      },
      {
        slug: 'electric-circuits',
        title: "Electric Circuits & Ohm's Law",
        description: 'Analyze voltage, current, and resistance across series and parallel circuits.',
        gradeLevel: 'Grade 10',
        difficulty: Difficulty.INTERMEDIATE,
        orderIndex: 3,
        keyConcepts: ["Ohm's Law (V=IR)", 'Series vs Parallel', 'Equivalent Resistance', 'Electrical Power'],
      },
      {
        slug: 'optics-refraction',
        title: 'Optics, Lenses & Refraction',
        description: 'Explain bending of light across media using Snell’s Law and focal length.',
        gradeLevel: 'Grade 11',
        difficulty: Difficulty.ADVANCED,
        orderIndex: 4,
        keyConcepts: ['Refractive Index', "Snell's Law", 'Converging Lenses', 'Total Internal Reflection'],
      },
    ],
  },
  {
    slug: 'chemistry',
    name: 'Chemistry',
    description: 'Explore atomic structure, chemical bonding, reactions, and quantitative stoichiometry.',
    icon: 'flask',
    color: '#0EA5E9',
    orderIndex: 3,
    topics: [
      {
        slug: 'atomic-structure',
        title: 'Atomic Structure & Bonding',
        description: 'Connect valence electrons and periodic trends to ionic and covalent bonds.',
        gradeLevel: 'Grade 9',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 1,
        keyConcepts: ['Valence Electrons', 'Octet Rule', 'Ionic vs Covalent Bonds', 'Electronegativity'],
      },
      {
        slug: 'balancing-equations',
        title: 'Balancing Chemical Equations',
        description: 'Apply conservation of mass to balance reactants and products accurately.',
        gradeLevel: 'Grade 9',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 2,
        keyConcepts: ['Conservation of Mass', 'Stoichiometric Coefficients', 'Reactants & Products', 'Atom Counting'],
      },
      {
        slug: 'acids-bases-ph',
        title: 'Acids, Bases & the pH Scale',
        description: 'Understand proton donors, neutralization reactions, and logarithmic pH.',
        gradeLevel: 'Grade 10',
        difficulty: Difficulty.INTERMEDIATE,
        orderIndex: 3,
        keyConcepts: ['Hydrogen Ion Concentration', 'Neutralization', 'pH Logarithmic Scale', 'Strong vs Weak Acids'],
      },
      {
        slug: 'stoichiometry-mole',
        title: 'Mole Concept & Stoichiometry',
        description: 'Convert between mass, moles, and limiting reactants in chemical reactions.',
        gradeLevel: 'Grade 11',
        difficulty: Difficulty.ADVANCED,
        orderIndex: 4,
        keyConcepts: ['Avogadro Number', 'Molar Mass', 'Limiting Reactant', 'Percent Yield'],
      },
    ],
  },
  {
    slug: 'biology',
    name: 'Biology',
    description: 'Understand living systems from cellular organelles to genetics and ecosystems.',
    icon: 'dna',
    color: '#4F46E5',
    orderIndex: 4,
    topics: [
      {
        slug: 'cell-structure',
        title: 'Cell Structure & Organelles',
        description: 'Compare prokaryotic and eukaryotic cells and the roles of key organelles.',
        gradeLevel: 'Grade 8',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 1,
        keyConcepts: ['Cell Membrane', 'Mitochondria & ATP', 'Nucleus & DNA', 'Prokaryote vs Eukaryote'],
      },
      {
        slug: 'photosynthesis-respiration',
        title: 'Photosynthesis & Cellular Respiration',
        description: 'Trace how organisms capture solar energy and convert glucose into usable ATP.',
        gradeLevel: 'Grade 9',
        difficulty: Difficulty.INTERMEDIATE,
        orderIndex: 2,
        keyConcepts: ['Chloroplast Light Reactions', 'Calvin Cycle', 'Glycolysis & ATP', 'Gas Exchange Balance'],
      },
      {
        slug: 'genetics-inheritance',
        title: 'Genetics & Mendelian Inheritance',
        description: 'Predict genotypes and phenotypes using Punnett squares and allele dominance.',
        gradeLevel: 'Grade 10',
        difficulty: Difficulty.INTERMEDIATE,
        orderIndex: 3,
        keyConcepts: ['Dominant & Recessive Alleles', 'Punnett Square', 'Genotype vs Phenotype', 'Meiosis Segregation'],
      },
    ],
  },
  {
    slug: 'english',
    name: 'English',
    description: 'Sharpen reading comprehension, analytical writing, grammar, and rhetoric.',
    icon: 'book-open',
    color: '#6366F1',
    orderIndex: 5,
    topics: [
      {
        slug: 'reading-inference',
        title: 'Reading Inference & Evidence',
        description: 'Distinguish explicit facts from implied claims supported by textual evidence.',
        gradeLevel: 'Grade 8',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 1,
        keyConcepts: ['Central Idea', 'Supporting Evidence', 'Author Tone', 'Contextual Inference'],
      },
      {
        slug: 'active-passive-voice',
        title: 'Active & Passive Voice Precision',
        description: 'Choose active or passive sentence structures purposefully for clarity and impact.',
        gradeLevel: 'Grade 9',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 2,
        keyConcepts: ['Subject-Verb Agency', 'Auxiliary Verb Tense', 'Concise Clarity', 'Rhetorical Emphasis'],
      },
      {
        slug: 'persuasive-arguments',
        title: 'Structured Persuasive Writing',
        description: 'Craft clear thesis statements, counterarguments, and evidence-backed paragraphs.',
        gradeLevel: 'Grade 10',
        difficulty: Difficulty.INTERMEDIATE,
        orderIndex: 3,
        keyConcepts: ['Claim & Warrant', 'Counterargument Rebuttal', 'Logical Transitions', 'Audience Alignment'],
      },
    ],
  },
  {
    slug: 'computer-science',
    name: 'Computer Science',
    description: 'Build algorithmic thinking, clean code habits, and data structure intuition.',
    icon: 'code',
    color: '#1D4ED8',
    orderIndex: 6,
    topics: [
      {
        slug: 'control-flow-loops',
        title: 'Variables, Conditionals & Loops',
        description: 'Trace program state across branches, loops, and boundary conditions.',
        gradeLevel: 'Grade 8',
        difficulty: Difficulty.FOUNDATIONAL,
        orderIndex: 1,
        keyConcepts: ['Boolean Logic', 'Loop Invariants', 'Off-by-One Bounds', 'State Tracing'],
      },
      {
        slug: 'recursion-base-cases',
        title: 'Recursion & Base Cases',
        description: 'Decompose self-similar problems safely with base cases and call stack tracing.',
        gradeLevel: 'Grade 10',
        difficulty: Difficulty.INTERMEDIATE,
        orderIndex: 2,
        keyConcepts: ['Base Case Termination', 'Recursive Step', 'Call Stack Frames', 'Divide & Conquer'],
      },
      {
        slug: 'time-complexity',
        title: 'Algorithmic Complexity (Big-O)',
        description: 'Evaluate how algorithm runtime scales with input size.',
        gradeLevel: 'Grade 11',
        difficulty: Difficulty.ADVANCED,
        orderIndex: 3,
        keyConcepts: ['Asymptotic Growth', 'O(1) vs O(n) vs O(log n)', 'Worst-Case Analysis', 'Space-Time Tradeoff'],
      },
    ],
  },
];

async function main() {
  console.log('Seeding A Tutor For Every Learner database...');

  const topicLookup = new Map<string, { id: string; subjectId: string; title: string }>();

  for (const subjectData of SUBJECTS_DATA) {
    const subject = await prisma.subject.upsert({
      where: { slug: subjectData.slug },
      update: {
        name: subjectData.name,
        description: subjectData.description,
        icon: subjectData.icon,
        color: subjectData.color,
        orderIndex: subjectData.orderIndex,
      },
      create: {
        slug: subjectData.slug,
        name: subjectData.name,
        description: subjectData.description,
        icon: subjectData.icon,
        color: subjectData.color,
        orderIndex: subjectData.orderIndex,
      },
    });

    for (const t of subjectData.topics) {
      const topic = await prisma.topic.upsert({
        where: {
          subjectId_slug: {
            subjectId: subject.id,
            slug: t.slug,
          },
        },
        update: {
          title: t.title,
          description: t.description,
          gradeLevel: t.gradeLevel,
          difficulty: t.difficulty,
          orderIndex: t.orderIndex,
          keyConcepts: t.keyConcepts,
        },
        create: {
          subjectId: subject.id,
          slug: t.slug,
          title: t.title,
          description: t.description,
          gradeLevel: t.gradeLevel,
          difficulty: t.difficulty,
          orderIndex: t.orderIndex,
          keyConcepts: t.keyConcepts,
        },
      });
      topicLookup.set(`${subjectData.slug}:${t.slug}`, {
        id: topic.id,
        subjectId: subject.id,
        title: topic.title,
      });
    }
  }

  // Create Demo Admin
  const adminHash = await bcrypt.hash('Admin@123', 10);
  await prisma.user.upsert({
    where: { email: 'admin@onetutor.edu' },
    update: {
      fullName: 'Dr. Kavya Mehta (Admin)',
      role: UserRole.ADMIN,
      isActive: true,
    },
    create: {
      email: 'admin@onetutor.edu',
      passwordHash: adminHash,
      fullName: 'Dr. Kavya Mehta (Admin)',
      role: UserRole.ADMIN,
      profile: {
        create: {
          grade: 'Educator',
          preferredLanguage: Language.ENGLISH,
          subjectPreferences: ['mathematics', 'physics', 'computer-science'],
          learningGoals: 'Monitor learner mastery and platform health',
        },
      },
    },
  });

  // Create Demo Student
  const studentHash = await bcrypt.hash('Student@123', 10);
  const student = await prisma.user.upsert({
    where: { email: 'student@onetutor.edu' },
    update: {
      fullName: 'Aarav Patel',
      role: UserRole.STUDENT,
      isActive: true,
    },
    create: {
      email: 'student@onetutor.edu',
      passwordHash: studentHash,
      fullName: 'Aarav Patel',
      role: UserRole.STUDENT,
      profile: {
        create: {
          grade: 'Grade 9',
          preferredLanguage: Language.ENGLISH,
          subjectPreferences: ['mathematics', 'physics', 'chemistry'],
          learningGoals: 'Master algebra and Newton laws with 85%+ quiz accuracy',
          dailyQuestionGoal: 10,
          currentStreak: 4,
          longestStreak: 7,
          lastStudyDate: new Date(),
        },
      },
    },
  });

  // Seed initial adaptive progress & sample records for Demo Student if none exist yet
  const existingProgressCount = await prisma.learningProgress.count({
    where: { userId: student.id },
  });

  if (existingProgressCount === 0) {
    const linearEq = topicLookup.get('mathematics:linear-equations');
    const newton = topicLookup.get('physics:newtons-laws');
    const balancing = topicLookup.get('chemistry:balancing-equations');

    if (linearEq && newton && balancing) {
      await prisma.learningProgress.createMany({
        data: [
          {
            userId: student.id,
            subjectId: linearEq.subjectId,
            topicId: linearEq.id,
            masteryScore: 86,
            status: 'MASTERED',
            questionsAnswered: 10,
            correctAnswers: 9,
            incorrectAnswers: 1,
            repeatedMistakes: 0,
            quizzesTaken: 2,
            lastQuizScore: 90,
            currentDifficulty: 'INTERMEDIATE',
            needsRevision: false,
          },
          {
            userId: student.id,
            subjectId: newton.subjectId,
            topicId: newton.id,
            masteryScore: 48,
            status: 'NEEDS_REVISION',
            questionsAnswered: 8,
            correctAnswers: 4,
            incorrectAnswers: 4,
            repeatedMistakes: 2,
            quizzesTaken: 2,
            lastQuizScore: 40,
            currentDifficulty: 'FOUNDATIONAL',
            needsRevision: true,
          },
          {
            userId: student.id,
            subjectId: balancing.subjectId,
            topicId: balancing.id,
            masteryScore: 68,
            status: 'IN_PROGRESS',
            questionsAnswered: 5,
            correctAnswers: 3,
            incorrectAnswers: 2,
            repeatedMistakes: 0,
            quizzesTaken: 1,
            lastQuizScore: 60,
            currentDifficulty: 'FOUNDATIONAL',
            needsRevision: false,
          },
        ],
      });

      await prisma.studyPlan.createMany({
        data: [
          {
            userId: student.id,
            subjectId: newton.subjectId,
            topicId: newton.id,
            title: "Revisit & Master: Newton's Laws of Motion",
            description:
              'Mastery is 48% with repeated errors on Free-Body Diagrams. Ask the AI Tutor for a step-by-step walkthrough and retake a Foundational check quiz.',
            planType: 'WEAK_TOPIC_REMEDIATION',
            priority: 'HIGH',
            targetDate: new Date(Date.now() + 86400000),
          },
          {
            userId: student.id,
            subjectId: balancing.subjectId,
            topicId: balancing.id,
            title: 'Complete Mastery Quiz: Balancing Chemical Equations',
            description:
              'You are at 68% mastery. Practice 5 more questions to cross the 80% mastery threshold.',
            planType: 'NEXT_LESSON',
            priority: 'MEDIUM',
            targetDate: new Date(Date.now() + 86400000 * 3),
          },
        ],
      });

      const convo = await prisma.conversation.create({
        data: {
          userId: student.id,
          subjectId: newton.subjectId,
          topicId: newton.id,
          title: "Newton's Laws: Why does net force matter?",
          language: 'ENGLISH',
          grade: 'Grade 9',
          difficulty: 'FOUNDATIONAL',
          detectedGaps: ['Free-Body Diagrams', 'Net Force (F=ma)'],
        },
      });

      await prisma.message.createMany({
        data: [
          {
            conversationId: convo.id,
            sender: 'USER',
            actionType: 'ASK',
            content:
              'I keep getting confused when two forces push on an object in opposite directions. How do I find acceleration?',
          },
          {
            conversationId: convo.id,
            sender: 'ASSISTANT',
            actionType: 'ASK',
            content:
              "Great question, Aarav! Think of forces like a tug-of-war. Individual forces don't directly cause acceleration by themselves — only the **net (unbalanced) force** does.\n\n1. Pick a positive direction (say, right).\n2. Subtract the opposing force from the forward force to get **F_net**.\n3. Only then apply **a = F_net / m**.\n\n**Check your understanding:** If 12 N pulls right and 4 N pulls left on a 2 kg box, what is the *net force* first?",
            metadata: {
              detectedGaps: ['Net Force (F=ma)'],
              suggestedNextStep: 'Calculate net force before dividing by mass.',
              followUpPrompts: [
                'Show me a real-life example',
                'Walk me through step-by-step',
                'Give me a practice problem',
              ],
              aiProvider: 'adaptive-fallback',
            },
          },
        ],
      });

      const sampleQuiz = await prisma.quiz.create({
        data: {
          userId: student.id,
          subjectId: newton.subjectId,
          topicId: newton.id,
          title: "Newton's Laws of Motion — FOUNDATIONAL Assessment",
          difficulty: 'FOUNDATIONAL',
          language: 'ENGLISH',
          grade: 'Grade 9',
          isAdaptive: true,
          generatedByAi: true,
          questions: {
            create: [
              {
                questionType: 'MCQ',
                prompt: 'What determines the acceleration of an object according to Newton’s Second Law?',
                options: [
                  'The net unbalanced force divided by the object’s mass',
                  'Only the largest single force acting on the object',
                  'The object’s speed multiplied by time',
                  'The color and surface temperature of the object',
                ],
                correctAnswer: 'The net unbalanced force divided by the object’s mass',
                acceptableKeywords: ['net force', 'mass'],
                explanation: 'Acceleration depends on net force divided by mass (a = F_net / m).',
                conceptTag: 'Net Force (F=ma)',
                difficulty: 'FOUNDATIONAL',
                orderIndex: 0,
              },
              {
                questionType: 'MCQ',
                prompt: 'If all forces acting on a moving puck are balanced (F_net = 0), what happens?',
                options: [
                  'It continues moving at constant velocity',
                  'It stops immediately',
                  'It speeds up continuously',
                  'Its mass decreases',
                ],
                correctAnswer: 'It continues moving at constant velocity',
                acceptableKeywords: ['inertia', 'constant velocity'],
                explanation: 'By Newton’s First Law (Inertia), zero net force means zero acceleration, so velocity stays constant.',
                conceptTag: 'Inertia',
                difficulty: 'FOUNDATIONAL',
                orderIndex: 1,
              },
            ],
          },
        },
        include: { questions: true },
      });

      await prisma.quizAttempt.create({
        data: {
          quizId: sampleQuiz.id,
          userId: student.id,
          score: 1,
          maxScore: 2,
          percentage: 50,
          correctCount: 1,
          totalQuestions: 2,
          difficultyAtStart: 'FOUNDATIONAL',
          recommendedNextDifficulty: 'FOUNDATIONAL',
          aiSummary: 'Scored 50%. Revisit Net Force (F=ma) and Inertia before moving to Intermediate.',
          weakConcepts: ['Net Force (F=ma)'],
          completedAt: new Date(Date.now() - 86400000),
        },
      });

      const todayStr = new Date().toISOString().slice(0, 10);
      const yestStr = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      await prisma.dailyActivity.createMany({
        data: [
          {
            userId: student.id,
            activityDate: yestStr,
            questionsAnswered: 8,
            tutorMessages: 4,
            quizzesCompleted: 1,
          },
          {
            userId: student.id,
            activityDate: todayStr,
            questionsAnswered: 5,
            tutorMessages: 2,
            quizzesCompleted: 1,
          },
        ],
      });
    }
  }

  console.log('Seed completed successfully.');
  console.log('Demo Student -> student@onetutor.edu / Student@123');
  console.log('Demo Admin   -> admin@onetutor.edu / Admin@123');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
