import React, {useEffect, useState} from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  Code2,
  Compass,
  FolderKanban,
  Languages,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  NotebookPen,
  Search,
  Settings,
  Sun,
  Timer,
  Users,
  X,
} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {TRACKS} from '@/data/roadmaps';
import {switchLearningTrack, updateUserProfile} from '@/lib/firebase/firestore';
import {DictKey, t} from '@/lib/i18n';
import {cn} from '@/lib/utils';
import {TrackId} from '@/types';
import {CommandPalette} from '@/components/command/CommandPalette';
import {OfflineIndicator, PWAInstallButton} from '@/components/pwa/PWAInstallButton';

export type NavRoute =
  | 'dashboard'
  | 'tracker'
  | 'tracks'
  | 'mentor'
  | 'sandbox'
  | 'notes'
  | 'focus'
  | 'flashcards'
  | 'resources'
  | 'projects'
  | 'community'
  | 'analytics'
  | 'achievements'
  | 'settings';

const NAV_ITEMS: {id: NavRoute; key: DictKey; icon: React.ElementType}[] = [
  {id: 'dashboard', key: 'dashboard', icon: LayoutDashboard},
  {id: 'tracker', key: 'tracker', icon: CalendarDays},
  {id: 'tracks', key: 'tracks', icon: Compass},
  {id: 'mentor', key: 'mentor', icon: Bot},
  {id: 'sandbox', key: 'sandbox', icon: Code2},
  {id: 'notes', key: 'notes', icon: NotebookPen},
  {id: 'focus', key: 'focus', icon: Timer},
  {id: 'flashcards', key: 'flashcards', icon: Layers},
  {id: 'resources', key: 'resources', icon: BookOpen},
  {id: 'projects', key: 'projects', icon: FolderKanban},
  {id: 'community', key: 'community', icon: Users},
  {id: 'analytics', key: 'analytics', icon: BarChart3},
  {id: 'achievements', key: 'achievements', icon: Award},
  {id: 'settings', key: 'settings', icon: Settings},
];

const MOBILE_BOTTOM_TABS: {id: NavRoute; label: string; icon: React.ElementType}[] = [
  {id: 'dashboard', label: 'Home', icon: LayoutDashboard},
  {id: 'tracker', label: 'Tracker', icon: CalendarDays},
  {id: 'focus', label: 'Focus', icon: Timer},
  {id: 'flashcards', label: 'Cards', icon: Layers},
];

export function AppShell({
  activeRoute,
  onNavigate,
  children,
}: {
  activeRoute: NavRoute;
  onNavigate: (route: NavRoute) => void;
  children: React.ReactNode;
}) {
  const {userDoc, stats, logout} = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [switchingTrack, setSwitchingTrack] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const lang = userDoc?.language ?? 'en';

  const handleCourseChange = async (trackId: TrackId) => {
    if (!userDoc || trackId === userDoc.learningTrack || switchingTrack) return;
    setSwitchingTrack(true);
    try {
      await switchLearningTrack(userDoc.uid, trackId, userDoc.startDate);
    } finally {
      setSwitchingTrack(false);
    }
  };

  const toggleTheme = async () => {
    if (!userDoc) return;
    const isDark = document.documentElement.classList.contains('dark');
    await updateUserProfile(userDoc.uid, {theme: isDark ? 'light' : 'dark'});
  };

  const toggleLanguage = async () => {
    if (!userDoc) return;
    await updateUserProfile(userDoc.uid, {language: lang === 'en' ? 'hi' : 'en'});
  };

  const navigate = (id: NavRoute) => {
    onNavigate(id);
    setMobileOpen(false);
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  const SidebarBody = (
    <div className="flex h-full flex-col bg-navy-900 p-4 text-slate-100">
      <div className="mb-6 flex items-center justify-between px-2">
        <button
          onClick={() => navigate('dashboard')}
          className="flex items-center gap-3 text-left"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-electric-500 to-sky-400 font-display text-base font-extrabold text-white">
            90
          </div>
          <span className="font-display text-sm font-bold tracking-tight whitespace-nowrap text-white">
            Command Center
          </span>
        </button>
        <button
          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {userDoc && (
        <div className="mb-4 px-1">
          <label
            htmlFor="sidebar-course-select"
            className="mb-1 block text-[11px] font-semibold tracking-wide text-slate-400 uppercase"
          >
            Select Course
          </label>
          <select
            id="sidebar-course-select"
            value={userDoc.learningTrack}
            disabled={switchingTrack}
            onChange={(e) => void handleCourseChange(e.target.value as TrackId)}
            aria-label="Select active course"
            className="min-h-[38px] w-full rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white focus:border-electric-400 focus:outline-none disabled:opacity-60"
          >
            {TRACKS.map((tr) => (
              <option key={tr.id} value={tr.id} className="bg-navy-900 text-white">
                {tr.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <nav className="flex-1 space-y-1 overflow-y-auto pr-1" aria-label="Primary Navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeRoute === item.id;
          return (
            <button
              key={item.id}
              onClick={() => navigate(item.id)}
              className={cn(
                'flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all duration-150 whitespace-nowrap',
                active
                  ? 'bg-electric-500 text-white shadow-sm shadow-electric-500/30'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white',
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t(item.key, lang)}</span>
            </button>
          );
        })}
      </nav>

      <div className="mt-4 space-y-2 border-t border-white/10 pt-4">
        <PWAInstallButton label={t('installApp', lang)} />
        <button
          onClick={logout}
          className="flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          <span>{t('logout', lang)}</span>
        </button>
      </div>
    </div>
  );

  const activeNavDef = NAV_ITEMS.find((n) => n.id === activeRoute);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070c1c] dark:text-slate-100">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 lg:block print:hidden">
        {SidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72 shrink-0">{SidebarBody}</div>
          <div
            className="flex-1 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Header Bar */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 lg:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="font-display font-bold text-slate-900 dark:text-white truncate">
                {activeNavDef ? t(activeNavDef.key, lang) : 'Dashboard'}
              </span>
              <span className="hidden text-slate-400 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="hidden font-mono text-xs tabular-nums text-slate-500 sm:inline whitespace-nowrap">
                {t('day', lang)} {stats?.currentDay ?? 1} of 90 · {stats?.levelInfo.name} ·{' '}
                {stats?.totalXp ?? 0} XP
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {userDoc && (
              <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-100/70 px-2.5 dark:border-slate-700/80 dark:bg-slate-800/70 sm:inline-flex">
                <Compass className="h-3.5 w-3.5 shrink-0 text-electric-500" />
                <select
                  value={userDoc.learningTrack}
                  disabled={switchingTrack}
                  onChange={(e) => void handleCourseChange(e.target.value as TrackId)}
                  aria-label="Select active learning course"
                  className="min-h-[38px] max-w-[175px] cursor-pointer truncate bg-transparent pr-1 text-xs font-semibold text-slate-700 focus:outline-none disabled:opacity-60 dark:text-slate-200"
                >
                  {TRACKS.map((tr) => (
                    <option
                      key={tr.id}
                      value={tr.id}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-white"
                    >
                      {tr.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <button
              onClick={() => setCmdOpen(true)}
              title="Quick Search (Ctrl+K)"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200/80 bg-slate-100/70 px-3 text-xs font-medium text-slate-600 transition-colors hover:border-electric-400 hover:text-slate-900 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5 text-electric-500" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden font-mono text-[10px] text-slate-400 md:inline">⌘K</span>
            </button>
            <button
              onClick={toggleLanguage}
              title="Switch English / Hindi"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Languages className="h-4 w-4" />
              <span className="uppercase">{lang}</span>
            </button>
            <button
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Sun className="h-4 w-4 dark:hidden" />
              <Moon className="hidden h-4 w-4 dark:block" />
            </button>
            <button
              onClick={() => navigate('settings')}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl px-2 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {userDoc?.photoURL ? (
                <img
                  src={userDoc.photoURL}
                  alt={userDoc.name}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-lg object-cover"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-electric-500 text-xs font-bold text-white">
                  {(userDoc?.name?.[0] || 'L').toUpperCase()}
                </div>
              )}
              <span className="hidden max-w-[120px] truncate sm:inline">{userDoc?.name}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 lg:p-8 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Compact Mobile Thumb-Zone Bottom Navigation (<= 64px) */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 lg:hidden print:hidden"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeRoute === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => navigate(tab.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
                active
                  ? 'text-electric-500 dark:text-sky-400'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      <OfflineIndicator />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} onNavigate={navigate} />
    </div>
  );
}
