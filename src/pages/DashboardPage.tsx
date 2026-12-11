import React, {useState} from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Send,
  Trophy,
  Zap,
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
import {Button, Card, Input, ProgressBar, StatusLabel} from '@/components/ui/primitives';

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
      {/* Hero Banner */}
      <Card className="hero-mesh border-0 p-6 text-white sm:p-7">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2.5">
            <p className="text-xs font-medium text-sky-200">
              {track.name} · {t('day', lang)} {stats.currentDay} of 90 · {stats.levelInfo.name} (Lv{' '}
              {stats.levelInfo.level})
            </p>
            <h1 className="font-display text-2xl font-extrabold text-balance sm:text-3xl">
              {t('welcomeBack', lang)}, {userDoc.name}
            </h1>
            <p className="max-w-2xl text-sm text-slate-200">
              “{getDailyMotivation(stats.currentDay)}”
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                onClick={() => onNavigate('tracker')}
                className="bg-white text-navy-950 hover:bg-slate-100"
              >
                Log Day {stats.currentDay} Progress <ArrowRight className="h-4 w-4" />
              </Button>
              <div className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-3 backdrop-blur-xs">
                <span className="text-[11px] font-semibold text-sky-200">Course:</span>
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
                    <option key={tr.id} value={tr.id} className="bg-navy-900 text-white">
                      {tr.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-6 rounded-2xl border border-white/15 bg-white/10 px-6 py-4 backdrop-blur-xs">
            <div>
              <p className="text-xs font-medium text-sky-100">{t('completion', lang)}</p>
              <p className="font-display text-4xl font-extrabold tabular-nums">
                {stats.completionRate}%
              </p>
              <p className="mt-0.5 text-xs text-slate-200 tabular-nums">
                {stats.doneDays} done · {stats.partialDays} partial
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card interactive className="flex items-center gap-4">
          <div className="rounded-xl bg-amber-500/12 p-3 text-amber-600 dark:text-amber-400">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('streak', lang)}
            </p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {stats.currentStreak} days
            </p>
            <p className="text-xs text-slate-400 tabular-nums">
              Best: {stats.longestStreak} days · {stats.streakFreezes} freeze
              {stats.streakFreezes === 1 ? '' : 's'}
            </p>
          </div>
        </Card>

        <Card interactive className="flex items-center gap-4">
          <div className="rounded-xl bg-electric-500/12 p-3 text-electric-500">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('totalXp', lang)}
            </p>
            <p className="font-display text-2xl font-bold tabular-nums">{stats.totalXp} XP</p>
            <p className="text-xs text-slate-400 tabular-nums">
              {stats.levelInfo.progressPct}% to next level
            </p>
          </div>
        </Card>

        <Card interactive className="flex items-center gap-4">
          <div className="rounded-xl bg-emerald-500/12 p-3 text-emerald-600 dark:text-emerald-400">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('focusToday', lang)}
            </p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {stats.todayFocusMinutes}m
            </p>
            <p className="text-xs text-slate-400 tabular-nums">
              Goal {userDoc.dailyFocusMinutes}m · {(stats.totalFocusMinutes / 60).toFixed(1)}h total
            </p>
          </div>
        </Card>

        <Card interactive className="flex items-center gap-4">
          <div className="rounded-xl bg-sky-500/12 p-3 text-sky-600 dark:text-sky-400">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t('completedTasks', lang)}
            </p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {stats.totalCompletedTasks}
            </p>
            <p className="text-xs text-slate-400 tabular-nums">
              {stats.completedProjects} / 13 projects done
            </p>
          </div>
        </Card>
      </div>

      {/* Today's Plan + Revision & AI Mentor */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500">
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

          <div className="space-y-1">
            <div className="flex justify-between text-xs text-slate-500 tabular-nums">
              <span>Daily Focus Goal Progress</span>
              <span>
                {stats.todayFocusMinutes} / {userDoc.dailyFocusMinutes} min
              </span>
            </div>
            <ProgressBar
              value={Math.round((stats.todayFocusMinutes / userDoc.dailyFocusMinutes) * 100)}
            />
          </div>

          <div className="divide-y divide-slate-100 border-t border-slate-100 pt-2 dark:divide-slate-800 dark:border-slate-800">
            {todayPlan?.tasks.map((task) => {
              const checked = todayProgress?.completedTasks?.includes(task);
              return (
                <button
                  key={task}
                  onClick={() => toggleTodayTask(task)}
                  className="flex min-h-[44px] w-full items-center gap-3 py-2 text-left text-sm transition-colors hover:text-electric-500"
                >
                  <CheckCircle2
                    className={cn(
                      'h-4 w-4 shrink-0',
                      checked ? 'text-emerald-500' : 'text-slate-300 dark:text-slate-600',
                    )}
                  />
                  <span className={checked ? 'text-slate-400 line-through' : ''}>{task}</span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500">{t('dueToday', lang)}</p>
                <p className="font-display text-xl font-bold tabular-nums">
                  {dueCardsCount} flashcards
                </p>
              </div>
              <button
                onClick={() => onNavigate('flashcards')}
                className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-semibold text-electric-500 hover:underline"
              >
                <Layers className="h-4 w-4" /> Review
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <Bot className="h-4 w-4 text-electric-500" />
                  <span>AI Learning Mentor</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('mentor')}
                  className="text-xs font-semibold text-electric-500 hover:underline"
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
      </div>

      {/* Daily Knowledge Check Quiz & Streak Freeze Inventory */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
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
      </div>

      {/* Recommendations Strip */}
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

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-4 font-display text-base font-bold">Weekly Completion</h2>
          <WeeklyPerformanceChart data={stats.weeklySummary} />
        </Card>
        <Card>
          <h2 className="mb-4 font-display text-base font-bold">Cumulative XP Trajectory</h2>
          <XpGrowthAreaChart data={stats.weeklySummary} />
        </Card>
      </div>

      {/* Upcoming Tasks & Recent Activities */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-display text-base font-bold">Upcoming Roadmap</h2>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {upcomingDays.map((d) => (
              <div key={d.dayNumber} className="flex items-center justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    Day {d.dayNumber} · Week {d.week} · {d.type}
                  </p>
                  <p className="truncate text-sm font-medium">{d.topic}</p>
                </div>
                <button
                  onClick={() => onNavigate('tracker')}
                  className="shrink-0 text-xs font-semibold text-electric-500 hover:underline"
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
              <p className="text-sm text-slate-500">No Pomodoro sessions recorded yet.</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => onNavigate('focus')}>
                Start First Session
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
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
      </div>
    </div>
  );
}
