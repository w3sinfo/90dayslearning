import React, {useEffect, useMemo, useState} from 'react';
import {
  CheckCircle2,
  ChevronRight,
  GraduationCap,
  RotateCcw,
  Sparkles,
  XCircle,
  Zap,
} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {calculateQuizXp, getDailyQuizQuestions} from '@/data/quizzes';
import {upsertDailyProgress} from '@/lib/firebase/firestore';
import {cn, getTodayISO} from '@/lib/utils';
import {DailyProgress, QuizQuestion, TrackId} from '@/types';
import {CelebrationBurst} from '@/components/ui/motion';
import {Button, Card, ProgressBar, StatusLabel} from '@/components/ui/primitives';

interface DailyKnowledgeQuizProps {
  dayNumber: number;
  week: number;
  topic: string;
  weeklyGoal?: string;
  trackId: TrackId;
  trackName: string;
  dayDate: string;
  existingEntry?: DailyProgress;
  compact?: boolean;
}

export function DailyKnowledgeQuiz({
  dayNumber,
  week,
  topic,
  weeklyGoal,
  trackId,
  trackName,
  dayDate,
  existingEntry,
  compact = false,
}: DailyKnowledgeQuizProps) {
  const {userDoc} = useApp();

  const curatedQuestions = useMemo(
    () => getDailyQuizQuestions(trackId, dayNumber, week, topic),
    [trackId, dayNumber, week, topic],
  );

  const [questions, setQuestions] = useState<QuizQuestion[]>(curatedQuestions);
  const [activeIndex, setActiveIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [isAiSet, setIsAiSet] = useState(false);
  const [perfectBurstKey, setPerfectBurstKey] = useState(0);

  useEffect(() => {
    setQuestions(curatedQuestions);
    setActiveIndex(0);
    setAnswers({});
    setSubmitted(false);
    setSaveError('');
    setAiError('');
    setIsAiSet(false);
  }, [curatedQuestions]);

  if (!userDoc) return null;

  const answeredCount = questions.filter((q) => typeof answers[q.id] === 'number').length;
  const allAnswered = answeredCount === questions.length && questions.length > 0;
  const currentQ = questions[activeIndex];

  const correctCount = questions.reduce(
    (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
    0,
  );
  const scorePct =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const attemptXp = calculateQuizXp(scorePct);

  const handleSelectOption = (questionId: string, optionIdx: number) => {
    if (submitted) return;
    setAnswers((prev) => ({...prev, [questionId]: optionIdx}));
  };

  const handleSubmitQuiz = async () => {
    if (!allAnswered || saving) return;
    setSubmitted(true);
    if (scorePct === 100) {
      setPerfectBurstKey(Date.now());
    }
    setSaving(true);
    setSaveError('');
    try {
      const bestScore = Math.max(existingEntry?.quizScore ?? 0, scorePct);
      const bestXp = Math.max(existingEntry?.quizXpEarned ?? 0, attemptXp);
      await upsertDailyProgress(
        userDoc.uid,
        dayNumber,
        dayDate,
        {
          quizScore: bestScore,
          quizXpEarned: bestXp,
          quizCompletedAt: getTodayISO(),
        },
        existingEntry,
      );
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save quiz score.');
    } finally {
      setSaving(false);
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setActiveIndex(0);
    setSubmitted(false);
    setSaveError('');
  };

  const handleGenerateAiQuiz = async () => {
    setGeneratingAi(true);
    setAiError('');
    try {
      const res = await fetch('/api/quiz', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          track: trackName,
          dayNumber,
          topic,
          weeklyGoal,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || 'Could not generate AI questions.');
      } else if (Array.isArray(data.questions) && data.questions.length > 0) {
        setQuestions(data.questions);
        setAnswers({});
        setActiveIndex(0);
        setSubmitted(false);
        setIsAiSet(true);
      }
    } catch {
      setAiError('Network error while generating AI quiz.');
    } finally {
      setGeneratingAi(false);
    }
  };

  return (
    <Card className="relative space-y-4">
      <CelebrationBurst triggerKey={perfectBurstKey} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium text-[#0EA5E9] dark:text-[#22D3EE]">
            <GraduationCap className="h-4 w-4 shrink-0" />
            <span>
              Day {dayNumber} Knowledge Check · {isAiSet ? 'AI Generated' : 'Topic Quiz'}
            </span>
          </div>
          <h2 className="mt-1 truncate font-display text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
            {topic}
          </h2>
          {typeof existingEntry?.quizScore === 'number' &&
          (existingEntry.quizCompletedAt || (existingEntry.quizXpEarned ?? 0) > 0) ? (
            <p className="mt-0.5 text-xs text-emerald-600 tabular-nums dark:text-emerald-400">
              Best recorded: {existingEntry.quizScore}% · +{existingEntry.quizXpEarned ?? 0} XP earned
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">
              Score 80%+ to earn +40 XP · 60%+ earns +25 XP
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleGenerateAiQuiz}
            disabled={generatingAi}
          >
            <Sparkles className="h-3.5 w-3.5 text-[#0EA5E9] dark:text-[#22D3EE]" />
            {generatingAi ? 'Generating...' : 'Fresh AI Quiz'}
          </Button>
        </div>
      </div>

      {aiError && <p className="text-xs text-rose-500">{aiError}</p>}
      {saveError && <p className="text-xs text-rose-500">{saveError}</p>}

      {!submitted && currentQ ? (
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-[#94A3B8]">
              <span>
                Question {activeIndex + 1} of {questions.length}
              </span>
              <span>
                {answeredCount}/{questions.length} answered
              </span>
            </div>
            <ProgressBar value={(answeredCount / Math.max(1, questions.length)) * 100} />
          </div>

          {/* Question Stepper */}
          <div className="flex flex-wrap gap-1.5">
            {questions.map((q, idx) => {
              const isAnswered = typeof answers[q.id] === 'number';
              const isCurrent = idx === activeIndex;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={cn(
                    'min-h-[36px] min-w-[40px] rounded-lg border px-2.5 font-mono text-xs font-semibold tabular-nums transition-all',
                    isCurrent
                      ? 'border-[#0EA5E9] bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white shadow-[0_0_12px_-3px_rgba(14,165,233,0.6)]'
                      : isAnswered
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-500 hover:border-[#0EA5E9]/50 dark:border-[#26344D] dark:text-[#94A3B8]',
                  )}
                >
                  Q{idx + 1}
                </button>
              );
            })}
          </div>

          {/* Active Question */}
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-[#26344D] dark:bg-[#0B1530]/75">
            <p className="text-sm font-semibold leading-relaxed text-slate-900 dark:text-[#F8FAFC]">
              {currentQ.question}
            </p>
            <div className={cn('mt-3 grid gap-2', compact ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2')}>
              {currentQ.options.map((opt, oIdx) => {
                const selected = answers[currentQ.id] === oIdx;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => handleSelectOption(currentQ.id, oIdx)}
                    className={cn(
                      'flex min-h-[44px] items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs leading-relaxed transition-all',
                      selected
                        ? 'border-[#22D3EE]/80 bg-[#0EA5E9]/12 font-medium text-slate-900 shadow-[0_0_14px_-6px_rgba(34,211,238,0.55)] dark:text-[#F8FAFC]'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-[#0EA5E9]/60 dark:border-[#26344D] dark:bg-[#101A30] dark:text-slate-300 dark:hover:bg-[#14223D]',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] font-bold',
                        selected
                          ? 'border-[#22D3EE] bg-gradient-to-br from-[#2563EB] to-[#0EA5E9] text-white'
                          : 'border-slate-300 text-slate-500 dark:border-[#26344D] dark:text-[#94A3B8]',
                      )}
                    >
                      {String.fromCharCode(65 + oIdx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={activeIndex === 0}
                onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
              >
                Previous
              </Button>
              {activeIndex < questions.length - 1 && (
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setActiveIndex((i) => Math.min(questions.length - 1, i + 1))}
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>

            <Button
              size="sm"
              onClick={handleSubmitQuiz}
              disabled={!allAnswered || saving}
            >
              <Zap className="h-3.5 w-3.5" />
              {saving ? 'Scoring...' : `Submit Check (${answeredCount}/${questions.length})`}
            </Button>
          </div>
        </div>
      ) : (
        /* Instant Scoring Breakdown */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
            <div>
              <p className="text-xs font-medium text-slate-500">Instant Score</p>
              <div className="mt-0.5 flex items-baseline gap-2.5">
                <span className="font-display text-3xl font-extrabold tabular-nums">
                  {scorePct}%
                </span>
                <span className="text-xs text-slate-500 tabular-nums">
                  {correctCount} of {questions.length} correct
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <StatusLabel tone={scorePct >= 60 ? 'success' : 'warning'} className="text-sm tabular-nums">
                <Zap className="h-4 w-4" /> +{attemptXp} XP {saving ? '(saving...)' : 'recorded'}
              </StatusLabel>
              <Button size="sm" variant="outline" onClick={handleRetake}>
                <RotateCcw className="h-3.5 w-3.5" /> Retake
              </Button>
            </div>
          </div>

          <div className="space-y-2.5">
            {questions.map((q, idx) => {
              const userChoice = answers[q.id];
              const isCorrect = userChoice === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className={cn(
                    'rounded-xl border p-3.5 text-xs',
                    isCorrect
                      ? 'border-emerald-500/35 bg-emerald-500/5'
                      : 'border-rose-500/35 bg-rose-500/5',
                  )}
                >
                  <div className="flex items-start gap-2">
                    {isCorrect ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                    )}
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        Q{idx + 1}. {q.question}
                      </p>
                      {!isCorrect && typeof userChoice === 'number' && (
                        <p className="text-rose-600 dark:text-rose-400">
                          Your answer: {q.options[userChoice]}
                        </p>
                      )}
                      <p className="font-medium text-emerald-700 dark:text-emerald-400">
                        Correct answer: {q.options[q.correctIndex]}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">{q.explanation}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}
