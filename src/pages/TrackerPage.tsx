import React, {useState} from 'react';
import {CalendarSync, Check, Edit3, Flame, Snowflake} from 'lucide-react';
import {useApp, useTrackRoadmap} from '@/context/AuthContext';
import {getTrackDefinition} from '@/data/roadmaps';
import {activateStreakFreeze, upsertDailyProgress} from '@/lib/firebase/firestore';
import {addDaysISO, cn, formatReadableDate} from '@/lib/utils';
import {DayStatus} from '@/types';
import {DailyKnowledgeQuiz} from '@/components/quiz/DailyKnowledgeQuiz';
import {StreakFreezeCard} from '@/components/streak/StreakFreezeCard';
import {SmartCatchUpModal} from '@/components/tracker/SmartCatchUpModal';
import {Button, Card, Input, StatusLabel, Textarea} from '@/components/ui/primitives';

export function TrackerPage() {
  const {userDoc, stats, progressMap} = useApp();
  const roadmap = useTrackRoadmap();
  const [selectedDay, setSelectedDay] = useState<number>(stats?.currentDay ?? 1);
  const [saving, setSaving] = useState(false);
  const [freezeError, setFreezeError] = useState('');
  const [showCatchUp, setShowCatchUp] = useState(false);

  if (!userDoc || !stats) return null;

  const dayPlan = roadmap[selectedDay - 1];
  const dayDate = addDaysISO(userDoc.startDate, selectedDay - 1);
  const existingEntry = progressMap[selectedDay];

  const currentEntry = existingEntry ?? {
    id: `day-${selectedDay}`,
    ownerId: userDoc.uid,
    dayNumber: selectedDay,
    date: dayDate,
    status: 'pending' as DayStatus,
    completedTasks: [] as string[],
    notes: '',
    focusMinutes: 0,
    practiceCount: 0,
  };

  const updateDay = async (patch: Record<string, unknown>) => {
    setSaving(true);
    try {
      await upsertDailyProgress(userDoc.uid, selectedDay, dayDate, patch, existingEntry);
    } finally {
      setSaving(false);
    }
  };

  const toggleTask = async (task: string) => {
    const exists = currentEntry.completedTasks.includes(task);
    const updated = exists
      ? currentEntry.completedTasks.filter((t) => t !== task)
      : [...currentEntry.completedTasks, task];
    await updateDay({completedTasks: updated});
  };

  const statusStyles: Record<DayStatus, string> = {
    done: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-500/25 hover:brightness-110',
    partial: 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-sm shadow-amber-500/25 hover:brightness-110',
    missed: 'bg-gradient-to-br from-rose-500 to-rose-700 text-white hover:brightness-110',
    pending:
      'bg-slate-200/80 text-slate-700 hover:bg-slate-300/90 dark:bg-[#14223D] dark:text-slate-300 dark:border dark:border-[#26344D]/80 dark:hover:border-[#0EA5E9]/50 dark:hover:bg-[#1b2c4e]',
  };

  const track = getTrackDefinition(userDoc.learningTrack);
  const selectedTopic = currentEntry.customTopic || dayPlan.topic;
  const canFreezeSelected =
    selectedDay <= stats.currentDay &&
    currentEntry.status !== 'done' &&
    currentEntry.status !== 'partial' &&
    !currentEntry.streakFrozen &&
    stats.streakFreezes > 0;

  const handleQuickFreeze = async () => {
    setSaving(true);
    setFreezeError('');
    try {
      await activateStreakFreeze(
        userDoc.uid,
        selectedDay,
        dayDate,
        stats.streakFreezes,
        existingEntry,
      );
    } catch (err: unknown) {
      setFreezeError(err instanceof Error ? err.message : 'Failed to activate Streak Freeze.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">
            <span className="text-gradient-futuristic">90-Day Interactive Tracker</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            Select any day on the heatmap to mark status, take the topic quiz, activate a Streak Freeze, or save reflections.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setShowCatchUp(true)}>
            <CalendarSync className="h-4 w-4 text-[#0EA5E9]" />
            <span>Smart Catch-Up Plan</span>
          </Button>
          <StatusLabel tone="warning" className="text-sm tabular-nums">
            <Flame className="h-4 w-4" /> {stats.currentStreak} day streak · {stats.doneDays}/90 done ·{' '}
            {stats.streakFreezes} freeze{stats.streakFreezes === 1 ? '' : 's'}
          </StatusLabel>
        </div>
      </div>

      {/* 90-Day Heatmap */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold">90-Day Completion Heatmap</h2>
          <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-[#94A3B8]">
            <span className="flex items-center gap-1.5">
              <i className="h-3 w-3 rounded bg-gradient-to-br from-emerald-500 to-teal-600" /> Done
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-3 w-3 rounded bg-gradient-to-br from-amber-400 to-orange-500" /> Partial
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-3 w-3 rounded bg-gradient-to-br from-[#0EA5E9] to-[#2563EB]" /> Frozen
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-3 w-3 rounded bg-gradient-to-br from-rose-500 to-rose-700" /> Missed
            </span>
            <span className="flex items-center gap-1.5">
              <i className="h-3 w-3 rounded bg-slate-300 dark:bg-[#14223D] dark:border dark:border-[#26344D]" /> Pending
            </span>
          </div>
        </div>

        <div className="grid grid-cols-9 gap-1.5 sm:grid-cols-15">
          {roadmap.map((r) => {
            const p = progressMap[r.dayNumber];
            const st: DayStatus = p?.status ?? 'pending';
            const isFrozen = Boolean(p?.streakFrozen) && st !== 'done' && st !== 'partial';
            const isToday = r.dayNumber === stats.currentDay;
            const isSelected = r.dayNumber === selectedDay;
            return (
              <button
                key={r.dayNumber}
                onClick={() => {
                  setSelectedDay(r.dayNumber);
                  setFreezeError('');
                }}
                title={`Day ${r.dayNumber}: ${p?.customTopic || r.topic}${isFrozen ? ' (Streak Frozen)' : ''}`}
                className={cn(
                  'flex aspect-square min-h-[34px] cursor-pointer items-center justify-center rounded-lg font-mono text-xs font-semibold tabular-nums transition-all duration-150 hover:-translate-y-0.5 active:scale-95',
                  isFrozen
                    ? 'bg-gradient-to-br from-[#0EA5E9] to-[#2563EB] text-white shadow-sm shadow-sky-500/30 hover:brightness-110'
                    : statusStyles[st],
                  isToday && 'ring-2 ring-[#22D3EE] ring-offset-2 dark:ring-offset-[#080d1c]',
                  isSelected && 'scale-105 shadow-md outline-2 outline-slate-900 dark:outline-white',
                )}
              >
                {r.dayNumber}
              </button>
            );
          })}
        </div>
      </Card>

      {/* Selected Day Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="space-y-5 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-electric-500">
                Day {selectedDay} · Week {dayPlan.week} ·{' '}
                {formatReadableDate(dayDate, userDoc.language)} · {dayPlan.type}
              </p>
              <h2 className="mt-1 font-display text-xl font-bold">
                {currentEntry.customTopic || dayPlan.topic}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Weekly Goal: {dayPlan.weeklyGoal} · Assignment: {dayPlan.assignment}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {currentEntry.streakFrozen && (
                <StatusLabel tone="info">
                  <Snowflake className="h-3.5 w-3.5" /> Streak Frozen
                </StatusLabel>
              )}
              <span className="text-xs font-medium text-slate-400">
                {saving ? 'Saving to Firestore...' : 'Synced'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {(['done', 'partial', 'missed', 'pending'] as DayStatus[]).map((st) => (
              <Button
                key={st}
                size="sm"
                variant={currentEntry.status === st ? 'primary' : 'outline'}
                onClick={() => updateDay({status: st})}
                className="capitalize"
              >
                {st}
              </Button>
            ))}
            {canFreezeSelected && (
              <Button
                size="sm"
                variant="secondary"
                disabled={saving}
                onClick={handleQuickFreeze}
              >
                <Snowflake className="h-3.5 w-3.5 text-sky-500" />
                Freeze Streak ({stats.streakFreezes} left)
              </Button>
            )}
          </div>
          {freezeError && <p className="text-xs text-rose-500">{freezeError}</p>}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500">Daily Checklist</h3>
            {dayPlan.tasks.map((task) => {
              const checked = currentEntry.completedTasks.includes(task);
              return (
                <button
                  key={task}
                  onClick={() => toggleTask(task)}
                  className="flex min-h-[44px] w-full items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-sm transition-colors hover:border-electric-500 dark:border-slate-800"
                >
                  <span
                    className={cn(
                      'flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                      checked
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-300 dark:border-slate-600',
                    )}
                  >
                    {checked && <Check className="h-3.5 w-3.5" />}
                  </span>
                  <span className={checked ? 'text-slate-400 line-through' : ''}>{task}</span>
                </button>
              );
            })}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-500">
              Daily Learning Notes (auto-saves when leaving field)
            </label>
            <Textarea
              placeholder="Write what you built, learned, or want to revisit..."
              defaultValue={currentEntry.notes}
              key={`notes-${selectedDay}`}
              onBlur={(e) => {
                if (e.target.value !== currentEntry.notes) {
                  updateDay({notes: e.target.value});
                }
              }}
            />
          </div>
        </Card>

        <Card className="space-y-4">
          <h3 className="flex items-center gap-2 font-display text-base font-bold">
            <Edit3 className="h-4 w-4 text-electric-500" /> Metrics & Roadmap Customizer
          </h3>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Customize Day Topic
            </label>
            <Input
              key={`topic-${selectedDay}`}
              defaultValue={currentEntry.customTopic || dayPlan.topic}
              onBlur={(e) => {
                const val = e.target.value.trim();
                if (val && val !== (currentEntry.customTopic || dayPlan.topic)) {
                  updateDay({customTopic: val});
                }
              }}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Focus Minutes Logged
            </label>
            <Input
              type="number"
              min={0}
              max={1440}
              key={`fm-${selectedDay}`}
              defaultValue={currentEntry.focusMinutes}
              onBlur={(e) => updateDay({focusMinutes: Math.max(0, Math.min(1440, Number(e.target.value) || 0))})}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Practice Questions Solved
            </label>
            <Input
              type="number"
              min={0}
              max={500}
              key={`pq-${selectedDay}`}
              defaultValue={currentEntry.practiceCount}
              onBlur={(e) => updateDay({practiceCount: Math.max(0, Math.min(500, Number(e.target.value) || 0))})}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">
              Weekly Quiz Score (0–100)
            </label>
            <Input
              type="number"
              min={0}
              max={100}
              key={`qz-${selectedDay}`}
              defaultValue={currentEntry.quizScore ?? 0}
              onBlur={(e) => updateDay({quizScore: Math.max(0, Math.min(100, Number(e.target.value) || 0))})}
            />
          </div>

          <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 pt-1 text-sm">
            <input
              type="checkbox"
              checked={Boolean(currentEntry.mockInterviewDone)}
              onChange={(e) => updateDay({mockInterviewDone: e.target.checked})}
              className="h-4 w-4 rounded accent-electric-500"
            />
            <span>Mock / Revision Review Completed (+40 XP)</span>
          </label>
        </Card>
      </div>

      {/* Daily Knowledge Check Quiz & Streak Freeze Control for Selected Day */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DailyKnowledgeQuiz
            dayNumber={selectedDay}
            week={dayPlan.week}
            topic={selectedTopic}
            weeklyGoal={dayPlan.weeklyGoal}
            trackId={userDoc.learningTrack}
            trackName={track.name}
            dayDate={dayDate}
            existingEntry={existingEntry}
          />
        </div>
        <StreakFreezeCard targetDay={selectedDay} compact />
      </div>

      {showCatchUp && (
        <SmartCatchUpModal
          uid={userDoc.uid}
          startDate={userDoc.startDate}
          trackName={track.name}
          currentDay={stats.currentDay}
          dailyFocusMinutes={userDoc.dailyFocusMinutes}
          roadmap={roadmap}
          progressMap={progressMap}
          onClose={() => setShowCatchUp(false)}
        />
      )}
    </div>
  );
}
