import { z } from 'zod';

export const languageEnum = z.enum(['ENGLISH', 'HINDI', 'GUJARATI']);
export const difficultyEnum = z.enum(['FOUNDATIONAL', 'INTERMEDIATE', 'ADVANCED']);
export const tutorActionEnum = z.enum([
  'ASK',
  'EXAMPLE',
  'SIMPLER',
  'STEP_BY_STEP',
  'PRACTICE',
  'FOLLOW_UP',
]);

export const registerSchema = z.object({
  email: z.string().email('Valid email is required').trim().toLowerCase(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(100, 'Password is too long'),
  fullName: z.string().min(2, 'Full name is required').max(100).trim(),
  grade: z.string().min(1).max(40).default('Grade 8'),
  preferredLanguage: languageEnum.default('ENGLISH'),
  subjectPreferences: z
    .array(z.string().min(1))
    .min(1, 'Select at least one subject')
    .default(['mathematics', 'science']),
  learningGoals: z
    .string()
    .max(500)
    .default('Build deep conceptual understanding and master practice problems'),
});

export const loginSchema = z.object({
  email: z.string().email('Valid email is required').trim().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(100).trim().optional(),
  grade: z.string().min(1).max(40).optional(),
  preferredLanguage: languageEnum.optional(),
  subjectPreferences: z.array(z.string().min(1)).min(1).optional(),
  learningGoals: z.string().min(2).max(500).optional(),
  dailyQuestionGoal: z.coerce.number().int().min(1).max(100).optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8).max(100),
});

export const createConversationSchema = z.object({
  title: z.string().min(1).max(160).trim().optional(),
  subjectId: z.string().optional().nullable(),
  topicId: z.string().optional().nullable(),
  language: languageEnum.optional(),
  grade: z.string().min(1).max(40).optional(),
  difficulty: difficultyEnum.optional(),
});

export const tutorPersonalityEnum = z.enum([
  'PATIENT_TEACHER',
  'EXAM_COACH',
  'CONCEPT_EXPLORER',
  'SOCRATIC_MENTOR',
]);

export const tutorMessageSchema = z.object({
  conversationId: z.string().optional(),
  subjectId: z.string().optional().nullable(),
  topicId: z.string().optional().nullable(),
  language: languageEnum.optional(),
  grade: z.string().min(1).max(40).optional(),
  difficulty: difficultyEnum.optional(),
  actionType: tutorActionEnum.default('ASK'),
  personality: tutorPersonalityEnum.optional().default('PATIENT_TEACHER'),
  message: z.string().min(1, 'Message cannot be empty').max(4000).trim(),
  resourceIds: z.array(z.string().min(1)).max(5).optional().default([]),
});

export const researchSearchSchema = z.object({
  query: z.string().min(2, 'Search query must be at least 2 characters').max(200).trim(),
  subjectId: z.string().optional().nullable(),
  topicId: z.string().optional().nullable(),
  limit: z.coerce.number().int().min(1).max(5).default(3),
});

export const researchExtractSchema = z.object({
  url: z.string().url('A valid public URL is required'),
  subjectId: z.string().optional().nullable(),
  topicId: z.string().optional().nullable(),
});

export const n8nTriggerSchema = z.object({
  workflowType: z.enum([
    'DAILY_STUDY_REMINDER',
    'WEEKLY_PROGRESS_REPORT',
    'WEAK_TOPIC_REVISION_REMINDER',
    'STUDY_PLAN_AUTOMATION',
  ]),
});

export const createApprovalTaskSchema = z.object({
  actionType: z.string().min(2).max(80).trim(),
  title: z.string().min(3).max(160).trim(),
  summary: z.string().min(5).max(800).trim(),
  payload: z.record(z.unknown()).optional(),
});

export const decideApprovalTaskSchema = z.object({
  decision: z.enum(['APPROVED', 'REJECTED']),
});

export const generateQuizSchema = z.object({
  subjectId: z.string().min(1, 'Subject is required'),
  topicId: z.string().min(1, 'Topic is required'),
  difficulty: z.enum(['ADAPTIVE', 'FOUNDATIONAL', 'INTERMEDIATE', 'ADVANCED']).default('ADAPTIVE'),
  language: languageEnum.default('ENGLISH'),
  questionCount: z.coerce.number().int().min(3).max(10).default(5),
  includeShortAnswer: z.boolean().default(true),
});

export const submitQuizSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        userAnswer: z.string().max(2000),
      })
    )
    .min(1, 'At least one answer is required'),
});

export const createStudyPlanSchema = z.object({
  subjectId: z.string().optional().nullable(),
  topicId: z.string().optional().nullable(),
  title: z.string().min(2).max(160).trim(),
  description: z.string().min(2).max(600).trim(),
  planType: z
    .enum(['WEAK_TOPIC_REMEDIATION', 'NEXT_LESSON', 'DAILY_GOAL', 'REVISION'])
    .default('NEXT_LESSON'),
  priority: z.enum(['HIGH', 'MEDIUM', 'LOW']).default('MEDIUM'),
  targetDate: z.string().optional(),
});

export const updateStudyPlanSchema = z.object({
  isCompleted: z.boolean().optional(),
  priority: z.enum(['HIGH', 'MEDIUM', 'LOW']).optional(),
  title: z.string().min(2).max(160).trim().optional(),
  description: z.string().min(2).max(600).trim().optional(),
});

export const adminUpdateUserSchema = z.object({
  isActive: z.boolean().optional(),
  role: z.enum(['STUDENT', 'ADMIN']).optional(),
});
