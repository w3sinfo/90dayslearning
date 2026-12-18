import React, {useState} from 'react';
import {Gift, ShieldCheck, Snowflake, Sparkles, Zap} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {
  activateStreakFreeze,
  claimMilestoneFreeze,
  redeemFreezeWithXp,
} from '@/lib/firebase/firestore';
import {addDaysISO, cn} from '@/lib/utils';
import {Button, Card, ProgressBar, StatusLabel} from '@/components/ui/primitives';

const FREEZE_XP_COST = 150;
const MAX_FREEZES = 10;

interface StreakFreezeCardProps {
  targetDay?: number;
  compact?: boolean;
}

export function StreakFreezeCard({targetDay, compact = false}: StreakFreezeCardProps) {
  const {userDoc, stats, progressMap} = useApp();
  const [busyAction, setBusyAction] = useState<'activate' | 'claim' | 'redeem' | 'missed' | null>(null);
  const [feedback, setFeedback] = useState<{tone: 'success' | 'error'; text: string} | null>(null);

  if (!userDoc || !stats) return null;

  const activeDay = targetDay ?? stats.currentDay;
  const activeEntry = progressMap[activeDay];
  const activeDate = addDaysISO(userDoc.startDate, activeDay - 1);

  const isAlreadyCompleted =
    activeEntry?.status === 'done' || activeEntry?.status === 'partial';
  const isAlreadyFrozen = Boolean(activeEntry?.streakFrozen);
  const canFreezeTargetDay =
    activeDay <= stats.currentDay && !isAlreadyCompleted && !isAlreadyFrozen;

  // Find most recent past unprotected missed/pending day before today
  let recentMissedDay: number | null = null;
  for (let d = stats.currentDay - 1; d >= 1; d--) {
    const entry = progressMap[d];
    const completed = entry?.status === 'done' || entry?.status === 'partial';
    if (!completed && !entry?.streakFrozen) {
      recentMissedDay = d;
      break;
    }
  }

  const streakTowardNextFreeze = stats.longestStreak % 7;
  const claimedMilestones = userDoc.claimedFreezeMilestones ?? 0;

  const handleActivateFreeze = async (dayToFreeze: number, source: 'activate' | 'missed') => {
    if (stats.streakFreezes <= 0) return;
    setBusyAction(source);
    setFeedback(null);
    try {
      await activateStreakFreeze(
        userDoc.uid,
        dayToFreeze,
        addDaysISO(userDoc.startDate, dayToFreeze - 1),
        stats.streakFreezes,
        progressMap[dayToFreeze],
      );
      setFeedback({
        tone: 'success',
        text: `Day ${dayToFreeze} is now protected by a Streak Freeze.`,
      });
    } catch (err: unknown) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not activate Streak Freeze.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleClaimMilestone = async () => {
    if (stats.unclaimedMilestoneFreezes <= 0 || stats.streakFreezes >= MAX_FREEZES) return;
    setBusyAction('claim');
    setFeedback(null);
    try {
      await claimMilestoneFreeze(
        userDoc.uid,
        stats.streakFreezes,
        claimedMilestones + 1,
      );
      setFeedback({
        tone: 'success',
        text: 'Claimed +1 earned Milestone Streak Freeze!',
      });
    } catch (err: unknown) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not claim Streak Freeze.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRedeemXp = async () => {
    if (stats.availableXp < FREEZE_XP_COST || stats.streakFreezes >= MAX_FREEZES) return;
    setBusyAction('redeem');
    setFeedback(null);
    try {
      const nextXpSpent = (userDoc.xpSpent ?? 0) + FREEZE_XP_COST;
      await redeemFreezeWithXp(userDoc.uid, stats.streakFreezes, nextXpSpent);
      setFeedback({
        tone: 'success',
        text: `Redeemed ${FREEZE_XP_COST} XP for +1 Streak Freeze.`,
      });
    } catch (err: unknown) {
      setFeedback({
        tone: 'error',
        text: err instanceof Error ? err.message : 'Could not redeem XP for Streak Freeze.',
      });
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <Card interactive className="holo-glass space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-cyan-400/35 bg-gradient-to-br from-[#0EA5E9]/28 to-[#22D3EE]/18 p-2.5 text-[#0284C7] shadow-[0_8px_20px_-6px_rgba(34,211,238,0.45)] dark:text-[#67E8F9]">
            <Snowflake className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
              Streak Freeze Inventory
            </p>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-xl font-bold tabular-nums">
                {stats.streakFreezes} / {MAX_FREEZES}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                {stats.frozenDays} {stats.frozenDays === 1 ? 'day' : 'days'} shielded
              </span>
            </div>
          </div>
        </div>

        <StatusLabel tone={stats.streakFreezes > 0 ? 'info' : 'neutral'}>
          <ShieldCheck className="h-3.5 w-3.5" />
          {stats.streakFreezes > 0 ? 'Protection Ready' : 'Empty'}
        </StatusLabel>
      </div>

      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
        Activate a Streak Freeze on busy or missed days to keep your learning streak unbroken without losing momentum.
      </p>

      {/* Milestone Progress */}
      <div className="space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-[#26344D] dark:bg-[#0B1530]/70">
        <div className="flex items-center justify-between text-xs tabular-nums">
          <span className="font-medium text-slate-600 dark:text-slate-300">
            7-Day Streak Milestone Reward
          </span>
          <span className="font-mono text-slate-500">
            {stats.unclaimedMilestoneFreezes > 0
              ? `${stats.unclaimedMilestoneFreezes} ready to claim`
              : `${streakTowardNextFreeze}/7 days`}
          </span>
        </div>
        <ProgressBar
          value={
            stats.unclaimedMilestoneFreezes > 0
              ? 100
              : Math.round((streakTowardNextFreeze / 7) * 100)
          }
        />
      </div>

      {/* Activation Status for Target Day */}
      <div className={cn('grid gap-2', compact ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2')}>
        {isAlreadyFrozen ? (
          <div className="flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-500/35 bg-sky-500/8 px-3 text-xs font-semibold text-sky-700 dark:text-sky-300">
            <Snowflake className="h-4 w-4 shrink-0" />
            <span>Day {activeDay} ({activeDate}) is protected</span>
          </div>
        ) : isAlreadyCompleted ? (
          <div className="flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 px-3 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>Day {activeDay} completed — streak intact</span>
          </div>
        ) : (
          <Button
            size="sm"
            variant="primary"
            disabled={!canFreezeTargetDay || stats.streakFreezes <= 0 || busyAction !== null}
            onClick={() => handleActivateFreeze(activeDay, 'activate')}
          >
            <Snowflake className="h-4 w-4" />
            {busyAction === 'activate'
              ? 'Activating...'
              : `Freeze Day ${activeDay}`}
          </Button>
        )}

        {recentMissedDay !== null && recentMissedDay !== activeDay && (
          <Button
            size="sm"
            variant="outline"
            disabled={stats.streakFreezes <= 0 || busyAction !== null}
            onClick={() => handleActivateFreeze(recentMissedDay, 'missed')}
          >
            <ShieldCheck className="h-4 w-4 text-sky-500" />
            {busyAction === 'missed'
              ? 'Protecting...'
              : `Shield Missed Day ${recentMissedDay}`}
          </Button>
        )}
      </div>

      {/* Earn Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        {stats.unclaimedMilestoneFreezes > 0 ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={stats.streakFreezes >= MAX_FREEZES || busyAction !== null}
            onClick={handleClaimMilestone}
          >
            <Gift className="h-4 w-4 text-amber-500" />
            {busyAction === 'claim' ? 'Claiming...' : 'Claim +1 Earned Freeze'}
          </Button>
        ) : (
          <span className="flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
            <Sparkles className="h-3.5 w-3.5 text-amber-500" />
            Spendable XP: {stats.availableXp} XP
          </span>
        )}

        <Button
          size="sm"
          variant="outline"
          disabled={
            stats.availableXp < FREEZE_XP_COST ||
            stats.streakFreezes >= MAX_FREEZES ||
            busyAction !== null
          }
          onClick={handleRedeemXp}
        >
          <Zap className="h-3.5 w-3.5 text-electric-500" />
          {busyAction === 'redeem' ? 'Redeeming...' : `Redeem ${FREEZE_XP_COST} XP`}
        </Button>
      </div>

      {feedback && (
        <p
          className={cn(
            'text-xs font-medium',
            feedback.tone === 'success'
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-500',
          )}
        >
          {feedback.text}
        </p>
      )}
    </Card>
  );
}
