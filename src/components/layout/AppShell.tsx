import React, {useEffect, useRef, useState} from 'react';
import {AnimatePresence, motion} from 'motion/react';
import {
  Award,
  BarChart3,
  BookOpen,
  Bot,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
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
  Trophy,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {TRACKS} from '@/data/roadmaps';
import {computeBadges} from '@/lib/calculations';
import {switchLearningTrack, updateUserProfile} from '@/lib/firebase/firestore';
import {DictKey, t} from '@/lib/i18n';
import {cn} from '@/lib/utils';
import {TrackId} from '@/types';
import {CommandPalette} from '@/components/command/CommandPalette';
import {OfflineIndicator, PWAInstallButton} from '@/components/pwa/PWAInstallButton';
import {CelebrationBurst, FLUID_EASE, PageTransition} from '@/components/ui/motion';
import {Badge3D} from '@/components/ui/spatial3d';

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

interface CelebrationToast {
  id: number;
  title: string;
  subtitle: string;
  major: boolean;
}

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
  const [collapsed, setCollapsed] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [switchingTrack, setSwitchingTrack] = useState(false);
  const [celebrationKey, setCelebrationKey] = useState(0);
  const [toast, setToast] = useState<CelebrationToast | null>(null);

  const prevStatsRef = useRef<{
    uid: string;
    totalXp: number;
    level: number;
    unlockedIds: Set<string>;
  } | null>(null);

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

  // Real-event celebration watcher: triggers only on genuine live gains after hydration
  useEffect(() => {
    if (!userDoc || !stats) return;
    const unlockedIds = new Set(computeBadges(stats).filter((b) => b.unlocked).map((b) => b.id));
    const prev = prevStatsRef.current;

    if (!prev || prev.uid !== userDoc.uid) {
      prevStatsRef.current = {
        uid: userDoc.uid,
        totalXp: stats.totalXp,
        level: stats.levelInfo.level,
        unlockedIds,
      };
      return;
    }

    const newlyUnlocked = [...unlockedIds].filter((id) => !prev.unlockedIds.has(id));
    const leveledUp = stats.levelInfo.level > prev.level;
    const xpDelta = stats.totalXp - prev.totalXp;

    if (leveledUp) {
      const id = Date.now();
      setCelebrationKey(id);
      setToast({
        id,
        title: `Level ${stats.levelInfo.level}: ${stats.levelInfo.name}`,
        subtitle: `Total ${stats.totalXp} XP reached`,
        major: true,
      });
    } else if (newlyUnlocked.length > 0) {
      const badgeTitle =
        computeBadges(stats).find((b) => b.id === newlyUnlocked[0])?.title || 'Achievement Unlocked';
      const id = Date.now();
      setCelebrationKey(id);
      setToast({
        id,
        title: badgeTitle,
        subtitle: 'New milestone badge unlocked',
        major: true,
      });
    } else if (xpDelta > 0) {
      const id = Date.now();
      setToast({
        id,
        title: `+${xpDelta} XP Earned`,
        subtitle: `Total ${stats.totalXp} XP · Level ${stats.levelInfo.level}`,
        major: false,
      });
    }

    prevStatsRef.current = {
      uid: userDoc.uid,
      totalXp: stats.totalXp,
      level: stats.levelInfo.level,
      unlockedIds,
    };
  }, [userDoc, stats]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), toast.major ? 4600 : 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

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

  const renderSidebarBody = (isMobileDrawer = false) => {
    const isCompact = !isMobileDrawer && collapsed;
    return (
      <div className="glass-sidebar flex h-full flex-col p-3.5 text-slate-100">
        <div className={cn('mb-5 flex items-center', isCompact ? 'justify-center' : 'justify-between px-1.5')}>
          <button
            onClick={() => navigate('dashboard')}
            className="group flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22D3EE]"
            title="90 Day Command Center"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#0EA5E9] to-[#8B5CF6] font-display text-base font-extrabold text-white shadow-md shadow-blue-600/35 transition-transform duration-200 group-hover:scale-105">
              90
            </div>
            {!isCompact && (
              <span className="font-display text-sm font-bold tracking-tight whitespace-nowrap text-white">
                Command Center
              </span>
            )}
          </button>

          {isMobileDrawer ? (
            <button
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              title={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
              className={cn(
                'hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white lg:inline-flex',
                isCompact && 'absolute -right-3.5 top-6 z-40 border border-[#26344D] bg-[#0B1530] shadow-md',
              )}
            >
              {isCompact ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
            </button>
          )}
        </div>

        {userDoc && !isCompact && (
          <div className="mb-4 px-1">
            <label
              htmlFor={isMobileDrawer ? 'mobile-course-select' : 'sidebar-course-select'}
              className="mb-1.5 block text-[11px] font-medium text-slate-400"
            >
              Active Course
            </label>
            <select
              id={isMobileDrawer ? 'mobile-course-select' : 'sidebar-course-select'}
              value={userDoc.learningTrack}
              disabled={switchingTrack}
              onChange={(e) => void handleCourseChange(e.target.value as TrackId)}
              aria-label="Select active course"
              className="min-h-[38px] w-full cursor-pointer rounded-xl border border-[#26344D] bg-[#101A30]/90 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:border-[#0EA5E9]/60 focus:border-[#22D3EE] focus:outline-none disabled:opacity-60"
            >
              {TRACKS.map((tr) => (
                <option key={tr.id} value={tr.id} className="bg-[#0B1530] text-white">
                  {tr.name}
                </option>
              ))}
            </select>
          </div>
        )}

        <nav className="sidebar-3d-shell flex-1 space-y-1 overflow-y-auto pr-0.5" aria-label="Primary Navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                title={isCompact ? t(item.key, lang) : undefined}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group relative flex min-h-[40px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all duration-150 whitespace-nowrap',
                  isCompact && 'justify-center px-0',
                  active ? 'text-white' : 'text-slate-300/90 hover:translate-x-0.5 hover:text-white',
                )}
              >
                {active && (
                  <motion.span
                    layoutId={isMobileDrawer ? 'mobile-nav-indicator' : 'desktop-nav-indicator'}
                    transition={{type: 'spring', stiffness: 420, damping: 34}}
                    className="nav-3d-active absolute inset-0 rounded-xl bg-gradient-to-r from-[#2563EB] via-[#1D6FE8] to-[#0EA5E9]"
                    aria-hidden="true"
                  />
                )}
                {!active && (
                  <span
                    className="absolute inset-0 rounded-xl bg-white/0 transition-colors duration-150 group-hover:bg-white/[0.06]"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={cn(
                    'relative z-10 h-4 w-4 shrink-0 transition-transform duration-150 group-hover:scale-110',
                    active ? 'text-white' : 'text-slate-400 group-hover:text-[#22D3EE]',
                  )}
                />
                {!isCompact && (
                  <span className="relative z-10 truncate">{t(item.key, lang)}</span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="mt-4 space-y-2 border-t border-white/10 pt-3.5">
          {!isCompact && <PWAInstallButton label={t('installApp', lang)} />}
          <button
            onClick={logout}
            title={isCompact ? t('logout', lang) : undefined}
            className={cn(
              'flex min-h-[40px] w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-300 transition-colors hover:bg-white/[0.07] hover:text-white',
              isCompact && 'justify-center px-0',
            )}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!isCompact && <span>{t('logout', lang)}</span>}
          </button>
        </div>
      </div>
    );
  };

  const activeNavDef = NAV_ITEMS.find((n) => n.id === activeRoute);

  return (
    <div className="relative flex min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      {/* Lightweight ambient gradient lighting layer */}
      <div className="ambient-layer" aria-hidden="true">
        <div className="ambient-orb ambient-orb-primary" />
        <div className="ambient-orb ambient-orb-secondary" />
        <div className="ambient-orb ambient-orb-tertiary" />
      </div>

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          'sticky top-0 z-30 hidden h-screen shrink-0 transition-[width] duration-[250ms] ease-out lg:block print:hidden',
          collapsed ? 'w-[74px]' : 'w-64',
        )}
      >
        {renderSidebarBody(false)}
      </aside>

      {/* Mobile Animated Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <motion.div
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.2}}
              className="fixed inset-0 bg-[#080d1c]/70 backdrop-blur-xs"
              onClick={() => setMobileOpen(false)}
            />
            <motion.div
              initial={{x: '-100%'}}
              animate={{x: 0}}
              exit={{x: '-100%'}}
              transition={{duration: 0.26, ease: FLUID_EASE}}
              className="relative z-10 h-full w-72 max-w-[82vw] shrink-0 shadow-2xl"
            >
              {renderSidebarBody(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Shell */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Translucent Glass Top Header Bar */}
        <header className="glass-nav sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b px-4 lg:px-8 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <button
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl transition-colors hover:bg-slate-200/60 dark:hover:bg-[#14223D] lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="truncate font-display font-bold text-slate-900 dark:text-[#F8FAFC]">
                {activeNavDef ? t(activeNavDef.key, lang) : 'Dashboard'}
              </span>
              <span className="hidden text-slate-400 sm:inline" aria-hidden="true">
                /
              </span>
              <span className="hidden font-mono text-xs tabular-nums text-slate-500 dark:text-[#94A3B8] sm:inline whitespace-nowrap">
                {t('day', lang)} {stats?.currentDay ?? 1} of 90 · {stats?.levelInfo.name} ·{' '}
                {stats?.totalXp ?? 0} XP
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {userDoc && (
              <div className="hidden items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white/60 px-2.5 transition-colors hover:border-electric-400/60 dark:border-[#26344D] dark:bg-[#101A30]/75 sm:inline-flex">
                <Compass className="h-3.5 w-3.5 shrink-0 text-[#0EA5E9]" />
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
                      className="bg-white text-slate-900 dark:bg-[#0B1530] dark:text-white"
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
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-slate-200/80 bg-white/60 px-3 text-xs font-medium text-slate-600 transition-all hover:border-electric-400/60 hover:text-slate-900 dark:border-[#26344D] dark:bg-[#101A30]/75 dark:text-[#94A3B8] dark:hover:border-[#0EA5E9]/60 dark:hover:text-white whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5 text-[#0EA5E9]" />
              <span className="hidden sm:inline">Search</span>
              <span className="hidden font-mono text-[10px] text-slate-400 md:inline">⌘K</span>
            </button>
            <button
              onClick={toggleLanguage}
              title="Switch English / Hindi"
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-[#14223D] whitespace-nowrap shrink-0"
            >
              <Languages className="h-4 w-4" />
              <span className="uppercase">{lang}</span>
            </button>
            <button
              onClick={toggleTheme}
              aria-label="Toggle light or dark mode"
              className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl text-slate-700 transition-colors hover:bg-slate-200/60 dark:text-slate-200 dark:hover:bg-[#14223D]"
            >
              <Sun className="h-4 w-4 dark:hidden" />
              <Moon className="hidden h-4 w-4 dark:block" />
            </button>
            <button
              onClick={() => navigate('settings')}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl px-2 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/60 dark:text-slate-100 dark:hover:bg-[#14223D] whitespace-nowrap shrink-0"
            >
              {userDoc?.photoURL ? (
                <img
                  src={userDoc.photoURL}
                  alt={userDoc.name}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-lg object-cover ring-1 ring-white/15"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[#2563EB] to-[#0EA5E9] text-xs font-bold text-white">
                  {(userDoc?.name?.[0] || 'L').toUpperCase()}
                </div>
              )}
              <span className="hidden max-w-[120px] truncate sm:inline">{userDoc?.name}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 lg:p-8 lg:pb-10">
          <PageTransition routeKey={activeRoute}>{children}</PageTransition>
        </main>
      </div>

      {/* Compact Mobile Thumb-Zone Bottom Navigation (<= 64px) */}
      <nav
        aria-label="Mobile Quick Navigation"
        className="glass-nav fixed bottom-0 left-0 right-0 z-40 grid h-16 grid-cols-4 border-t lg:hidden print:hidden"
      >
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeRoute === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => navigate(tab.id)}
              className={cn(
                'relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors',
                active
                  ? 'text-[#2563EB] dark:text-[#22D3EE]'
                  : 'text-slate-500 dark:text-slate-400',
              )}
            >
              {active && (
                <motion.span
                  layoutId="bottom-tab-bar"
                  transition={{type: 'spring', stiffness: 450, damping: 35}}
                  className="absolute top-0 h-0.5 w-10 rounded-full bg-gradient-to-r from-[#2563EB] to-[#22D3EE]"
                  aria-hidden="true"
                />
              )}
              <Icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Real-event Gamification Toast & Celebration Confetti */}
      <CelebrationBurst triggerKey={celebrationKey} />
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{opacity: 0, y: 20, scale: 0.96}}
            animate={{opacity: 1, y: 0, scale: 1}}
            exit={{opacity: 0, y: 12, scale: 0.96}}
            transition={{duration: 0.24, ease: FLUID_EASE}}
            className="holo-glass fixed bottom-20 right-4 z-[70] flex max-w-xs items-center gap-3 rounded-2xl px-4 py-3 lg:bottom-6 lg:right-6 print:hidden"
          >
            {toast.major ? (
              <Badge3D unlocked variant="gold" icon={Trophy} size="sm" />
            ) : (
              <div className="xp-crystal-3d flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white">
                <Zap className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-slate-900 dark:text-white">
                {toast.title}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-[#94A3B8] tabular-nums">
                {toast.subtitle}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <OfflineIndicator />
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} onNavigate={navigate} />
    </div>
  );
}
