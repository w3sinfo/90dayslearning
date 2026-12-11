import {
  DailyProgress,
  Flashcard,
  FocusSession,
  ProjectItem,
  RoadmapDay,
  UserProfile,
} from '@/types';
import {addDaysISO, diffDaysISO, getTodayISO} from './utils';

export const LEVELS = [
  {level: 1, name: 'Initiator', minXp: 0},
  {level: 2, name: 'Apprentice', minXp: 250},
  {level: 3, name: 'Builder', minXp: 700},
  {level: 4, name: 'Practitioner', minXp: 1400},
  {level: 5, name: 'Specialist', minXp: 2400},
  {level: 6, name: 'Architect', minXp: 3600},
  {level: 7, name: 'Master', minXp: 5000},
];

export const MOTIVATIONAL_QUOTES = [
  'Small daily blocks compound into extraordinary career leverage.',
  'Consistency beats intensity when building real technical depth.',
  'Ship one tangible artifact every week; proof beats theory.',
  'Every missed day is just data. Reset and win today’s 25 minutes.',
  'Deep work for one focused hour outweighs four distracted hours.',
  'Explain what you learned today in simple words—that locks it in.',
];

export function getDailyMotivation(dayNumber: number): string {
  return MOTIVATIONAL_QUOTES[(dayNumber - 1) % MOTIVATIONAL_QUOTES.length];
}

export function getCurrentDayNumber(startDate: string): number {
  const diff = diffDaysISO(startDate, getTodayISO()) + 1;
  return Math.max(1, Math.min(90, diff));
}

export function calculateDayXp(entry?: DailyProgress): number {
  if (!entry) return 0;
  let xp = 0;
  if (entry.status === 'done') xp += 50;
  else if (entry.status === 'partial') xp += 25;
  xp += Math.floor((entry.focusMinutes || 0) / 25) * 15;
  xp += (entry.completedTasks?.length || 0) * 10;
  xp += (entry.practiceCount || 0) * 2;
  xp += entry.quizXpEarned || 0;
  if (entry.mockInterviewDone) xp += 40;
  return xp;
}

export interface ComputedStats {
  currentDay: number;
  doneDays: number;
  partialDays: number;
  missedDays: number;
  frozenDays: number;
  completionRate: number;
  currentStreak: number;
  longestStreak: number;
  totalXp: number;
  availableXp: number;
  streakFreezes: number;
  unclaimedMilestoneFreezes: number;
  quizzesCompleted: number;
  avgQuizScore: number;
  levelInfo: {
    level: number;
    name: string;
    minXp: number;
    nextMinXp: number | null;
    progressPct: number;
  };
  totalFocusMinutes: number;
  todayFocusMinutes: number;
  totalCompletedTasks: number;
  completedProjects: number;
  weeklySummary: {
    week: number;
    done: number;
    partial: number;
    missed: number;
    focusHours: number;
    xp: number;
  }[];
  currentWeekDone: number;
}

export function computeDashboardStats(
  user: UserProfile,
  progressMap: Record<number, DailyProgress>,
  sessions: FocusSession[],
  projects: ProjectItem[],
): ComputedStats {
  const currentDay = getCurrentDayNumber(user.startDate);
  const today = getTodayISO();

  let doneDays = 0;
  let partialDays = 0;
  let missedDays = 0;
  let frozenDays = 0;
  let totalXp = 0;
  let totalCompletedTasks = 0;
  let longestStreak = 0;
  let running = 0;
  let quizzesCompleted = 0;
  let quizScoreSum = 0;

  for (let d = 1; d <= 90; d++) {
    const item = progressMap[d];
    if (item?.status === 'done') {
      doneDays++;
      running++;
      longestStreak = Math.max(longestStreak, running);
    } else if (item?.status === 'partial') {
      partialDays++;
      running++;
      longestStreak = Math.max(longestStreak, running);
    } else if (item?.streakFrozen) {
      frozenDays++;
      // Streak Freeze bridges a busy/missed day without breaking running streak
    } else if (item?.status === 'missed') {
      missedDays++;
      running = 0;
    } else if (d < currentDay) {
      missedDays++;
      running = 0;
    }

    if (
      typeof item?.quizScore === 'number' &&
      (item.quizCompletedAt || (item.quizXpEarned ?? 0) > 0 || item.quizScore > 0)
    ) {
      quizzesCompleted++;
      quizScoreSum += item.quizScore;
    }

    totalXp += calculateDayXp(item);
    totalCompletedTasks += item?.completedTasks?.length || 0;
  }

  let currentStreak = 0;
  let cursor = currentDay;
  if (
    progressMap[cursor]?.status !== 'done' &&
    progressMap[cursor]?.status !== 'partial' &&
    !progressMap[cursor]?.streakFrozen
  ) {
    cursor--;
  }
  while (cursor >= 1) {
    const entry = progressMap[cursor];
    if (entry?.status === 'done' || entry?.status === 'partial') {
      currentStreak++;
      cursor--;
    } else if (entry?.streakFrozen) {
      cursor--;
    } else {
      break;
    }
  }

  const totalFocusMinutes = sessions.reduce(
    (acc, s) => acc + (s.mode === 'focus' ? s.durationMinutes : 0),
    0,
  );
  const todayFocusMinutes = sessions
    .filter((s) => s.date === today && s.mode === 'focus')
    .reduce((acc, s) => acc + s.durationMinutes, 0);

  const completedProjects = projects.filter((p) => p.status === 'Done').length;
  totalXp += completedProjects * 75;

  const streakFreezes = Math.max(0, Math.min(10, user.streakFreezes ?? 1));
  const xpSpent = Math.max(0, user.xpSpent ?? 0);
  const availableXp = Math.max(0, totalXp - xpSpent);
  const claimedMilestones = Math.max(0, user.claimedFreezeMilestones ?? 0);
  const earnedMilestones = Math.floor(longestStreak / 7);
  const unclaimedMilestoneFreezes = Math.max(0, earnedMilestones - claimedMilestones);

  let currentLevel = LEVELS[0];
  let nextLevel: (typeof LEVELS)[number] | null = LEVELS[1];
  for (let i = 0; i < LEVELS.length; i++) {
    if (totalXp >= LEVELS[i].minXp) {
      currentLevel = LEVELS[i];
      nextLevel = LEVELS[i + 1] ?? null;
    }
  }

  const progressPct = nextLevel
    ? Math.min(
        100,
        Math.round(
          ((totalXp - currentLevel.minXp) /
            (nextLevel.minXp - currentLevel.minXp)) *
            100,
        ),
      )
    : 100;

  const weeklySummary = Array.from({length: 13}, (_, wIdx) => {
    const startD = wIdx * 7 + 1;
    const endD = Math.min(90, startD + 6);
    let done = 0;
    let partial = 0;
    let missed = 0;
    let mins = 0;
    let xp = 0;
    for (let d = startD; d <= endD; d++) {
      const p = progressMap[d];
      if (p?.status === 'done') done++;
      else if (p?.status === 'partial') partial++;
      else if (p?.streakFrozen) {
        // Protected day does not count as missed
      } else if (p?.status === 'missed' || d < currentDay) missed++;
      mins += p?.focusMinutes || 0;
      xp += calculateDayXp(p);
    }
    return {
      week: wIdx + 1,
      done,
      partial,
      missed,
      focusHours: Number((mins / 60).toFixed(1)),
      xp,
    };
  });

  const currentWeekIdx = Math.min(12, Math.floor((currentDay - 1) / 7));
  const currentWeekDone = weeklySummary[currentWeekIdx]?.done ?? 0;

  return {
    currentDay,
    doneDays,
    partialDays,
    missedDays,
    frozenDays,
    completionRate: Math.round(((doneDays + partialDays * 0.5) / 90) * 100),
    currentStreak,
    longestStreak,
    totalXp,
    availableXp,
    streakFreezes,
    unclaimedMilestoneFreezes,
    quizzesCompleted,
    avgQuizScore: quizzesCompleted > 0 ? Math.round(quizScoreSum / quizzesCompleted) : 0,
    levelInfo: {
      level: currentLevel.level,
      name: currentLevel.name,
      minXp: currentLevel.minXp,
      nextMinXp: nextLevel?.minXp ?? null,
      progressPct,
    },
    totalFocusMinutes,
    todayFocusMinutes,
    totalCompletedTasks,
    completedProjects,
    weeklySummary,
    currentWeekDone,
  };
}

export interface BadgeItem {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progress: number;
  target: number;
}

export function computeBadges(stats: ComputedStats): BadgeItem[] {
  const defs = [
    {id: 'first-day', title: 'Day One Ignition', description: 'Complete your first full day', val: stats.doneDays, target: 1},
    {id: 'streak-7', title: '7-Day Momentum', description: 'Maintain a 7-day learning streak', val: stats.longestStreak, target: 7},
    {id: 'streak-21', title: '21-Day Habit Builder', description: 'Maintain a 21-day learning streak', val: stats.longestStreak, target: 21},
    {id: 'focus-10h', title: 'Deep Work 10H', description: 'Log 10 hours of Pomodoro focus', val: Math.floor(stats.totalFocusMinutes / 60), target: 10},
    {id: 'focus-50h', title: 'Focus Master 50H', description: 'Log 50 hours of Pomodoro focus', val: Math.floor(stats.totalFocusMinutes / 60), target: 50},
    {id: 'builder-3', title: 'Project Builder', description: 'Ship 3 weekly projects', val: stats.completedProjects, target: 3},
    {id: 'halfway', title: 'Halfway Command', description: 'Complete 45 days of the 90-day plan', val: stats.doneDays, target: 45},
    {id: 'finisher', title: '90-Day Graduate', description: 'Complete 75+ days and earn certificate', val: stats.doneDays, target: 75},
  ];
  return defs.map((b) => ({
    id: b.id,
    title: b.title,
    description: b.description,
    unlocked: b.val >= b.target,
    progress: Math.min(b.val, b.target),
    target: b.target,
  }));
}

export interface WeeklyChallenge {
  id: string;
  title: string;
  progress: number;
  target: number;
  rewardXp: number;
  completed: boolean;
}

export function computeWeeklyChallenges(
  stats: ComputedStats,
  dueCardsCount: number,
  totalFlashcards: number,
): WeeklyChallenge[] {
  return [
    {
      id: 'wk-consistency',
      title: 'Complete 5 full learning days this week',
      progress: Math.min(stats.currentWeekDone, 5),
      target: 5,
      rewardXp: 100,
      completed: stats.currentWeekDone >= 5,
    },
    {
      id: 'wk-focus',
      title: 'Log 60+ focus minutes today',
      progress: Math.min(stats.todayFocusMinutes, 60),
      target: 60,
      rewardXp: 50,
      completed: stats.todayFocusMinutes >= 60,
    },
    {
      id: 'wk-recall',
      title: 'Clear all due flashcards for today',
      progress: totalFlashcards > 0 && dueCardsCount === 0 ? 1 : 0,
      target: 1,
      rewardXp: 40,
      completed: totalFlashcards > 0 && dueCardsCount === 0,
    },
  ];
}

export function getLearningRecommendations(
  stats: ComputedStats,
  dueCardsCount: number,
  user: UserProfile,
): string[] {
  const recs: string[] = [];
  if (dueCardsCount > 0) {
    recs.push(`You have ${dueCardsCount} spaced-repetition flashcard${dueCardsCount > 1 ? 's' : ''} due today. Clearing them boosts retention.`);
  }
  if (stats.todayFocusMinutes < user.dailyFocusMinutes) {
    const remaining = user.dailyFocusMinutes - stats.todayFocusMinutes;
    recs.push(`Log ${remaining} more focus minutes in Pomodoro Timer to reach your daily ${user.dailyFocusMinutes}m goal.`);
  }
  if (stats.missedDays > 3) {
    recs.push('You had a few missed days recently—use a Partial day (25m) to rebuild streak momentum smoothly.');
  }
  if (stats.completedProjects === 0 && stats.currentDay >= 6) {
    recs.push('Mark your Week 1 project status in Projects & Career to earn +75 XP and build portfolio proof.');
  }
  if (recs.length === 0) {
    recs.push('Strong momentum! Keep logging daily takeaways in Notes and advancing your skill assessment.');
  }
  return recs;
}

export function scheduleNextFlashcard(
  card: Flashcard,
  rating: 'again' | 'good' | 'easy',
): {
  interval: number;
  easeFactor: number;
  repetitions: number;
  lastReviewed: string;
  lastRating: 'again' | 'good' | 'easy';
  nextReview: string;
  reviewCount: number;
} {
  const today = getTodayISO();
  let {interval, easeFactor, repetitions} = card;

  if (rating === 'again') {
    repetitions = 0;
    interval = 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else if (rating === 'good') {
    repetitions += 1;
    interval =
      repetitions === 1
        ? 1
        : repetitions === 2
          ? 4
          : Math.round(interval * easeFactor);
  } else {
    repetitions += 1;
    easeFactor = Math.min(5.0, easeFactor + 0.15);
    interval =
      repetitions === 1
        ? 3
        : Math.round(interval * easeFactor * 1.3);
  }

  return {
    interval: Math.min(3650, interval),
    easeFactor: Number(easeFactor.toFixed(2)),
    repetitions: Math.min(1000, repetitions),
    lastReviewed: today,
    lastRating: rating,
    nextReview: addDaysISO(today, Math.min(3650, interval)),
    reviewCount: Math.min(10000, (card.reviewCount || 0) + 1),
  };
}

export function exportProgressToCSV(
  user: UserProfile,
  roadmap: RoadmapDay[],
  progressMap: Record<number, DailyProgress>,
) {
  const escapeCsv = (val: unknown) =>
    `"${String(val ?? '').replace(/"/g, '""')}"`;
  const rows = [
    ['Day', 'Date', 'Topic', 'Type', 'Status', 'Focus Minutes', 'Tasks Done', 'Notes'].join(','),
  ];

  for (const r of roadmap) {
    const p = progressMap[r.dayNumber];
    const date = addDaysISO(user.startDate, r.dayNumber - 1);
    rows.push(
      [
        r.dayNumber,
        date,
        escapeCsv(p?.customTopic || r.topic),
        r.type,
        p?.status || 'pending',
        p?.focusMinutes || 0,
        p?.completedTasks?.length || 0,
        escapeCsv(p?.notes || ''),
      ].join(','),
    );
  }

  const blob = new Blob(['\ufeff' + rows.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `90-day-command-center-${user.learningTrack}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
