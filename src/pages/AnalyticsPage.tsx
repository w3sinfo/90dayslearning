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
import {AnimatedCounter, RevealSection} from '@/components/ui/motion';
import {ProgressRing3D} from '@/components/ui/spatial3d';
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
          <h1 className="font-display text-2xl font-bold">
            <span className="text-gradient-futuristic">Analytics &amp; Progress Reports</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            Performance metrics, pace projections, quiz mastery, skill radar, and CSV / PDF export.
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

      <Card glow className="holo-glass space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold">
              90-Day Executive Summary · {userDoc.name}
            </h2>
            <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
              {track.name} · Started {userDoc.startDate} · Day {stats.currentDay} of 90
            </p>
          </div>
          <ProgressRing3D value={stats.completionRate} size={76} strokeWidth={6} gradientId="analytics-ring-3d">
            <AnimatedCounter value={stats.completionRate} suffix="%" className="font-mono text-xs font-bold" />
          </ProgressRing3D>
        </div>
        <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 dark:border-[#26344D]/70 sm:grid-cols-3 lg:grid-cols-6">
          <div>
            <p className="text-xs text-slate-400">Completion Rate</p>
            <p className="font-display text-2xl font-bold">
              <AnimatedCounter value={stats.completionRate} suffix="%" />
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Pace Consistency</p>
            <p className="font-display text-2xl font-bold">
              <AnimatedCounter value={consistencyPct} suffix="%" />
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              Projected 90d: {projected90Pct}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Focus Hours</p>
            <p className="font-display text-2xl font-bold">
              <AnimatedCounter value={stats.totalFocusMinutes / 60} decimals={1} suffix=" hrs" />
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Longest Streak</p>
            <p className="font-display text-2xl font-bold">
              <AnimatedCounter value={stats.longestStreak} suffix=" days" />
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {stats.frozenDays} days frozen
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Quiz Mastery</p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {stats.quizzesCompleted > 0 ? (
                <AnimatedCounter value={stats.avgQuizScore} suffix="%" />
              ) : (
                '—'
              )}
            </p>
            <p className="text-[11px] text-slate-400 tabular-nums">
              {stats.quizzesCompleted} quizzes taken
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total XP Earned</p>
            <p className="font-display text-2xl font-bold text-[#2563EB] dark:text-[#22D3EE]">
              <AnimatedCounter value={stats.totalXp} suffix=" XP" />
            </p>
          </div>
        </div>
      </Card>

      <RevealSection className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card interactive>
          <h3 className="mb-3 font-display text-base font-bold">Skill Development Radar</h3>
          <SkillRadarChart skills={userDoc.skills} />
        </Card>
        <Card interactive>
          <h3 className="mb-3 font-display text-base font-bold">Weekly Completion Rate</h3>
          <WeeklyPerformanceChart data={stats.weeklySummary} />
        </Card>
      </RevealSection>

      <RevealSection className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card interactive>
          <h3 className="mb-3 font-display text-base font-bold">Focus Hours by Week</h3>
          <FocusHoursBarChart data={stats.weeklySummary} />
        </Card>
        <Card interactive>
          <h3 className="mb-3 font-display text-base font-bold">Cumulative XP Trajectory</h3>
          <XpGrowthAreaChart data={stats.weeklySummary} />
        </Card>
      </RevealSection>
    </div>
  );
}
