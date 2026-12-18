import React, {useEffect, useMemo, useState} from 'react';
import {ArrowRight, CalendarSync, Check, Sparkles, X} from 'lucide-react';
import {applyCatchUpReschedule} from '@/lib/firebase/firestore';
import {cn} from '@/lib/utils';
import {CatchUpPlan, DailyProgress, RoadmapDay} from '@/types';
import {Button, Card, StatusLabel} from '@/components/ui/primitives';

export function SmartCatchUpModal({
  uid,
  startDate,
  trackName,
  currentDay,
  dailyFocusMinutes,
  roadmap,
  progressMap,
  onClose,
}: {
  uid: string;
  startDate: string;
  trackName: string;
  currentDay: number;
  dailyFocusMinutes: number;
  roadmap: RoadmapDay[];
  progressMap: Record<number, DailyProgress>;
  onClose: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<CatchUpPlan | null>(null);

  const analysis = useMemo(() => {
    const missedDays: Array<{dayNumber: number; topic: string}> = [];
    const partialDays: Array<{dayNumber: number; topic: string}> = [];
    const lowQuizDays: Array<{dayNumber: number; topic: string; quizScore: number}> = [];

    for (let d = 1; d <= currentDay; d++) {
      const p = progressMap[d];
      const topic = p?.customTopic || roadmap[d - 1]?.topic || `Day ${d}`;
      if (!p || p.status === 'missed' || (d < currentDay && p.status === 'pending')) {
        missedDays.push({dayNumber: d, topic});
      } else if (p.status === 'partial') {
        partialDays.push({dayNumber: d, topic});
      }
      if (typeof p?.quizScore === 'number' && p.quizScore < 75) {
        lowQuizDays.push({dayNumber: d, topic, quizScore: p.quizScore});
      }
    }

    const remainingDays = roadmap
      .filter((r) => r.dayNumber >= currentDay && progressMap[r.dayNumber]?.status !== 'done')
      .slice(0, 14)
      .map((r) => ({
        dayNumber: r.dayNumber,
        topic: progressMap[r.dayNumber]?.customTopic || r.topic,
        type: r.type,
      }));

    return {missedDays, partialDays, lowQuizDays, remainingDays};
  }, [currentDay, progressMap, roadmap]);

  const generatePlan = async () => {
    setLoading(true);
    setError('');
    setApplied(false);
    try {
      const res = await fetch('/api/roadmap/reschedule', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          track: trackName,
          currentDay,
          dailyFocusMinutes,
          missedDays: analysis.missedDays,
          partialDays: analysis.partialDays,
          lowQuizDays: analysis.lowQuizDays,
          remainingDays: analysis.remainingDays,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate catch-up schedule.');
      }
      setPlan(data.plan as CatchUpPlan);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to build catch-up plan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (analysis.remainingDays.length > 0) {
      void generatePlan();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleApply = async () => {
    if (!plan?.assignments?.length) return;
    setApplying(true);
    setError('');
    try {
      await applyCatchUpReschedule(uid, startDate, plan.assignments, progressMap);
      setApplied(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to apply catch-up plan.');
    } finally {
      setApplying(false);
    }
  };

  const priorityTone = (p: string) => {
    if (p === 'critical') return 'danger' as const;
    if (p === 'review') return 'warning' as const;
    return 'info' as const;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#080d1c]/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Smart Catch-Up and Auto-Rescheduler"
    >
      <Card
        glow
        className="animate-modal-reveal flex max-h-[90vh] w-full max-w-3xl flex-col gap-4 overflow-hidden p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-[#26344D]">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#0EA5E9] dark:text-[#22D3EE]">
              <CalendarSync className="h-4 w-4" /> Smart Catch-Up &amp; Auto-Rescheduler
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-slate-900 dark:text-[#F8FAFC]">
              Rebalance Your Upcoming 90-Day Schedule
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close catch-up planner"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-[#14223D]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Snapshot Row */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-[#26344D] dark:bg-[#0B1530]/75">
            <p className="font-mono text-lg font-bold text-rose-500 tabular-nums">
              {analysis.missedDays.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">Missed / Unlogged Days</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-[#26344D] dark:bg-[#0B1530]/75">
            <p className="font-mono text-lg font-bold text-amber-500 tabular-nums">
              {analysis.partialDays.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">Partial Days</p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-[#26344D] dark:bg-[#0B1530]/75">
            <p className="font-mono text-lg font-bold text-[#0EA5E9] tabular-nums dark:text-[#22D3EE]">
              {analysis.lowQuizDays.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-[#94A3B8]">Quizzes &lt;75% to Review</p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-400">
            {error}
          </div>
        )}

        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {loading ? (
            <div className="rounded-xl border border-slate-200/80 p-8 text-center text-sm text-slate-500 dark:border-slate-800">
              <Sparkles className="mx-auto mb-2 h-6 w-6 animate-spin text-electric-500" />
              Prioritizing missed fundamentals and weak quiz areas into your upcoming days...
            </div>
          ) : plan ? (
            <>
              <div className="rounded-xl border border-electric-500/25 bg-electric-500/5 p-3.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                <p className="mb-1 font-semibold text-electric-600 dark:text-sky-400">
                  Rebalance Strategy
                </p>
                {plan.strategySummary}
              </div>

              <div className="space-y-2">
                {plan.assignments.map((item) => (
                  <div
                    key={item.dayNumber}
                    className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-electric-500 tabular-nums">
                        Day {item.dayNumber}
                      </span>
                      <StatusLabel tone={priorityTone(item.priority)} className="capitalize">
                        {item.priority}
                      </StatusLabel>
                    </div>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-slate-400 line-through">{item.originalTopic}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-electric-500" />
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {item.updatedTopic}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{item.focusReason}</p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <p className="py-6 text-center text-xs text-slate-500">
              No upcoming incomplete days available to reschedule.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
          <Button
            size="sm"
            variant="outline"
            disabled={loading || analysis.remainingDays.length === 0}
            onClick={generatePlan}
          >
            <Sparkles className="h-3.5 w-3.5" /> Regenerate
          </Button>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="ghost" onClick={onClose}>
              Close
            </Button>
            {plan && plan.assignments.length > 0 && (
              <Button
                size="sm"
                disabled={applying || applied}
                onClick={handleApply}
                className={cn(applied && 'bg-emerald-600 hover:bg-emerald-700')}
              >
                {applied ? (
                  <>
                    <Check className="h-4 w-4" /> Plan Applied to Roadmap
                  </>
                ) : applying ? (
                  'Applying...'
                ) : (
                  '1-Click Apply Catch-Up Plan'
                )}
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
