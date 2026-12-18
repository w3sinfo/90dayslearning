import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowRight,
  BookOpen,
  Bot,
  CalendarDays,
  CheckCircle2,
  Code2,
  Compass,
  Download,
  Layers,
  Moon,
  NotebookPen,
  Search,
  Timer,
  Users,
  X,
} from 'lucide-react';
import {useApp, useTrackRoadmap} from '@/context/AuthContext';
import {exportProgressToCSV} from '@/lib/calculations';
import {updateUserProfile, upsertDailyProgress} from '@/lib/firebase/firestore';
import {addDaysISO, cn} from '@/lib/utils';
import {NavRoute} from '@/components/layout/AppShell';

interface CommandItem {
  id: string;
  group: string;
  label: string;
  meta: string;
  icon: React.ElementType;
  action: () => void | Promise<void>;
}

const ROUTE_LIST: {route: NavRoute; label: string; meta: string; icon: React.ElementType}[] = [
  {route: 'dashboard', label: 'Dashboard Overview', meta: 'Daily plan, quiz & KPIs', icon: Compass},
  {route: 'tracker', label: '90-Day Interactive Tracker', meta: 'Heatmap, day logs & streak freeze', icon: CalendarDays},
  {route: 'tracks', label: 'Learning Tracks & Blueprints', meta: '9 structured 90-day tracks', icon: Compass},
  {route: 'mentor', label: 'AI Mentor & Study Guides', meta: 'Conversational Q&A and tailored study plans', icon: Bot},
  {route: 'sandbox', label: 'Live Code Sandbox', meta: 'HTML/CSS, JavaScript, and Python runner', icon: Code2},
  {route: 'notes', label: 'Notes & Learning Journal', meta: 'Study notes & templates', icon: NotebookPen},
  {route: 'focus', label: 'Pomodoro Focus Timer', meta: 'Timer & ambient soundscapes', icon: Timer},
  {route: 'flashcards', label: 'Spaced Repetition Flashcards', meta: 'SM-2 active recall deck', icon: Layers},
  {route: 'resources', label: 'Learning Resources', meta: 'Saved links & tools', icon: BookOpen},
  {route: 'projects', label: 'Projects & Career Hub', meta: '13-week deliverables, AI resume & job pipeline', icon: ArrowRight},
  {route: 'community', label: 'Study Rooms & Leaderboard', meta: 'Live focus rooms & verified cohort XP ranks', icon: Users},
  {route: 'analytics', label: 'Analytics & Reports', meta: 'Charts, pace & CSV/PDF export', icon: ArrowRight},
  {route: 'achievements', label: 'Gamification & Milestones', meta: 'Badges, Streak Freezes & certificate', icon: ArrowRight},
  {route: 'settings', label: 'Profile & Settings', meta: 'Track, theme, language & goals', icon: ArrowRight},
];

export function CommandPalette({
  open,
  onClose,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onNavigate: (route: NavRoute) => void;
}) {
  const {userDoc, stats, progressMap, notes, flashcards, resources} = useApp();
  const roadmap = useTrackRoadmap();
  const [queryText, setQueryText] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQueryText('');
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    if (!userDoc || !stats) return [];
    const q = queryText.trim().toLowerCase();
    const results: CommandItem[] = [];

    const todayEntry = progressMap[stats.currentDay];
    const quickActions: CommandItem[] = [
      ...(todayEntry?.status !== 'done'
        ? [
            {
              id: 'act-mark-today',
              group: 'Quick Actions',
              label: `Mark Day ${stats.currentDay} as Done`,
              meta: '+50 XP · Updates 90-day tracker',
              icon: CheckCircle2,
              action: async () => {
                await upsertDailyProgress(
                  userDoc.uid,
                  stats.currentDay,
                  addDaysISO(userDoc.startDate, stats.currentDay - 1),
                  {status: 'done'},
                  todayEntry,
                );
              },
            },
          ]
        : []),
      {
        id: 'act-toggle-theme',
        group: 'Quick Actions',
        label: 'Toggle Light / Dark Theme',
        meta: 'Appearance preference',
        icon: Moon,
        action: async () => {
          const isDark = document.documentElement.classList.contains('dark');
          await updateUserProfile(userDoc.uid, {theme: isDark ? 'light' : 'dark'});
        },
      },
      {
        id: 'act-export-csv',
        group: 'Quick Actions',
        label: 'Export 90-Day Progress CSV',
        meta: `${userDoc.learningTrack} spreadsheet`,
        icon: Download,
        action: () => {
          exportProgressToCSV(userDoc, roadmap, progressMap);
        },
      },
    ];

    for (const act of quickActions) {
      if (!q || act.label.toLowerCase().includes(q) || act.meta.toLowerCase().includes(q)) {
        results.push(act);
      }
    }

    for (const r of ROUTE_LIST) {
      if (!q || r.label.toLowerCase().includes(q) || r.meta.toLowerCase().includes(q)) {
        results.push({
          id: `nav-${r.route}`,
          group: 'Navigation',
          label: r.label,
          meta: r.meta,
          icon: r.icon,
          action: () => onNavigate(r.route),
        });
      }
    }

    if (q.length >= 2) {
      for (const day of roadmap) {
        const topic = progressMap[day.dayNumber]?.customTopic || day.topic;
        if (
          topic.toLowerCase().includes(q) ||
          `day ${day.dayNumber}`.includes(q) ||
          day.weeklyGoal.toLowerCase().includes(q)
        ) {
          results.push({
            id: `day-${day.dayNumber}`,
            group: 'Roadmap Topics',
            label: `Day ${day.dayNumber}: ${topic}`,
            meta: `Week ${day.week} · ${day.type}`,
            icon: CalendarDays,
            action: () => onNavigate('tracker'),
          });
        }
        if (results.length >= 18) break;
      }

      for (const n of notes) {
        if (n.title.toLowerCase().includes(q) || n.topic.toLowerCase().includes(q)) {
          results.push({
            id: `note-${n.id}`,
            group: 'Notes',
            label: n.title,
            meta: `${n.topic} · ${n.date}`,
            icon: NotebookPen,
            action: () => onNavigate('notes'),
          });
        }
      }

      for (const c of flashcards) {
        if (c.question.toLowerCase().includes(q) || c.topic.toLowerCase().includes(q)) {
          results.push({
            id: `card-${c.id}`,
            group: 'Flashcards',
            label: c.question,
            meta: `${c.topic} · Next ${c.nextReview}`,
            icon: Layers,
            action: () => onNavigate('flashcards'),
          });
        }
      }

      for (const res of resources) {
        if (res.title.toLowerCase().includes(q) || res.category.toLowerCase().includes(q)) {
          results.push({
            id: `res-${res.id}`,
            group: 'Resources',
            label: res.title,
            meta: res.category,
            icon: BookOpen,
            action: () => onNavigate('resources'),
          });
        }
      }
    }

    return results.slice(0, 14);
  }, [userDoc, stats, queryText, progressMap, roadmap, notes, flashcards, resources, onNavigate]);

  useEffect(() => {
    setActiveIdx(0);
  }, [queryText]);

  if (!open) return null;

  const runItem = async (item: CommandItem) => {
    onClose();
    await item.action();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIdx]) {
      e.preventDefault();
      runItem(items[activeIdx]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#080d1c]/65 px-4 pt-16 backdrop-blur-sm sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Quick Command Search"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="surface-card surface-card-glow animate-modal-reveal w-full max-w-xl overflow-hidden rounded-2xl"
      >
        <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 py-3 dark:border-[#26344D]">
          <Search className="h-4 w-4 shrink-0 text-[#0EA5E9]" />
          <input
            ref={inputRef}
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search pages, roadmap days, notes, flashcards, or actions..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-[#14223D]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-500">
              No matching pages, roadmap topics, or saved items found.
            </p>
          ) : (
            <div className="space-y-1">
              {items.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = idx === activeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => runItem(item)}
                    className={cn(
                      'flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-all duration-150',
                      isSelected
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white shadow-sm shadow-blue-500/25'
                        : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#14223D]/80',
                    )}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0',
                          isSelected ? 'text-white' : 'text-[#0EA5E9]',
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{item.label}</p>
                        <p
                          className={cn(
                            'truncate text-xs',
                            isSelected ? 'text-sky-100' : 'text-slate-400',
                          )}
                        >
                          {item.group} · {item.meta}
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className={cn(
                        'h-3.5 w-3.5 shrink-0',
                        isSelected ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-slate-200/80 px-4 py-2 text-[11px] text-slate-400 dark:border-slate-800">
          <span>Use Up/Down arrows and Enter to select</span>
          <span className="font-mono">Esc to close</span>
        </div>
      </div>
    </div>
  );
}
