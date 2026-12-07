import { Difficulty, Language, QuestionType, TutorActionType } from '@prisma/client';
import { GoogleGenAI } from '@google/genai';
import { env } from '../config/env';

let geminiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  if (!env.isGeminiConfigured) {
    return null;
  }
  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return geminiClient;
}

export interface GroundedSourceRef {
  id: string;
  title: string;
  url: string;
  excerpt: string;
}

export type TutorPersonality =
  | 'PATIENT_TEACHER'
  | 'EXAM_COACH'
  | 'CONCEPT_EXPLORER'
  | 'SOCRATIC_MENTOR';

export interface TutorPromptContext {
  studentName: string;
  grade: string;
  language: Language;
  subjectName: string;
  topicTitle: string;
  keyConcepts: string[];
  difficulty: Difficulty;
  actionType: TutorActionType;
  personality?: TutorPersonality;
  userMessage: string;
  history: Array<{ sender: 'USER' | 'ASSISTANT' | 'SYSTEM'; content: string }>;
  weakTopics: string[];
  recentMistakesCount: number;
  masteryScore: number;
  groundedSources?: GroundedSourceRef[];
}

export interface TutorAIResult {
  reply: string;
  detectedGaps: string[];
  suggestedNextStep: string;
  followUpPrompts: string[];
  references: Array<{ id: string; title: string; url: string }>;
  aiProvider: 'gemini' | 'adaptive-fallback';
}

export interface GeneratedQuestionDTO {
  questionType: QuestionType;
  prompt: string;
  options: string[] | null;
  correctAnswer: string;
  acceptableKeywords: string[];
  explanation: string;
  conceptTag: string;
  difficulty: Difficulty;
}

export interface QuizGenerationContext {
  subjectName: string;
  topicTitle: string;
  keyConcepts: string[];
  grade: string;
  difficulty: Difficulty;
  language: Language;
  questionCount: number;
  includeShortAnswer: boolean;
  weakConcepts: string[];
}

export interface ShortAnswerEvaluationResult {
  isCorrect: boolean;
  scoreAwarded: number;
  aiFeedback: string;
  aiProvider: 'gemini' | 'adaptive-fallback';
}

function languageInstruction(language: Language): string {
  switch (language) {
    case 'HINDI':
      return 'Respond in clear, natural Hindi (Devanagari script) suitable for a student, keeping standard scientific/math symbols clear.';
    case 'GUJARATI':
      return 'Respond in clear, natural Gujarati (Gujarati script) suitable for a student, keeping standard scientific/math symbols clear.';
    default:
      return 'Respond in clear, encouraging English tailored to the student grade level.';
  }
}

function actionInstruction(actionType: TutorActionType): string {
  switch (actionType) {
    case 'EXAMPLE':
      return 'Provide a concrete, relatable real-world example and a worked illustration, then ask a quick check-for-understanding question.';
    case 'SIMPLER':
      return 'Break the explanation down into ultra-simple, intuitive language using an everyday analogy without heavy jargon.';
    case 'STEP_BY_STEP':
      return 'Walk through the reasoning step-by-step, pausing to highlight why each step works, and avoid just dumping the final answer without teaching.';
    case 'PRACTICE':
      return 'Give one focused practice problem calibrated to the learner difficulty, with a small hint, and invite them to try answering.';
    case 'FOLLOW_UP':
      return 'Address the learner follow-up directly, diagnose any lingering misconception, and connect it back to the core concept.';
    default:
      return 'Act as a patient Socratic personal tutor: diagnose where the learner might be stuck, explain the core idea clearly, and end with a guiding question.';
  }
}

function personalityInstruction(personality: TutorPersonality = 'PATIENT_TEACHER'): string {
  switch (personality) {
    case 'EXAM_COACH':
      return 'Adopt the persona of an Exam Coach: focus on high-yield exam patterns, common traps, time-saving verification checks, and structured scoring rubrics.';
    case 'CONCEPT_EXPLORER':
      return 'Adopt the persona of a Concept Explorer: emphasize deep intuition, real-world analogies, visual mental models, and why the principle works across domains.';
    case 'SOCRATIC_MENTOR':
      return 'Adopt the persona of a Socratic Mentor: teach primarily through thoughtful guiding questions that lead the student to discover the insight themselves.';
    default:
      return 'Adopt the persona of a Patient Teacher: warm, calm, encouraging, breaking concepts into digestible steps without rushing.';
  }
}

function safeParseJson<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

export async function generateTutorResponse(ctx: TutorPromptContext): Promise<TutorAIResult> {
  const client = getGeminiClient();

  if (client) {
    try {
      const systemPrompt = `You are "One Tutor", an expert, patient, Socratic AI personal tutor.
Student Profile:
- Name: ${ctx.studentName}
- Grade: ${ctx.grade}
- Subject: ${ctx.subjectName}
- Topic: ${ctx.topicTitle}
- Key Concepts: ${ctx.keyConcepts.join(', ') || ctx.topicTitle}
- Target Difficulty: ${ctx.difficulty}
- Current Topic Mastery: ${Math.round(ctx.masteryScore)}%
- Known Weak Topics: ${ctx.weakTopics.join(', ') || 'None identified yet'}
- Repeated Mistakes Count on Topic: ${ctx.recentMistakesCount}

Pedagogical Rules:
1. ${languageInstruction(ctx.language)}
2. ${actionInstruction(ctx.actionType)}
3. ${personalityInstruction(ctx.personality)}
4. Never just hand over homework answers without teaching the underlying concept.
5. Actively detect if the student's question reveals a prerequisite knowledge gap.
5. Output ONLY valid JSON matching this exact schema:
{
  "reply": "markdown string with your clear, warm, adaptive explanation and a check-for-understanding question",
  "detectedGaps": ["short concept gap tag if detected, else empty array"],
  "suggestedNextStep": "one short actionable recommendation",
  "followUpPrompts": ["2 or 3 short suggested follow-up prompts for the student in the selected language"]
}`;

      const recentHistory = ctx.history
        .slice(-8)
        .map((m) => `${m.sender === 'USER' ? 'Student' : 'Tutor'}: ${m.content}`)
        .join('\n');

      const groundedBlock =
        ctx.groundedSources && ctx.groundedSources.length > 0
          ? `\n\nGrounded Public Learning References (retrieved via Olostep — use these facts and cite their titles/URLs accurately):\n${ctx.groundedSources
              .map(
                (src, i) =>
                  `[Source ${i + 1}] ${src.title} (${src.url})\nExcerpt: ${src.excerpt.slice(0, 1200)}`
              )
              .join('\n\n')}`
          : '';

      const prompt = `${recentHistory ? `Recent Conversation:\n${recentHistory}\n\n` : ''}${groundedBlock ? `${groundedBlock}\n\n` : ''}Student (${ctx.actionType}): ${ctx.userMessage}`;

      const response = await client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: 'application/json',
          temperature: 0.5,
        },
      });

      const text = response.text ?? '';
      const parsed = safeParseJson<{
        reply?: string;
        detectedGaps?: string[];
        suggestedNextStep?: string;
        followUpPrompts?: string[];
      }>(text);

      const refs = (ctx.groundedSources ?? []).map((s) => ({
        id: s.id,
        title: s.title,
        url: s.url,
      }));

      if (parsed?.reply) {
        return {
          reply: parsed.reply,
          detectedGaps: Array.isArray(parsed.detectedGaps) ? parsed.detectedGaps.slice(0, 4) : [],
          suggestedNextStep:
            parsed.suggestedNextStep || `Practice a quick ${ctx.topicTitle} check question.`,
          followUpPrompts: Array.isArray(parsed.followUpPrompts)
            ? parsed.followUpPrompts.slice(0, 3)
            : [],
          references: refs,
          aiProvider: 'gemini',
        };
      }

      if (text.trim().length > 0) {
        return {
          reply: text.trim(),
          detectedGaps: [],
          suggestedNextStep: `Try a quick practice quiz on ${ctx.topicTitle}.`,
          followUpPrompts: ['Give me an example', 'Explain simpler', 'Give me a practice problem'],
          references: refs,
          aiProvider: 'gemini',
        };
      }
    } catch (error) {
      console.warn('Gemini tutor call failed, falling back to adaptive local engine:', error);
    }
  }

  return buildFallbackTutorResponse(ctx);
}

function buildFallbackTutorResponse(ctx: TutorPromptContext): TutorAIResult {
  const mainConcept = ctx.keyConcepts[0] || ctx.topicTitle;
  const secondaryConcept = ctx.keyConcepts[1] || mainConcept;
  const lowerMsg = ctx.userMessage.toLowerCase();

  const detectedGaps: string[] = [];
  if (lowerMsg.includes('confused') || lowerMsg.includes("don't understand") || lowerMsg.includes('stuck') || lowerMsg.includes('why')) {
    detectedGaps.push(mainConcept);
  }
  if (ctx.masteryScore < 60 && ctx.recentMistakesCount > 0) {
    detectedGaps.push(`Foundation of ${mainConcept}`);
  }

  const greetings: Record<Language, { intro: string; check: string; next: string; prompts: string[] }> = {
    ENGLISH: {
      intro: `Let's unpack **${ctx.topicTitle}** (${ctx.subjectName}, ${ctx.grade} — *${ctx.difficulty}* level) together, ${ctx.studentName.split(' ')[0]}.`,
      check: `**Check your understanding:** In your own words, why do you think **${mainConcept}** behaves this way before we move to the next step?`,
      next: `Review ${mainConcept} and take a ${ctx.difficulty.toLowerCase()} adaptive quiz.`,
      prompts: [
        'Show me a real-life example',
        'Explain this even simpler',
        'Walk me through step-by-step',
      ],
    },
    HINDI: {
      intro: `आइए साथ मिलकर **${ctx.topicTitle}** (${ctx.subjectName}, ${ctx.grade} — *${ctx.difficulty}*) को समझते हैं, ${ctx.studentName.split(' ')[0]}।`,
      check: `**अपनी समझ जांचें:** अगले चरण पर जाने से पहले, अपने शब्दों में बताइए कि **${mainConcept}** यहाँ कैसे काम करता है?`,
      next: `${mainConcept} का अभ्यास करें और एक छोटा क्विज़ दें।`,
      prompts: [
        'एक आसान उदाहरण दीजिए',
        'और सरल भाषा में समझाइए',
        'स्टेप-बाय-स्टेप हल दिखाइए',
      ],
    },
    GUJARATI: {
      intro: `ચાલો સાથે મળીને **${ctx.topicTitle}** (${ctx.subjectName}, ${ctx.grade} — *${ctx.difficulty}*) સમજીએ, ${ctx.studentName.split(' ')[0]}.`,
      check: `**તમારી સમજ ચકાસો:** આગળ વધતા પહેલા, તમારા પોતાના શબ્દોમાં કહો કે **${mainConcept}** અહીં કેવી રીતે કામ કરે છે?`,
      next: `${mainConcept} નો મહાવરો કરો અને એક નાનો ક્વિઝ આપો.`,
      prompts: [
        'એક સરળ ઉદાહરણ આપો',
        'વધુ સરળ રીતે સમજાવો',
        'સ્ટેપ-બાય-સ્ટેપ ઉકેલ બતાવો',
      ],
    },
  };

  const langPack = greetings[ctx.language];
  let body = '';

  if (ctx.actionType === 'SIMPLER') {
    body =
      ctx.language === 'HINDI'
        ? `सरल शब्दों में समझें: **${mainConcept}** को रोज़मर्रा की चीज़ की तरह देखें। जब हम किसी समस्या को छोटे-छोटे हिस्सों में तोड़ते हैं, तो हर हिस्सा साफ़ दिखने लगता है। पहले सिर्फ़ **${mainConcept}** पर ध्यान दें, फिर **${secondaryConcept}** जोड़ें।`
        : ctx.language === 'GUJARATI'
        ? `સરળ શબ્દોમાં સમજીએ: **${mainConcept}** ને રોજિંદા જીવનની એક સરળ બાબત તરીકે વિચારો. જ્યારે આપણે મુશ્કેલ પ્રશ્નને નાના ભાગોમાં વહેંચીએ છીએ, ત્યારે દરેક પગલું સ્પષ્ટ બને છે. પહેલા માત્ર **${mainConcept}** સમજો અને પછી **${secondaryConcept}** ઉમેરો.`
        : `Think of **${mainConcept}** in plain everyday terms: instead of memorizing a rule, focus on *what changes* and *what stays balanced*. Break the idea into two small pieces: first **${mainConcept}**, and only after that connect it to **${secondaryConcept}**.`;
  } else if (ctx.actionType === 'EXAMPLE') {
    body =
      ctx.language === 'HINDI'
        ? `यहाँ **${ctx.topicTitle}** का एक व्यावहारिक उदाहरण है:\n\n1. **स्थिति पहचानें:** देखें कि प्रश्न में **${mainConcept}** कहाँ लागू हो रहा है।\n2. **नियम जोड़ें:** ${secondaryConcept} का उपयोग करके संबंध लिखें।\n3. **जांच करें:** उत्तर तार्किक है या नहीं, यह सत्यापित करें।`
        : ctx.language === 'GUJARATI'
        ? `અહીં **${ctx.topicTitle}** નું એક વ્યવહારુ ઉદાહરણ છે:\n\n1. **પરિસ્થિતિ ઓળખો:** પ્રશ્નમાં **${mainConcept}** ક્યાં લાગુ પડે છે તે જુઓ.\n2. **નિયમ જોડો:** ${secondaryConcept} નો ઉપયોગ કરીને સંબંધ લખો.\n3. **ચકાસણી કરો:** જવાબ તાર્કિક છે કે નહીં તે તપાસો.`
        : `Here is a concrete worked example for **${ctx.topicTitle}**:\n\n1. **Identify what is given:** Spot where **${mainConcept}** appears in the problem.\n2. **Apply the core principle:** Connect it to **${secondaryConcept}** rather than guessing.\n3. **Verify the result:** Check whether the units, sign, or logic make sense.`;
  } else if (ctx.actionType === 'STEP_BY_STEP') {
    body = `**Step-by-step scaffold for "${ctx.userMessage.slice(0, 90)}":**\n\n- **Step 1 (Diagnose):** Pinpoint what the question asks about **${mainConcept}**.\n- **Step 2 (Model):** Write down the relationship involving **${secondaryConcept}**.\n- **Step 3 (Solve gradually):** Perform one transformation at a time and verify each line.\n- **Step 4 (Reflect):** Explain *why* the result holds.`;
  } else if (ctx.actionType === 'PRACTICE') {
    body = `**Targeted Practice (${ctx.difficulty}):**\n\nTry solving this check question based on **${mainConcept}**:\n> Explain or compute what happens when you apply **${mainConcept}** to a new case involving **${secondaryConcept}**, and tell me your first step—I will guide you if you get stuck!`;
  } else {
    const gapNote =
      ctx.weakTopics.length > 0
        ? `\n\n> **Adaptive Insight:** I noticed you are strengthening **${ctx.weakTopics[0]}**, so we will connect that foundation carefully here.`
        : '';
    body = `Regarding your question (*"${ctx.userMessage.slice(0, 120)}"*):\n\nThe heart of **${ctx.topicTitle}** is understanding **${mainConcept}** and how it connects to **${secondaryConcept}**. Rather than memorizing steps blindly, look at *why* the relationship holds at the **${ctx.difficulty.toLowerCase()}** level.${gapNote}`;
  }

  const refs = (ctx.groundedSources ?? []).map((s) => ({
    id: s.id,
    title: s.title,
    url: s.url,
  }));

  const personalityBanner =
    ctx.personality === 'EXAM_COACH'
      ? `### Exam Coach Strategy\nFocus on scoring marks cleanly and avoiding common sign/unit traps in **${mainConcept}**.`
      : ctx.personality === 'CONCEPT_EXPLORER'
      ? `### Mental Model & Intuition\nVisualize how **${mainConcept}** interacts with **${secondaryConcept}** before touching any numbers.`
      : ctx.personality === 'SOCRATIC_MENTOR'
      ? `### Socratic Inquiry\nLet's discover the rule together step-by-step instead of jumping straight to the answer.`
      : `### Patient Walkthrough\nTake your time — every great problem-solver builds **${mainConcept}** one solid block at a time.`;

  const subjectFormulaBlock =
    ctx.subjectName.toLowerCase().includes('math')
      ? `\n\n\`\`\`math\nKey Relation: ${mainConcept}  <==>  ${secondaryConcept}\nCheck Rule: Left-Hand Side == Right-Hand Side after every valid step\n\`\`\``
      : ctx.subjectName.toLowerCase().includes('physics')
      ? `\n\n\`\`\`math\nPhysical Principle: F_net = m * a   |   Verify Units & Direction\n\`\`\``
      : ctx.subjectName.toLowerCase().includes('computer')
      ? `\n\n\`\`\`ts\n// Trace state & base case carefully\nfunction verifyStep(input: number): boolean {\n  return input >= 0; // Check invariant for ${mainConcept}\n}\n\`\`\``
      : '';

  const groundedSummary =
    ctx.groundedSources && ctx.groundedSources.length > 0
      ? `\n\n**Grounded Reference Material (${ctx.groundedSources[0].title}):**\n${ctx.groundedSources[0].excerpt.slice(0, 280)}...`
      : '';

  return {
    reply: `${langPack.intro}\n\n${personalityBanner}\n\n${body}${subjectFormulaBlock}${groundedSummary}\n\n${langPack.check}`,
    detectedGaps: Array.from(new Set(detectedGaps)),
    suggestedNextStep: langPack.next,
    followUpPrompts: langPack.prompts,
    references: refs,
    aiProvider: 'adaptive-fallback',
  };
}

export async function generateQuizQuestions(
  ctx: QuizGenerationContext
): Promise<{ questions: GeneratedQuestionDTO[]; aiProvider: 'gemini' | 'adaptive-fallback' }> {
  const client = getGeminiClient();

  if (client) {
    try {
      const shortCount = ctx.includeShortAnswer ? Math.max(1, Math.floor(ctx.questionCount / 3)) : 0;
      const mcqCount = ctx.questionCount - shortCount;

      const prompt = `Generate a ${ctx.questionCount}-question adaptive assessment for:
- Subject: ${ctx.subjectName}
- Topic: ${ctx.topicTitle}
- Key Concepts: ${ctx.keyConcepts.join(', ')}
- Grade Level: ${ctx.grade}
- Difficulty: ${ctx.difficulty}
- Weak concepts to target if relevant: ${ctx.weakConcepts.join(', ') || 'General topic mastery'}
- Language: ${ctx.language} (${languageInstruction(ctx.language)})
- Question breakdown: ${mcqCount} MCQ questions (4 distinct options each, correctAnswer must exactly match one option string) and ${shortCount} SHORT_ANSWER conceptual questions (options: null, acceptableKeywords: 3-5 lowercase key terms).

Return ONLY valid JSON array of objects with exact fields:
[
  {
    "questionType": "MCQ" | "SHORT_ANSWER",
    "prompt": "question text",
    "options": ["opt A", "opt B", "opt C", "opt D"] or null,
    "correctAnswer": "exact correct option or model short answer",
    "acceptableKeywords": ["keyword1", "keyword2"],
    "explanation": "clear teaching explanation why the answer is correct",
    "conceptTag": "specific sub-concept tested",
    "difficulty": "${ctx.difficulty}"
  }
]`;

      const response = await client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });

      const parsed = safeParseJson<GeneratedQuestionDTO[]>(response.text ?? '');
      if (Array.isArray(parsed) && parsed.length > 0) {
        const sanitized = parsed.slice(0, ctx.questionCount).map((q, idx) => ({
          questionType: (q.questionType === 'SHORT_ANSWER' ? 'SHORT_ANSWER' : 'MCQ') as QuestionType,
          prompt: String(q.prompt || `Question ${idx + 1} on ${ctx.topicTitle}`),
          options:
            q.questionType === 'SHORT_ANSWER'
              ? null
              : Array.isArray(q.options) && q.options.length >= 2
              ? q.options.map(String)
              : ['Option A', 'Option B', 'Option C', 'Option D'],
          correctAnswer: String(q.correctAnswer || (Array.isArray(q.options) ? q.options[0] : 'Concept answer')),
          acceptableKeywords: Array.isArray(q.acceptableKeywords)
            ? q.acceptableKeywords.map((k) => String(k).toLowerCase())
            : [],
          explanation: String(q.explanation || `Review ${ctx.topicTitle} carefully.`),
          conceptTag: String(q.conceptTag || ctx.keyConcepts[0] || ctx.topicTitle),
          difficulty: ctx.difficulty,
        }));
        return { questions: sanitized, aiProvider: 'gemini' };
      }
    } catch (error) {
      console.warn('Gemini quiz generation failed, using adaptive local bank:', error);
    }
  }

  return {
    questions: buildFallbackQuizQuestions(ctx),
    aiProvider: 'adaptive-fallback',
  };
}

function buildFallbackQuizQuestions(ctx: QuizGenerationContext): GeneratedQuestionDTO[] {
  const concepts =
    ctx.keyConcepts.length > 0 ? ctx.keyConcepts : [ctx.topicTitle, 'Core Principle', 'Applied Reasoning'];
  const c0 = concepts[0];
  const c1 = concepts[1] || c0;
  const c2 = concepts[2] || c0;

  const localizedPrefix =
    ctx.language === 'HINDI'
      ? '[हिंदी अभ्यास] '
      : ctx.language === 'GUJARATI'
      ? '[ગુજરાતી મહાવરો] '
      : '';

  const bank: GeneratedQuestionDTO[] = [
    {
      questionType: 'MCQ',
      prompt: `${localizedPrefix}In ${ctx.topicTitle} (${ctx.subjectName}), which statement accurately describes ${c0}?`,
      options: [
        `${c0} establishes the fundamental rule connecting inputs and outcomes in ${ctx.topicTitle}`,
        `${c0} only applies when all variables are zero`,
        `${c0} replaces the need to check units or logical consistency`,
        `${c0} is unrelated to ${c1}`,
      ],
      correctAnswer: `${c0} establishes the fundamental rule connecting inputs and outcomes in ${ctx.topicTitle}`,
      acceptableKeywords: [c0.toLowerCase()],
      explanation: `${c0} is a core pillar of ${ctx.topicTitle} and works directly alongside ${c1} to explain how the system behaves.`,
      conceptTag: c0,
      difficulty: ctx.difficulty,
    },
    {
      questionType: 'MCQ',
      prompt: `${localizedPrefix}When solving a ${ctx.difficulty.toLowerCase()} problem in ${ctx.topicTitle}, what is the best first diagnostic step?`,
      options: [
        `Identify the known quantities and map how ${c0} relates to ${c1}`,
        `Guess the final value immediately without writing intermediate steps`,
        `Ignore constraints and apply an unrelated formula`,
        `Skip checking whether ${ctx.topicTitle} assumptions hold`,
      ],
      correctAnswer: `Identify the known quantities and map how ${c0} relates to ${c1}`,
      acceptableKeywords: [c0.toLowerCase(), c1.toLowerCase()],
      explanation: `Mapping known quantities to ${c0} and ${c1} prevents common procedural errors and reveals where a gap might exist.`,
      conceptTag: c1,
      difficulty: ctx.difficulty,
    },
    {
      questionType: 'MCQ',
      prompt: `${localizedPrefix}A student makes a repeated mistake in ${ctx.topicTitle} involving ${c2}. Which correction shows true conceptual understanding?`,
      options: [
        `Verify every step against the definition of ${c2} and test with a simple boundary case`,
        `Memorize a single solved example without understanding why it works`,
        `Change numbers randomly until the answer looks familiar`,
        `Avoid checking intermediate reasoning`,
      ],
      correctAnswer: `Verify every step against the definition of ${c2} and test with a simple boundary case`,
      acceptableKeywords: [c2.toLowerCase()],
      explanation: `Testing boundary cases and verifying against the definition of ${c2} ensures real mastery rather than rote memorization.`,
      conceptTag: c2,
      difficulty: ctx.difficulty,
    },
    {
      questionType: 'MCQ',
      prompt: `${localizedPrefix}Which pair of concepts must work together when analyzing ${ctx.topicTitle} at the ${ctx.grade} level?`,
      options: [
        `${c0} and ${c1}`,
        `Unverified guessing and skipping steps`,
        `Ignoring ${c0} completely`,
        `Only timing how long you stare at the problem`,
      ],
      correctAnswer: `${c0} and ${c1}`,
      acceptableKeywords: [c0.toLowerCase(), c1.toLowerCase()],
      explanation: `True mastery in ${ctx.topicTitle} requires combining ${c0} with ${c1} to solve unfamiliar problems.`,
      conceptTag: c0,
      difficulty: ctx.difficulty,
    },
    {
      questionType: 'SHORT_ANSWER',
      prompt: `${localizedPrefix}In 1–3 sentences, explain how ${c0} connects to ${c1} in ${ctx.topicTitle}, and give one reason why understanding this prevents mistakes.`,
      options: null,
      correctAnswer: `${c0} defines the underlying relationship in ${ctx.topicTitle} while ${c1} guides how we apply and verify it step-by-step, preventing conceptual errors.`,
      acceptableKeywords: [
        ...c0.toLowerCase().split(/\s+/).filter((w) => w.length > 3),
        ...c1.toLowerCase().split(/\s+/).filter((w) => w.length > 3),
        'concept',
        'verify',
        'relationship',
        'apply',
        'step',
        'explain',
      ],
      explanation: `Strong explanations connect ${c0} directly with ${c1} and explain the reasoning behind each step rather than stating an unverified rule.`,
      conceptTag: c0,
      difficulty: ctx.difficulty,
    },
  ];

  if (!ctx.includeShortAnswer) {
    return bank.filter((q) => q.questionType === 'MCQ').slice(0, ctx.questionCount);
  }

  while (bank.length < ctx.questionCount) {
    const idx = bank.length + 1;
    bank.push({
      questionType: 'MCQ',
      prompt: `${localizedPrefix}Applied Check #${idx}: What confirms genuine mastery of ${c0} in ${ctx.topicTitle}?`,
      options: [
        `Being able to solve a new transfer problem and explain why each step works`,
        `Spending 30 minutes reading notes passively without testing yourself`,
        `Copying an answer without understanding ${c1}`,
        `Skipping feedback on wrong answers`,
      ],
      correctAnswer: `Being able to solve a new transfer problem and explain why each step works`,
      acceptableKeywords: [c0.toLowerCase()],
      explanation: `Mastery is proven by solving new problems accurately and explaining the underlying concept (${c0}).`,
      conceptTag: c0,
      difficulty: ctx.difficulty,
    });
  }

  return bank.slice(0, ctx.questionCount);
}

export async function evaluateShortAnswer(params: {
  questionPrompt: string;
  modelAnswer: string;
  acceptableKeywords: string[];
  userAnswer: string;
  explanation: string;
  language: Language;
}): Promise<ShortAnswerEvaluationResult> {
  const trimmed = params.userAnswer.trim();
  if (!trimmed) {
    return {
      isCorrect: false,
      scoreAwarded: 0,
      aiFeedback: `No answer provided. ${params.explanation}`,
      aiProvider: 'adaptive-fallback',
    };
  }

  const client = getGeminiClient();
  if (client) {
    try {
      const prompt = `Grade this student short-answer response fairly and encouragingly.
Question: ${params.questionPrompt}
Model Answer: ${params.modelAnswer}
Key Concepts Expected: ${params.acceptableKeywords.join(', ')}
Student Answer: ${trimmed}
${languageInstruction(params.language)}

Return ONLY valid JSON:
{
  "isCorrect": true or false (true if scoreAwarded >= 0.7),
  "scoreAwarded": 0 | 0.5 | 1,
  "aiFeedback": "2-3 sentence constructive feedback praising what was right and clarifying any gap"
}`;

      const response = await client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const parsed = safeParseJson<{
        isCorrect?: boolean;
        scoreAwarded?: number;
        aiFeedback?: string;
      }>(response.text ?? '');

      if (parsed && typeof parsed.scoreAwarded === 'number' && parsed.aiFeedback) {
        const score = Math.max(0, Math.min(1, parsed.scoreAwarded));
        return {
          isCorrect: Boolean(parsed.isCorrect ?? score >= 0.7),
          scoreAwarded: score,
          aiFeedback: parsed.aiFeedback,
          aiProvider: 'gemini',
        };
      }
    } catch (error) {
      console.warn('Gemini short-answer grading failed, using keyword rubric:', error);
    }
  }

  const lower = trimmed.toLowerCase();
  const uniqueKeywords = Array.from(new Set(params.acceptableKeywords)).filter((k) => k.length > 2);
  const matched = uniqueKeywords.filter((kw) => lower.includes(kw));
  const wordCount = trimmed.split(/\s+/).length;

  if ((matched.length >= 2 || (uniqueKeywords.length <= 1 && matched.length >= 1)) && wordCount >= 4) {
    return {
      isCorrect: true,
      scoreAwarded: 1,
      aiFeedback: `Great conceptual explanation! You accurately addressed key ideas (${matched.slice(0, 3).join(', ')}). ${params.explanation}`,
      aiProvider: 'adaptive-fallback',
    };
  }

  if (matched.length === 1 && wordCount >= 3) {
    return {
      isCorrect: false,
      scoreAwarded: 0.5,
      aiFeedback: `Partially correct — you touched on "${matched[0]}", which is on the right track! Expand your reasoning: ${params.explanation}`,
      aiProvider: 'adaptive-fallback',
    };
  }

  return {
    isCorrect: false,
    scoreAwarded: 0,
    aiFeedback: `Not quite there yet. Focus on the core relationship: ${params.explanation}`,
    aiProvider: 'adaptive-fallback',
  };
}
