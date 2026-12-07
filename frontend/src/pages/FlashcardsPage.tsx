import React, { useMemo, useState } from 'react';
import { BookMarked, Plus, RotateCw } from 'lucide-react';
import { useLearningOS } from '../context/LearningOSContext';
import { useToast } from '../context/ToastContext';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';

export function FlashcardsPage() {
  const { flashcards, addFlashcard, rateFlashcard } = useLearningOS();
  const { notify } = useToast();

  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [activeIdx, setActiveIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showCreate, setShowCreate] = useState(false);

  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [hint, setHint] = useState('');
  const [subjectName, setSubjectName] = useState('Physics');
  const [deckName, setDeckName] = useState('Custom Mastery Deck');

  const subjects = ['ALL', ...Array.from(new Set(flashcards.map((f) => f.subjectName)))];

  const deck = useMemo(
    () =>
      subjectFilter === 'ALL'
        ? flashcards
        : flashcards.filter((f) => f.subjectName === subjectFilter),
    [flashcards, subjectFilter]
  );

  const currentCard = deck[activeIdx % Math.max(1, deck.length)];

  const handleRate = (rating: 'AGAIN' | 'HARD' | 'GOOD' | 'EASY') => {
    if (!currentCard) return;
    rateFlashcard(currentCard.id, rating);
    setFlipped(false);
    setActiveIdx((prev) => (prev + 1) % Math.max(1, deck.length));
    notify('Spaced Schedule Updated', `Card marked ${rating} (+${rating === 'AGAIN' ? 5 : 15} XP).`, 'info');
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    addFlashcard({ subjectName, deckName, front, back, hint });
    setFront('');
    setBack('');
    setHint('');
    setShowCreate(false);
    notify('Flashcard Added', 'Saved to your spaced-repetition collection (+15 XP).', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-950 dark:text-white">
            Intelligent Flashcards & Spaced Repetition
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Active recall with confidence-driven scheduling across subjects.
          </p>
        </div>

        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> Create Flashcard
        </Button>
      </div>

      {/* Subject Collection Tabs */}
      <div className="flex flex-wrap gap-2">
        {subjects.map((sub) => (
          <button
            key={sub}
            onClick={() => {
              setSubjectFilter(sub);
              setActiveIdx(0);
              setFlipped(false);
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
              subjectFilter === sub
                ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-700 hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {sub === 'ALL' ? `All Collections (${flashcards.length})` : sub}
          </button>
        ))}
      </div>

      {/* 3D Flip Study Arena */}
      {currentCard && (
        <div className="mx-auto max-w-2xl space-y-5">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>
              Card {(activeIdx % deck.length) + 1} of {deck.length} · {currentCard.deckName}
            </span>
            <Badge tone="purple">{currentCard.nextReviewLabel}</Badge>
          </div>

          <div
            onClick={() => setFlipped((f) => !f)}
            className="perspective-1000 h-72 w-full cursor-pointer"
          >
            <div
              className={`preserve-3d relative h-full w-full transition-transform duration-500 ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front */}
              <div className="backface-hidden absolute inset-0 flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-8 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <Badge tone="blue">{currentCard.subjectName}</Badge>
                  <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
                    <RotateCw className="h-3.5 w-3.5" /> Click to flip
                  </span>
                </div>
                <div className="text-center font-display text-xl font-bold text-slate-950 dark:text-white">
                  {currentCard.front}
                </div>
                <div className="text-center text-xs text-slate-500">
                  {currentCard.hint ? `Hint: ${currentCard.hint}` : 'Recall the concept before flipping'}
                </div>
              </div>

              {/* Back */}
              <div className="backface-hidden rotate-y-180 absolute inset-0 flex flex-col justify-between rounded-3xl border border-blue-300 bg-gradient-to-br from-slate-950 via-blue-950 to-violet-950 p-8 text-white shadow-lg">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/15 px-3 py-0.5 text-xs font-bold">
                    Answer & Mental Model
                  </span>
                  <span className="text-xs text-blue-200">Reviews: {currentCard.reviewCount}</span>
                </div>
                <p className="text-center text-base leading-relaxed font-medium text-slate-100">
                  {currentCard.back}
                </p>
                <div className="text-center text-xs text-blue-200">
                  Rate your recall confidence below to schedule the next review
                </div>
              </div>
            </div>
          </div>

          {/* Confidence Rating Buttons */}
          <div className="grid grid-cols-4 gap-2.5">
            <button
              onClick={() => handleRate('AGAIN')}
              className="rounded-xl border border-rose-200 bg-rose-50 py-3 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 cursor-pointer"
            >
              Again (10m)
            </button>
            <button
              onClick={() => handleRate('HARD')}
              className="rounded-xl border border-amber-200 bg-amber-50 py-3 text-xs font-bold text-amber-700 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300 cursor-pointer"
            >
              Hard (12h)
            </button>
            <button
              onClick={() => handleRate('GOOD')}
              className="rounded-xl border border-blue-200 bg-blue-50 py-3 text-xs font-bold text-blue-700 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300 cursor-pointer"
            >
              Good (2d)
            </button>
            <button
              onClick={() => handleRate('EASY')}
              className="rounded-xl border border-emerald-200 bg-emerald-50 py-3 text-xs font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 cursor-pointer"
            >
              Easy (5d)
            </button>
          </div>
        </div>
      )}

      {/* Deck List */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {deck.map((card, i) => (
          <Card
            key={card.id}
            className={`cursor-pointer p-4 transition hover:border-blue-300 ${
              i === activeIdx % deck.length ? 'ring-2 ring-blue-500/40' : ''
            }`}
          >
            <div
              onClick={() => {
                setActiveIdx(i);
                setFlipped(false);
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="blue">{card.subjectName}</Badge>
                <span className="text-[11px] font-semibold text-slate-400">
                  {card.nextReviewLabel}
                </span>
              </div>
              <div className="mt-2.5 line-clamp-2 text-xs font-bold text-slate-900 dark:text-white">
                {card.front}
              </div>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={showCreate}
        onClose={() => setShowCreate(false)}
        title="Create Spaced-Repetition Flashcard"
        subtitle="Build active recall cards for any concept"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {['Mathematics', 'Physics', 'Chemistry', 'Biology', 'English', 'Computer Science'].map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                )
              )}
            </select>
            <input
              type="text"
              value={deckName}
              onChange={(e) => setDeckName(e.target.value)}
              placeholder="Deck name"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <textarea
            rows={2}
            required
            value={front}
            onChange={(e) => setFront(e.target.value)}
            placeholder="Front (Question or Prompt)"
            className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            rows={3}
            required
            value={back}
            onChange={(e) => setBack(e.target.value)}
            placeholder="Back (Explanation & Core Rule)"
            className="w-full rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="text"
            value={hint}
            onChange={(e) => setHint(e.target.value)}
            placeholder="Optional hint"
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit">
              <BookMarked className="h-4 w-4" /> Save Card
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
