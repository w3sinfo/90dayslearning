import React, {useEffect, useMemo, useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {Layers, RotateCw, Search, Sparkles, Trash2} from 'lucide-react';
import {useApp, useTrackRoadmap} from '@/context/AuthContext';
import {getTrackDefinition} from '@/data/roadmaps';
import {scheduleNextFlashcard} from '@/lib/calculations';
import {removeDocItem, saveFlashcard} from '@/lib/firebase/firestore';
import {getTodayISO} from '@/lib/utils';
import {Button, Card, Input, Textarea} from '@/components/ui/primitives';

const cardSchema = z.object({
  question: z.string().min(2, 'Question required').max(1000),
  answer: z.string().min(1, 'Answer required').max(3000),
  topic: z.string().min(2, 'Topic required').max(100),
});

export function FlashcardsPage() {
  const {userDoc, stats, flashcards} = useApp();
  const roadmap = useTrackRoadmap();
  const [showAnswer, setShowAnswer] = useState(false);
  const [librarySearch, setLibrarySearch] = useState('');
  const [aiTopic, setAiTopic] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiMessage, setAiMessage] = useState<{tone: 'ok' | 'err'; text: string} | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<z.infer<typeof cardSchema>>({resolver: zodResolver(cardSchema)});

  const today = getTodayISO();
  const dueCards = useMemo(
    () => flashcards.filter((c) => c.nextReview <= today),
    [flashcards, today],
  );
  const activeCard = dueCards[0];

  const filteredCards = useMemo(() => {
    const q = librarySearch.trim().toLowerCase();
    if (!q) return flashcards;
    return flashcards.filter(
      (c) =>
        c.question.toLowerCase().includes(q) ||
        c.topic.toLowerCase().includes(q) ||
        c.answer.toLowerCase().includes(q),
    );
  }, [flashcards, librarySearch]);

  const handleRate = async (rating: 'again' | 'good' | 'easy') => {
    if (!userDoc || !activeCard) return;
    const updated = scheduleNextFlashcard(activeCard, rating);
    await saveFlashcard(userDoc.uid, updated, activeCard.id);
    setShowAnswer(false);
  };

  // Keyboard shortcuts for active recall speed: Space = Reveal, 1/2/3 = Again/Good/Easy
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!activeCard) return;

      if (e.code === 'Space' && !showAnswer) {
        e.preventDefault();
        setShowAnswer(true);
      } else if (showAnswer) {
        if (e.key === '1') {
          e.preventDefault();
          handleRate('again');
        } else if (e.key === '2') {
          e.preventDefault();
          handleRate('good');
        } else if (e.key === '3') {
          e.preventDefault();
          handleRate('easy');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeCard, showAnswer]);

  if (!userDoc || !stats) return null;

  const track = getTrackDefinition(userDoc.learningTrack);
  const todayTopic = roadmap[stats.currentDay - 1]?.topic || track.name;

  const onCreate = async (vals: z.infer<typeof cardSchema>) => {
    await saveFlashcard(userDoc.uid, {
      ...vals,
      interval: 1,
      easeFactor: 2.5,
      repetitions: 0,
      nextReview: today,
      reviewCount: 0,
    });
    reset();
  };

  const handleGenerateAiCards = async () => {
    const targetTopic = (aiTopic.trim() || todayTopic).slice(0, 100);
    setGeneratingAi(true);
    setAiMessage(null);
    try {
      const res = await fetch('/api/flashcards', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({track: track.name, topic: targetTopic}),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiMessage({tone: 'err', text: data.error || 'Could not generate flashcards.'});
      } else if (Array.isArray(data.cards) && data.cards.length > 0) {
        await Promise.all(
          data.cards.map((card: {question: string; answer: string}) =>
            saveFlashcard(userDoc.uid, {
              question: card.question,
              answer: card.answer,
              topic: targetTopic,
              interval: 1,
              easeFactor: 2.5,
              repetitions: 0,
              nextReview: today,
              reviewCount: 0,
            }),
          ),
        );
        setAiMessage({
          tone: 'ok',
          text: `Added ${data.cards.length} AI flashcards for "${targetTopic}".`,
        });
        setAiTopic('');
      }
    } catch {
      setAiMessage({tone: 'err', text: 'Network error while generating AI flashcards.'});
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">
            <span className="text-gradient-futuristic">Spaced Repetition Flashcards</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            Active recall powered by SM-2 revision intervals · Space to flip, 1/2/3 to rate.
          </p>
        </div>
        <p className="font-mono text-xs font-semibold text-[#2563EB] dark:text-[#22D3EE] tabular-nums">
          {dueCards.length} Due Today · {flashcards.length} Total Cards
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="flex flex-col justify-between space-y-5 p-6 lg:col-span-2">
          {activeCard ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-[#94A3B8]">
                <span className="font-semibold text-[#2563EB] dark:text-[#22D3EE]">{activeCard.topic}</span>
                <span className="font-mono tabular-nums">
                  Interval {activeCard.interval}d · Ease {activeCard.easeFactor} · Reviews{' '}
                  {activeCard.reviewCount}
                </span>
              </div>

              {/* 3D Flip Card */}
              <div
                className="perspective-1000 cursor-pointer"
                onClick={() => setShowAnswer((s) => !s)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setShowAnswer((s) => !s);
                  }
                }}
                aria-label="Flip flashcard to toggle question and answer"
              >
                <div
                  className={`preserve-3d relative min-h-[210px] w-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    showAnswer ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front (Question) */}
                  <div className="backface-hidden flex min-h-[210px] w-full flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50/85 p-6 text-center dark:border-[#26344D] dark:bg-[#0B1530]/80">
                    <p className="text-xs font-semibold text-[#0EA5E9]">Question</p>
                    <p className="mt-2.5 font-display text-xl font-bold text-slate-900 dark:text-white">
                      {activeCard.question}
                    </p>
                    <p className="mt-4 text-[11px] text-slate-400">Click card or press Space to flip</p>
                  </div>

                  {/* Back (Answer) */}
                  <div className="backface-hidden rotate-y-180 absolute inset-0 flex min-h-[210px] w-full flex-col items-center justify-center rounded-2xl border border-[#22D3EE]/35 bg-gradient-to-br from-emerald-500/5 via-sky-500/5 to-purple-500/5 p-6 text-center dark:border-[#22D3EE]/35 dark:bg-[#14223D]">
                    <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Answer
                    </p>
                    <p className="mt-2.5 max-h-[140px] overflow-y-auto whitespace-pre-wrap text-base leading-relaxed text-slate-700 dark:text-slate-100">
                      {activeCard.answer}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                {!showAnswer ? (
                  <Button onClick={() => setShowAnswer(true)}>
                    <RotateCw className="h-4 w-4" /> Reveal Answer (Space)
                  </Button>
                ) : (
                  <>
                    <Button variant="danger" onClick={() => handleRate('again')}>
                      1 · Again (1d)
                    </Button>
                    <Button variant="secondary" onClick={() => handleRate('good')}>
                      2 · Good
                    </Button>
                    <Button onClick={() => handleRate('easy')}>3 · Easy</Button>
                  </>
                )}
              </div>
            </>
          ) : (
            <div className="py-16 text-center">
              <Layers className="mx-auto h-10 w-10 text-emerald-500" />
              <p className="mt-3 font-display text-lg font-bold">All caught up for today</p>
              <p className="mt-1 text-sm text-slate-500">
                Create flashcards manually or generate an AI deck from today’s topic on the right.
              </p>
            </div>
          )}
        </Card>

        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 font-display text-base font-bold">
              <Sparkles className="h-4 w-4 text-electric-500" /> AI Flashcard Generator
            </h2>
            <p className="text-xs text-slate-500">
              Creates 4 active-recall cards ready for today’s review queue.
            </p>
            <Input
              placeholder={`Topic (default: ${todayTopic})`}
              value={aiTopic}
              onChange={(e) => setAiTopic(e.target.value)}
            />
            <Button
              variant="secondary"
              className="w-full"
              onClick={handleGenerateAiCards}
              disabled={generatingAi}
            >
              <Sparkles className="h-4 w-4 text-electric-500" />
              {generatingAi ? 'Generating 4 Cards...' : 'Generate 4 AI Cards'}
            </Button>
            {aiMessage && (
              <p
                className={
                  aiMessage.tone === 'ok'
                    ? 'text-xs font-medium text-emerald-600 dark:text-emerald-400'
                    : 'text-xs text-rose-500'
                }
              >
                {aiMessage.text}
              </p>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-display text-base font-bold">Create Flashcard</h2>
            <form onSubmit={handleSubmit(onCreate)} className="space-y-3">
              <div>
                <Input placeholder="Topic (e.g., TypeScript Generics)" {...register('topic')} />
                {errors.topic && <p className="mt-1 text-xs text-rose-500">{errors.topic.message}</p>}
              </div>
              <div>
                <Textarea rows={2} placeholder="Question..." {...register('question')} />
                {errors.question && (
                  <p className="mt-1 text-xs text-rose-500">{errors.question.message}</p>
                )}
              </div>
              <div>
                <Textarea rows={2} placeholder="Answer..." {...register('answer')} />
                {errors.answer && (
                  <p className="mt-1 text-xs text-rose-500">{errors.answer.message}</p>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Adding...' : 'Add Flashcard'}
              </Button>
            </form>
          </Card>
        </div>
      </div>

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold">Card Library & Revision History</h2>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Filter cards..."
              value={librarySearch}
              onChange={(e) => setLibrarySearch(e.target.value)}
            />
          </div>
        </div>
        {filteredCards.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No flashcards found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800">
                  <th className="py-2.5 pr-4">Question</th>
                  <th className="py-2.5 pr-4">Topic</th>
                  <th className="py-2.5 pr-4">Last Rating</th>
                  <th className="py-2.5 pr-4">Next Review</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredCards.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 pr-4 font-medium">{c.question}</td>
                    <td className="py-2.5 pr-4 text-xs text-slate-500">{c.topic}</td>
                    <td className="py-2.5 pr-4 text-xs capitalize text-slate-500">
                      {c.lastRating || 'new'} ({c.reviewCount})
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-slate-500 tabular-nums">
                      {c.nextReview}
                    </td>
                    <td className="py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Delete flashcard"
                        onClick={() => removeDocItem(userDoc.uid, 'flashcards', c.id)}
                      >
                        <Trash2 className="h-4 w-4 text-rose-500" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
