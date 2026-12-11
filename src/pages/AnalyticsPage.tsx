import React from 'react';
import {Download, Printer} from 'lucide-react';
import {useApp, useTrackRoadmap} from '@/context/AuthContext';
import {getTrackDefinition} from '@/data/roadmaps';
import {exportProgressToCSV} from '@/lib/calculations';
import {
  FocusHoursBarChart,
  SkillRadarChart,
  WeeklyPerformanceChart,
  XpGrowthAreaChart,
} from '@/components/charts/DashboardCharts';
import {Button, Card} from '@/components/ui/primitives';

export function AnalyticsPage() {
  const {userDoc, stats, progressMap} = useApp();
  const roadmap = useTrackRoadmap();

  if (!userDoc || !stats) return null;

  const track = getTrackDefinition(userDoc.learningTrack);
  const effectiveDone = stats.doneDays + stats.partialDays * 0.5;
  const consistencyPct =
    stats.currentDay > 0 ? Math.min(100, Math.round((effectiveDone / stats.currentDay) * 100)) : 0;
  const projected90Pct =
    stats.currentDay > 0
      ? Math.min(100, Math.round(((effectiveDone / stats.currentDay) * 90 / 90) * 100))
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="font-display text-2xl font-bold">Analytics & Progress Reports</h1>
          <p className="text-sm text-slate-500">
            Performance telemetry, pace projections, quiz mastery, skill radar, and CSV / PDF export.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => exportProgressToCSV(userDoc, roadmap, progressMap)}
          >
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Save PDF / Print
          </Button>
        </div>
      </div>

      <Card className="space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold">
            90-Day Executive Summary · {userDoc.name}
          </h2>
          <p className="text-sm text-slate-500">
            {track.name} · Started {userDoc.startDate} · Day {stats.currentDay} of 90
          </p>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 dark:border-slate-800 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <p className="text-xs text-slate-400">Completion Rate</p>
            <p className="font-display text-2xl font-bold tabular-nums">{stats.completionRate}%</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Pace Consistency</p>
            <p className="font-display text-2xl font-bold tabular-nums">{consistencyPct}%</p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              Projected 90d: {projected90Pct}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Focus Hours</p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {(stats.totalFocusMinutes / 60).toFixed(1)} hrs
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Longest Streak</p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {stats.longestStreak} days
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {stats.frozenDays} days frozen
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Quiz Mastery</p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {stats.quizzesCompleted > 0 ? `${stats.avgQuizScore}%` : '—'}
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {stats.quizzesCompleted} quizzes taken
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total XP Earned</p>
            <p className="font-display text-2xl font-bold tabular-nums">{stats.totalXp} XP</p>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-display text-base font-bold">Skill Development Radar</h3>
          <SkillRadarChart skills={userDoc.skills} />
        </Card>
        <Card>
          <h3 className="mb-3 font-display text-base font-bold">Weekly Completion Rate</h3>
          <WeeklyPerformanceChart data={stats.weeklySummary} />
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 font-display text-base font-bold">Focus Hours by Week</h3>
          <FocusHoursBarChart data={stats.weeklySummary} />
        </Card>
        <Card>
          <h3 className="mb-3 font-display text-base font-bold">Cumulative XP Trajectory</h3>
          <XpGrowthAreaChart data={stats.weeklySummary} />
        </Card>
      </div>
    </div>
  );
}
