import React, {lazy, Suspense, useState} from 'react';
import {motion} from 'motion/react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Layers,
  Send,
  Trophy,
} from 'lucide-react';
import {useApp, useTrackRoadmap} from '@/context/AuthContext';
import {getTrackDefinition, TRACKS} from '@/data/roadmaps';
import {getDailyMotivation, getLearningRecommendations} from '@/lib/calculations';
import {switchLearningTrack, upsertDailyProgress} from '@/lib/firebase/firestore';
import {t} from '@/lib/i18n';
import {addDaysISO, cn, getTodayISO} from '@/lib/utils';
import {TrackId} from '@/types';
import {WeeklyPerformanceChart, XpGrowthAreaChart} from '@/components/charts/DashboardCharts';
import {NavRoute} from '@/components/layout/AppShell';
import {DailyKnowledgeQuiz} from '@/components/quiz/DailyKnowledgeQuiz';
import {StreakFreezeCard} from '@/components/streak/StreakFreezeCard';
import {
  AnimatedCounter,
  FLUID_EASE,
  RevealSection,
  StaggerGroup,
  StaggerItem,
} from '@/components/ui/motion';
import {
  Flame3D,
  ProgressRing3D,
  SceneErrorBoundary,
  Tilt3DCard,
  XpBadge3D,
} from '@/components/ui/spatial3d';
import {Button, Card, Input, ProgressBar, StatusLabel} from '@/components/ui/primitives';

const HeroCommandScene = lazy(() => import('@/components/three/HeroCommandScene'));

export function DashboardPage({onNavigate}: {onNavigate: (route: NavRoute) => void}) {
  const {userDoc, stats, progressMap, flashcards, focusSessions} = useApp();
  const roadmap = useTrackRoadmap();
  const [mentorQuestion, setMentorQuestion] = useState('');
  const [mentorReply, setMentorReply] = useState('');
  const [mentorError, setMentorError] = useState('');
  const [askingMentor, setAskingMentor] = useState(false);
  const [switchingCourse, setSwitchingCourse] = useState(false);

  if (!userDoc || !stats) return null;

  const lang = userDoc.language;
  const track = getTrackDefinition(userDoc.learningTrack);
  const todayPlan = roadmap[stats.currentDay - 1];
  const todayProgress = progressMap[stats.currentDay];
  const todayTopic = todayProgress?.customTopic || todayPlan?.topic || '';
  const dueCardsCount = flashcards.filter((c) => c.nextReview <= getTodayISO()).length;
  const upcomingDays = roadmap.slice(stats.currentDay, stats.currentDay + 4);
  const recentSessions = focusSessions.slice(0, 4);
  const recommendations = getLearningRecommendations(stats, dueCardsCount, userDoc);

  const toggleTodayTask = async (task: string) => {
    const existingTasks = todayProgress?.completedTasks || [];
    const exists = existingTasks.includes(task);
    const updated = exists ? existingTasks.filter((tItem) => tItem !== task) : [...existingTasks, task];
    await upsertDailyProgress(
      userDoc.uid,
      stats.currentDay,
      addDaysISO(userDoc.startDate, stats.currentDay - 1),
      {completedTasks: updated},
      todayProgress,
    );
  };

  const askMentor = async (customQ?: string) => {
    setAskingMentor(true);
    setMentorError('');
    try {
      const res = await fetch('/api/mentor', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          track: track.name,
          dayNumber: stats.currentDay,
          topic: todayTopic,
          streak: stats.currentStreak,
          question: customQ || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMentorError(data.error || 'Mentor request failed.');
      } else {
        setMentorReply(data.advice);
        if (customQ) setMentorQuestion('');
      }
    } catch {
      setMentorError('Network error while contacting AI Learning Mentor.');
    } finally {
      setAskingMentor(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Cinematic 3D Command Center Hero */}
      <motion.div
        initial={{opacity: 0, y: 14}}
        animate={{opacity: 1, y: 0}}
        transition={{duration: 0.45, ease: FLUID_EASE}}
      >
        <div className="hero-mesh-3d relative rounded-3xl p-6 text-white sm:p-7">
          {/* Interactive Three.js 3D Learning Environment (laptop, graduation cap, neon rings, particles) */}
          <div className="pointer-events-none absolute inset-y-0 right-0 hidden w-[56%] md:block lg:w-[50%]">
            <SceneErrorBoundary fallback={null}>
              <Suspense fallback={null}>
                <HeroCommandScene className="h-full w-full" />
              </Suspense>
            </SceneErrorBoundary>
          </div>

          {/* Left readability vignette so typography stays razor-sharp */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060b18]/92 via-[#080d1c]/68 to-transparent md:w-[68%]"
          />

          <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-xl space-y-2.5">
              <p className="text-xs font-semibold tracking-wide text-[#7DD3FC]">
                {track.name} · {t('day', lang)} {stats.currentDay} of 90 · {stats.levelInfo.name} (Lv{' '}
                {stats.levelInfo.level})
              </p>
              <h1 className="font-display text-2xl font-extrabold text-balance drop-shadow-[0_6px_24px_rgba(34,211,238,0.22)] sm:text-4xl">
                {t('welcomeBack', lang)},{' '}
                <span className="bg-gradient-to-r from-white via-[#67E8F9] to-[#C084FC] bg-clip-text text-transparent">
                  {userDoc.name}
                </span>
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-slate-200/90">
                “{getDailyMotivation(stats.currentDay)}”
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  onClick={() => onNavigate('tracker')}
                  className="bg-white from-white via-white to-slate-100 text-[#080d1c] shadow-lg shadow-cyan-500/20 hover:bg-slate-100"
                >
                  Log Day {stats.currentDay} Progress <ArrowRight className="h-4 w-4" />
                </Button>
                <div className="inline-flex items-center gap-2 rounded-xl border border-cyan-300/25 bg-[#0B1530]/80 px-3 transition-colors hover:border-[#22D3EE]/60">
                  <span className="text-[11px] font-semibold text-[#7DD3FC]">Course:</span>
                  <select
                    value={userDoc.learningTrack}
                    disabled={switchingCourse}
                    onChange={async (e) => {
                      const nextTrack = e.target.value as TrackId;
                      if (nextTrack === userDoc.learningTrack) return;
                      setSwitchingCourse(true);
                      try {
                        await switchLearningTrack(userDoc.uid, nextTrack, userDoc.startDate);
                      } finally {
                        setSwitchingCourse(false);
                      }
                    }}
                    aria-label="Select active course"
                    className="min-h-[38px] cursor-pointer bg-transparent pr-1 text-xs font-semibold text-white focus:outline-none disabled:opacity-60"
                  >
                    {TRACKS.map((tr) => (
                      <option key={tr.id} value={tr.id} className="bg-[#0B1530] text-white">
                        {tr.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 3D Animated Completion Progress Ring (solid translucent surface over canvas, no backdrop-filter) */}
            <div className="flex shrink-0 items-center gap-5 self-start rounded-2xl border border-cyan-300/25 bg-[#080d1c]/78 px-5 py-4 shadow-[0_14px_38px_-14px_rgba(34,211,238,0.35)] lg:self-auto">
              <ProgressRing3D
                value={stats.completionRate}
                size={108}
                strokeWidth={8}
                gradientId="hero-completion-ring-3d"
              >
                <AnimatedCounter
                  value={stats.completionRate}
                  suffix="%"
                  className="font-display text-2xl font-extrabold text-white"
                />
              </ProgressRing3D>
              <div>
                <p className="text-xs font-semibold text-[#67E8F9]">{t('completion', lang)}</p>
                <p className="mt-1 font-mono text-xs text-slate-200 tabular-nums">
                  {stats.doneDays} done · {stats.partialDays} partial
                </p>
                <p className="mt-0.5 font-mono text-xs text-slate-300/80 tabular-nums">
                  Lv {stats.levelInfo.level} · {stats.levelInfo.progressPct}% to next
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* 4-Column Interactive 3D Floating KPI Cards */}
      <StaggerGroup className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StaggerItem>
          <Tilt3DCard tone="amber" contentClassName="flex flex-col justify-between gap-3">
            <div className="flex items-center gap-4">
              <Flame3D active={stats.currentStreak > 0} />
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('streak', lang)}
                </p>
                <p className="font-display text-2xl font-bold">
                  <AnimatedCounter value={stats.currentStreak} /> days
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Best: {stats.longestStreak} days · {stats.streakFreezes} freeze
              {stats.streakFreezes === 1 ? '' : 's'}
            </p>
          </Tilt3DCard>
        </StaggerItem>

        <StaggerItem>
          <Tilt3DCard tone="cyan" glowAlways contentClassName="flex flex-col justify-between gap-3">
            <div className="flex items-center gap-4">
              <XpBadge3D />
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('totalXp', lang)}
                </p>
                <p className="font-display text-2xl font-bold">
                  <AnimatedCounter value={stats.totalXp} suffix=" XP" />
                </p>
              </div>
            </div>
            <div className="space-y-1">
              <ProgressBar value={stats.levelInfo.progressPct} className="h-1.5" />
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {stats.levelInfo.progressPct}% to next level
              </p>
            </div>
          </Tilt3DCard>
        </StaggerItem>

        <StaggerItem>
          <Tilt3DCard tone="emerald" contentClassName="flex flex-col justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-gradient-to-br from-emerald-500/25 to-teal-500/15 text-emerald-500 shadow-[0_8px_20px_-6px_rgba(16,185,129,0.5)] dark:text-emerald-300">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('focusToday', lang)}
                </p>
                <p className="font-display text-2xl font-bold">
                  <AnimatedCounter value={stats.todayFocusMinutes} suffix="m" />
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Goal {userDoc.dailyFocusMinutes}m · {(stats.totalFocusMinutes / 60).toFixed(1)}h total
            </p>
          </Tilt3DCard>
        </StaggerItem>

        <StaggerItem>
          <Tilt3DCard tone="violet" contentClassName="flex flex-col justify-between gap-3">
            <div className="flex items-center gap-4">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-violet-400/35 bg-gradient-to-br from-violet-500/25 to-fuchsia-500/15 text-violet-500 shadow-[0_8px_20px_-6px_rgba(139,92,246,0.5)] dark:text-violet-300">
                <Trophy className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                  {t('completedTasks', lang)}
                </p>
                <p className="font-display text-2xl font-bold">
                  <AnimatedCounter value={stats.totalCompletedTasks} />
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {stats.completedProjects} / 13 projects done
            </p>
          </Tilt3DCard>
        </StaggerItem>
      </StaggerGroup>

      {/* Today's Plan + Revision & AI Mentor */}
      <RevealSection className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card interactive className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">
                Week {todayPlan?.week} · {todayPlan?.type} session
              </p>
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {todayTopic}
              </h2>
            </div>
            <StatusLabel
              tone={
                todayProgress?.status === 'done'
                  ? 'success'
                  : todayProgress?.status === 'partial'
                    ? 'warning'
                    : todayProgress?.status === 'missed'
                      ? 'danger'
                      : 'info'
              }
            >
              Status: {todayProgress?.status || 'pending'}
            </StatusLabel>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Weekly Goal: {todayPlan?.weeklyGoal}
          </p>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-500 dark:text-[#94A3B8] tabular-nums">
              <span>Daily Focus Goal Progress</span>
              <span>
                {stats.todayFocusMinutes} / {userDoc.dailyFocusMinutes} min
              </span>
            </div>
            <ProgressBar
              value={Math.round((stats.todayFocusMinutes / userDoc.dailyFocusMinutes) * 100)}
            />
          </div>

          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2 dark:divide-[#26344D]/70 dark:border-[#26344D]/70">
            {todayPlan?.tasks.map((task) => {
              const checked = todayProgress?.completedTasks?.includes(task);
              return (
                <button
                  key={task}
                  onClick={() => toggleTodayTask(task)}
                  className="group flex min-h-[44px] w-full cursor-pointer items-center gap-3 py-2 text-left text-sm transition-colors hover:text-[#2563EB] dark:hover:text-[#22D3EE]"
                >
                  <CheckCircle2
                    className={cn(
                      'h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110',
                      checked ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600',
                    )}
                  />
                  <span className={checked ? 'text-slate-400 line-through' : ''}>{task}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card interactive className="flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-[#26344D]/70">
              <div>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">{t('dueToday', lang)}</p>
                <p className="font-display text-xl font-bold">
                  <AnimatedCounter value={dueCardsCount} /> flashcards
                </p>
              </div>
              <button
                onClick={() => onNavigate('flashcards')}
                className="link-underline inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#2563EB] dark:text-[#22D3EE]"
              >
                <Layers className="h-4 w-4" /> Review
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Bot className="h-4 w-4 text-[#0EA5E9]" />
                  <span>AI Learning Mentor</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('mentor')}
                  className="link-underline cursor-pointer text-xs font-semibold text-[#2563EB] dark:text-[#22D3EE]"
                >
                  Open Studio →
                </button>
              </div>
              {mentorError && <p className="text-xs text-rose-500">{mentorError}</p>}
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {mentorReply ||
                  'Ask a question about today’s topic or generate a tailored study tip and interview prompt.'}
              </p>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (mentorQuestion.trim()) askMentor(mentorQuestion.trim());
              }}
              className="flex gap-2"
            >
              <Input
                placeholder="Ask mentor about today..."
                value={mentorQuestion}
                onChange={(e) => setMentorQuestion(e.target.value)}
              />
              <Button type="submit" size="sm" variant="outline" disabled={askingMentor} aria-label="Send question">
                <Send className="h-4 w-4" />
              </Button>
            </form>
            <Button
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => askMentor()}
              disabled={askingMentor}
            >
              {askingMentor ? 'Generating guidance...' : 'Get Daily Study Tip'}
            </Button>
          </div>
        </Card>
      </RevealSection>

      {/* Daily Knowledge Check Quiz & Streak Freeze Inventory */}
      <RevealSection className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DailyKnowledgeQuiz
            dayNumber={stats.currentDay}
            week={todayPlan?.week ?? 1}
            topic={todayTopic}
            weeklyGoal={todayPlan?.weeklyGoal}
            trackId={userDoc.learningTrack}
            trackName={track.name}
            dayDate={addDaysISO(userDoc.startDate, stats.currentDay - 1)}
            existingEntry={todayProgress}
          />
        </div>
        <StreakFreezeCard targetDay={stats.currentDay} compact />
      </RevealSection>

      {/* Recommendations Strip */}
      <RevealSection>
        <Card className="space-y-2">
          <h2 className="font-display text-base font-bold">Smart Learning Recommendations</h2>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {recommendations.map((rec) => (
              <p key={rec} className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                · {rec}
              </p>
            ))}
          </div>
        </Card>
      </RevealSection>

      {/* Charts */}
      <RevealSection className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-display text-base font-bold">Weekly Completion</h2>
          <WeeklyPerformanceChart data={stats.weeklySummary} />
        </Card>
        <Card>
          <h2 className="mb-4 font-display text-base font-bold">Cumulative XP Trajectory</h2>
          <XpGrowthAreaChart data={stats.weeklySummary} />
        </Card>
      </RevealSection>

      {/* Upcoming Tasks & Recent Activities */}
      <RevealSection className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-display text-base font-bold">Upcoming Roadmap</h2>
          <div className="divide-y divide-slate-100 dark:divide-[#26344D]/70">
            {upcomingDays.map((d) => (
              <div key={d.dayNumber} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                    Day {d.dayNumber} · Week {d.week} · {d.type}
                  </p>
                  <p className="truncate text-sm font-medium">{d.topic}</p>
                </div>
                <button
                  onClick={() => onNavigate('tracker')}
                  className="link-underline shrink-0 cursor-pointer text-xs font-semibold text-[#2563EB] dark:text-[#22D3EE]"
                >
                  Open
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-display text-base font-bold">Recent Focus Sessions</h2>
          {recentSessions.length === 0 ? (
            <div className="py-8 text-center">
              <p className="text-sm text-slate-500 dark:text-[#94A3B8]">No Pomodoro sessions recorded yet.</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => onNavigate('focus')}>
                Start First Session
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#26344D]/70">
              {recentSessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.topic}</p>
                    <p className="text-xs text-slate-400">
                      {s.date} · {s.mode}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                    +{s.durationMinutes}m
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </RevealSection>
    </div>
  );
}
