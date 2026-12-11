import React from 'react';
import {Award, CheckCircle2, Lock, Printer} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {getTrackDefinition} from '@/data/roadmaps';
import {computeBadges, computeWeeklyChallenges, LEVELS} from '@/lib/calculations';
import {getTodayISO} from '@/lib/utils';
import {StreakFreezeCard} from '@/components/streak/StreakFreezeCard';
import {Button, Card, ProgressBar, StatusLabel} from '@/components/ui/primitives';

export function AchievementsPage() {
  const {userDoc, stats, flashcards} = useApp();
  if (!userDoc || !stats) return null;

  const badges = computeBadges(stats);
  const dueCardsCount = flashcards.filter((c) => c.nextReview <= getTodayISO()).length;
  const challenges = computeWeeklyChallenges(stats, dueCardsCount, flashcards.length);
  const track = getTrackDefinition(userDoc.learningTrack);
  const certificateUnlocked = stats.doneDays >= 75;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-2xl font-bold">Gamification & Milestones</h1>
          <p className="text-sm text-slate-500">
            Earn XP from completed days, topic quizzes, Pomodoro focus blocks, and shipped projects.
          </p>
        </div>
        <StatusLabel tone="info" className="text-sm tabular-nums">
          Level {stats.levelInfo.level}: {stats.levelInfo.name} · {stats.totalXp} XP ({stats.availableXp} spendable)
        </StatusLabel>
      </div>

      {/* Streak Freeze Inventory & Shop */}
      <div className="print:hidden">
        <StreakFreezeCard />
      </div>

      {/* Level Ladder */}
      <Card className="space-y-3 print:hidden">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Level Progression</h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {stats.levelInfo.nextMinXp
              ? `${stats.totalXp} / ${stats.levelInfo.nextMinXp} XP`
              : 'Max Level Reached'}
          </span>
        </div>
        <ProgressBar value={stats.levelInfo.progressPct} />
        <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4 lg:grid-cols-7">
          {LEVELS.map((l) => {
            const reached = stats.totalXp >= l.minXp;
            return (
              <div
                key={l.level}
                className={`rounded-xl border p-2.5 text-xs ${
                  reached
                    ? 'border-emerald-500/40 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-400 dark:border-slate-800'
                }`}
              >
                <p className="font-semibold">
                  Lv {l.level} · {l.name}
                </p>
                <p className="font-mono tabular-nums">{l.minXp} XP</p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Weekly Challenges */}
      <Card className="space-y-3 print:hidden">
        <h2 className="font-display text-base font-bold">Weekly Challenges</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {challenges.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-electric-500">+{c.rewardXp} XP</span>
                <span className="font-mono text-slate-500 tabular-nums">
                  {c.progress}/{c.target}
                </span>
              </div>
              <p className="mt-1.5 text-sm font-medium">{c.title}</p>
              <ProgressBar value={(c.progress / c.target) * 100} className="mt-3" />
            </div>
          ))}
        </div>
      </Card>

      {/* Achievement Badges */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        {badges.map((b) => (
          <Card key={b.id} className={b.unlocked ? 'border-emerald-500/40' : 'opacity-75'}>
            <div className="mb-2 flex items-center justify-between">
              {b.unlocked ? (
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              ) : (
                <Lock className="h-4 w-4 text-slate-400" />
              )}
              <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                {b.progress} / {b.target}
              </span>
            </div>
            <h3 className="font-display text-base font-bold">{b.title}</h3>
            <p className="mb-3 text-xs text-slate-500">{b.description}</p>
            <ProgressBar value={(b.progress / b.target) * 100} />
          </Card>
        ))}
      </div>

      {/* Completion Certificate */}
      <Card className="border-2 border-electric-500/30 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 p-8 text-center text-white">
        <Award className="mx-auto h-12 w-12 text-amber-400" />
        <p className="mt-3 text-xs font-semibold tracking-widest text-sky-300 uppercase">
          Certificate of Completion
        </p>
        <h2 className="mt-2 font-display text-3xl font-extrabold">{userDoc.name}</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-slate-200">
          Successfully completed the 90-Day Learning Command Center curriculum in{' '}
          <strong className="text-white">{track.name}</strong> with{' '}
          <span className="font-mono tabular-nums">{stats.totalXp}</span> XP and{' '}
          <span className="font-mono tabular-nums">
            {(stats.totalFocusMinutes / 60).toFixed(1)}
          </span>{' '}
          hours of focused deep work.
        </p>
        <div className="mt-5 print:hidden">
          {certificateUnlocked ? (
            <Button
              onClick={() => window.print()}
              className="bg-white text-navy-950 hover:bg-slate-100"
            >
              <Printer className="h-4 w-4" /> Print Certificate
            </Button>
          ) : (
            <p className="text-xs text-slate-300 tabular-nums">
              Complete 75 full days to unlock your printable certificate ({stats.doneDays}/75).
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}
