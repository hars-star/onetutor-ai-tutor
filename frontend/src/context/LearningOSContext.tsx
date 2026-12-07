import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  ChallengeItem,
  FlashcardItem,
  MistakeItem,
  StudentNote,
  StudyGroupItem,
} from '../types/learningOS';
import {
  DEMO_STUDY_GROUPS,
  INITIAL_CHALLENGES,
  INITIAL_FLASHCARDS,
  INITIAL_NOTES,
} from '../data/communityData';
import { INITIAL_DEMO_MISTAKES } from '../data/quizBankData';
import { useAuth } from './AuthContext';

interface LearningOSContextValue {
  xp: number;
  addXp: (amount: number) => void;
  completedLessonIds: string[];
  toggleLessonComplete: (lessonId: string) => void;
  enrolledCourseIds: string[];
  toggleEnrollCourse: (courseId: string) => void;
  flashcards: FlashcardItem[];
  addFlashcard: (card: Omit<FlashcardItem, 'id' | 'confidence' | 'nextReviewLabel' | 'reviewCount'>) => void;
  rateFlashcard: (id: string, rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') => void;
  notes: StudentNote[];
  addNote: (note: Omit<StudentNote, 'id' | 'updatedAt'>) => void;
  deleteNote: (id: string) => void;
  mistakes: MistakeItem[];
  recordMistake: (mistake: Omit<MistakeItem, 'id' | 'occurrences' | 'resolved' | 'recordedAt'>) => void;
  resolveMistake: (id: string) => void;
  challenges: ChallengeItem[];
  completeChallenge: (id: string) => void;
  studyGroups: StudyGroupItem[];
  toggleJoinGroup: (id: string) => void;
}

const LearningOSContext = createContext<LearningOSContextValue | undefined>(undefined);

export function LearningOSProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const storageKey = `onetutor_os_v2_${user?.id ?? 'guest'}`;

  const [xp, setXp] = useState<number>(1450);
  const [completedLessonIds, setCompletedLessonIds] = useState<string[]>([
    'course-math-mastery-lesson-1',
    'course-math-mastery-lesson-2',
    'course-physics-fundamentals-lesson-1',
  ]);
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>([
    'course-math-mastery',
    'course-physics-fundamentals',
    'course-chemistry-explorer',
    'course-cs-foundations',
  ]);
  const [flashcards, setFlashcards] = useState<FlashcardItem[]>(INITIAL_FLASHCARDS);
  const [notes, setNotes] = useState<StudentNote[]>(INITIAL_NOTES);
  const [mistakes, setMistakes] = useState<MistakeItem[]>(INITIAL_DEMO_MISTAKES);
  const [challenges, setChallenges] = useState<ChallengeItem[]>(INITIAL_CHALLENGES);
  const [studyGroups, setStudyGroups] = useState<StudyGroupItem[]>(DEMO_STUDY_GROUPS);

  // Load persisted Learning OS state per user
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (typeof parsed.xp === 'number') setXp(parsed.xp);
      if (Array.isArray(parsed.completedLessonIds)) setCompletedLessonIds(parsed.completedLessonIds);
      if (Array.isArray(parsed.enrolledCourseIds)) setEnrolledCourseIds(parsed.enrolledCourseIds);
      if (Array.isArray(parsed.flashcards)) setFlashcards(parsed.flashcards);
      if (Array.isArray(parsed.notes)) setNotes(parsed.notes);
      if (Array.isArray(parsed.mistakes)) setMistakes(parsed.mistakes);
      if (Array.isArray(parsed.challenges)) setChallenges(parsed.challenges);
      if (Array.isArray(parsed.studyGroups)) setStudyGroups(parsed.studyGroups);
    } catch {
      // Ignore corrupt local state
    }
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({
          xp,
          completedLessonIds,
          enrolledCourseIds,
          flashcards,
          notes,
          mistakes,
          challenges,
          studyGroups,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    storageKey,
    xp,
    completedLessonIds,
    enrolledCourseIds,
    flashcards,
    notes,
    mistakes,
    challenges,
    studyGroups,
  ]);

  const addXp = (amount: number) => setXp((prev) => Math.max(0, prev + amount));

  const toggleLessonComplete = (lessonId: string) => {
    setCompletedLessonIds((prev) => {
      if (prev.includes(lessonId)) {
        return prev.filter((id) => id !== lessonId);
      }
      setXp((x) => x + 50);
      return [...prev, lessonId];
    });
  };

  const toggleEnrollCourse = (courseId: string) => {
    setEnrolledCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((c) => c !== courseId) : [...prev, courseId]
    );
  };

  const addFlashcard = (
    card: Omit<FlashcardItem, 'id' | 'confidence' | 'nextReviewLabel' | 'reviewCount'>
  ) => {
    setFlashcards((prev) => [
      {
        ...card,
        id: `fc-${Date.now()}`,
        confidence: 'NEW',
        nextReviewLabel: 'Due now',
        reviewCount: 0,
      },
      ...prev,
    ]);
    setXp((x) => x + 15);
  };

  const rateFlashcard = (id: string, rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') => {
    const nextInterval =
      rating === 'AGAIN'
        ? 'Review in 10 mins'
        : rating === 'HARD'
        ? 'Due in 12 hours'
        : rating === 'GOOD'
        ? 'Due in 2 days'
        : 'Due in 5 days';

    setFlashcards((prev) =>
      prev.map((fc) =>
        fc.id === id
          ? {
              ...fc,
              confidence: rating,
              nextReviewLabel: nextInterval,
              reviewCount: fc.reviewCount + 1,
            }
          : fc
      )
    );
    setXp((x) => x + (rating === 'AGAIN' ? 5 : 15));
  };

  const addNote = (note: Omit<StudentNote, 'id' | 'updatedAt'>) => {
    setNotes((prev) => [
      {
        ...note,
        id: `note-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      },
      ...prev,
    ]);
    setXp((x) => x + 20);
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  const recordMistake = (
    mistake: Omit<MistakeItem, 'id' | 'occurrences' | 'resolved' | 'recordedAt'>
  ) => {
    setMistakes((prev) => {
      const existing = prev.find((m) => m.questionPrompt === mistake.questionPrompt);
      if (existing) {
        return prev.map((m) =>
          m.id === existing.id
            ? {
                ...m,
                wrongAnswer: mistake.wrongAnswer,
                occurrences: m.occurrences + 1,
                resolved: false,
                recordedAt: new Date().toISOString(),
              }
            : m
        );
      }
      return [
        {
          ...mistake,
          id: `mistake-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          occurrences: 1,
          resolved: false,
          recordedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  };

  const resolveMistake = (id: string) => {
    setMistakes((prev) =>
      prev.map((m) => (m.id === id ? { ...m, resolved: true } : m))
    );
    setXp((x) => x + 40);
  };

  const completeChallenge = (id: string) => {
    setChallenges((prev) =>
      prev.map((ch) => {
        if (ch.id === id && !ch.completed) {
          setXp((x) => x + ch.xpReward);
          return { ...ch, completed: true };
        }
        return ch;
      })
    );
  };

  const toggleJoinGroup = (id: string) => {
    setStudyGroups((prev) =>
      prev.map((g) =>
        g.id === id
          ? {
              ...g,
              joined: !g.joined,
              membersCount: g.joined ? g.membersCount - 1 : g.membersCount + 1,
            }
          : g
      )
    );
  };

  return (
    <LearningOSContext.Provider
      value={{
        xp,
        addXp,
        completedLessonIds,
        toggleLessonComplete,
        enrolledCourseIds,
        toggleEnrollCourse,
        flashcards,
        addFlashcard,
        rateFlashcard,
        notes,
        addNote,
        deleteNote,
        mistakes,
        recordMistake,
        resolveMistake,
        challenges,
        completeChallenge,
        studyGroups,
        toggleJoinGroup,
      }}
    >
      {children}
    </LearningOSContext.Provider>
  );
}

export function useLearningOS() {
  const ctx = useContext(LearningOSContext);
  if (!ctx) throw new Error('useLearningOS must be used inside LearningOSProvider');
  return ctx;
}
