import React from 'react';
import {Award, CheckCircle2, Flame, Medal, Printer, Rocket, Star, Target, Trophy, Zap} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {getTrackDefinition} from '@/data/roadmaps';
import {computeBadges, computeWeeklyChallenges, LEVELS} from '@/lib/calculations';
import {getTodayISO} from '@/lib/utils';
import {StreakFreezeCard} from '@/components/streak/StreakFreezeCard';
import {
  AnimatedCounter,
  StaggerGroup,
  StaggerItem,
} from '@/components/ui/motion';
import {Badge3D, ProgressRing3D, Tilt3DCard, XpBadge3D} from '@/components/ui/spatial3d';
import {Button, Card, ProgressBar, StatusLabel} from '@/components/ui/primitives';

const BADGE_VISUALS: Array<{
  variant: 'gold' | 'cyan' | 'emerald' | 'violet';
  tone: 'amber' | 'cyan' | 'emerald' | 'violet';
  icon: React.ElementType;
}> = [
  {variant: 'cyan', tone: 'cyan', icon: Rocket},
  {variant: 'gold', tone: 'amber', icon: Flame},
  {variant: 'emerald', tone: 'emerald', icon: Target},
  {variant: 'violet', tone: 'violet', icon: Trophy},
  {variant: 'gold', tone: 'amber', icon: Star},
  {variant: 'cyan', tone: 'cyan', icon: Zap},
  {variant: 'emerald', tone: 'emerald', icon: CheckCircle2},
  {variant: 'violet', tone: 'violet', icon: Medal},
];

export function AchievementsPage() {
  const {userDoc, stats, flashcards} = useApp();
  if (!userDoc || !stats) return null;

  const badges = computeBadges(stats);
  const dueCardsCount = flashcards.filter((c) => c.nextReview <= getTodayISO()).length;
  const challenges = computeWeeklyChallenges(stats, dueCardsCount, flashcards.length);
  const track = getTrackDefinition(userDoc.learningTrack);
  const certificateUnlocked = stats.doneDays >= 75;
  const certProgressPct = Math.min(100, Math.round((stats.doneDays / 75) * 100));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-3.5">
          <XpBadge3D className="h-12 w-12" />
          <div>
            <h1 className="font-display text-2xl font-bold">
              <span className="text-gradient-futuristic">Gamification & Milestones</span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
              Earn XP from completed days, topic quizzes, Pomodoro focus blocks, and shipped projects.
            </p>
          </div>
        </div>
        <StatusLabel tone="info" className="text-sm tabular-nums">
          Level {stats.levelInfo.level}: {stats.levelInfo.name} ·{' '}
          <AnimatedCounter value={stats.totalXp} suffix=" XP" /> ({stats.availableXp} spendable)
        </StatusLabel>
      </div>

      {/* Streak Freeze Inventory & Shop */}
      <div className="print:hidden">
        <StreakFreezeCard />
      </div>

      {/* Level Ladder */}
      <Card className="holo-glass space-y-3 print:hidden">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base font-bold">Level Progression</h2>
          <span className="font-mono text-xs text-slate-500 dark:text-[#94A3B8] tabular-nums">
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
                className={`rounded-xl border p-2.5 text-xs transition-all ${
                  reached
                    ? 'border-[#22D3EE]/50 bg-gradient-to-br from-[#0EA5E9]/18 to-[#8B5CF6]/12 text-[#0284C7] shadow-[0_8px_18px_-10px_rgba(34,211,238,0.5)] dark:text-[#67E8F9]'
                    : 'border-slate-200 text-slate-400 dark:border-[#26344D]/80'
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
      <Card className="holo-glass space-y-3 print:hidden">
        <h2 className="font-display text-base font-bold">Weekly Challenges</h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {challenges.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200/80 bg-white/40 p-4 transition-all hover:border-[#22D3EE]/50 dark:border-[#26344D] dark:bg-[#0B1530]/60"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#2563EB] dark:text-[#22D3EE]">+{c.rewardXp} XP</span>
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

      {/* 3D Metallic Rotating Achievement Badges */}
      <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 print:hidden">
        {badges.map((b, idx) => {
          const visual = BADGE_VISUALS[idx % BADGE_VISUALS.length];
          return (
            <StaggerItem key={b.id}>
              <Tilt3DCard
                tone={b.unlocked ? visual.tone : 'blue'}
                glowAlways={b.unlocked}
                className="group"
                contentClassName="flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <Badge3D
                    unlocked={b.unlocked}
                    variant={visual.variant}
                    icon={visual.icon}
                    size="md"
                  />
                  <span className="font-mono text-xs font-semibold text-slate-400 tabular-nums">
                    {b.progress} / {b.target}
                  </span>
                </div>
                <div className={b.unlocked ? '' : 'opacity-80'}>
                  <h3 className="font-display text-base font-bold">{b.title}</h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-[#94A3B8]">{b.description}</p>
                </div>
                <ProgressBar value={(b.progress / b.target) * 100} />
              </Tilt3DCard>
            </StaggerItem>
          );
        })}
      </StaggerGroup>

      {/* Holographic Completion Certificate with 3D Progress Ring */}
      <Card className="hero-mesh-3d border border-[#22D3EE]/35 p-8 text-center text-white">
        <div className="relative z-10 flex flex-col items-center justify-center gap-4">
          <ProgressRing3D
            value={certProgressPct}
            size={104}
            strokeWidth={7}
            gradientId="cert-progress-ring-3d"
          >
            <Award className="h-9 w-9 text-amber-300 drop-shadow-[0_0_12px_rgba(251,191,36,0.65)]" />
          </ProgressRing3D>
          <p className="text-xs font-semibold tracking-widest text-[#67E8F9] uppercase">
            Certificate of Completion
          </p>
          <h2 className="font-display text-3xl font-extrabold">{userDoc.name}</h2>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-slate-200">
            Successfully completed the 90-Day Learning Command Center curriculum in{' '}
            <strong className="text-white">{track.name}</strong> with{' '}
            <span className="font-mono tabular-nums">{stats.totalXp}</span> XP and{' '}
            <span className="font-mono tabular-nums">
              {(stats.totalFocusMinutes / 60).toFixed(1)}
            </span>{' '}
            hours of focused deep work.
          </p>
          <div className="mt-2 print:hidden">
            {certificateUnlocked ? (
              <Button
                onClick={() => window.print()}
                className="bg-white from-white via-white to-slate-100 text-[#080d1c] hover:bg-slate-100"
              >
                <Printer className="h-4 w-4" /> Print Certificate
              </Button>
            ) : (
              <p className="text-xs text-slate-300 tabular-nums">
                Complete 75 full days to unlock your printable certificate ({stats.doneDays}/75).
              </p>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}

