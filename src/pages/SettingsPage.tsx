import React, {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {ArrowRight, CheckCircle2, Compass, GraduationCap} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {getTrackDefinition, TRACKS} from '@/data/roadmaps';
import {
  resetUserPlan,
  seedWeeklyProjects,
  switchLearningTrack,
  updateUserProfile,
} from '@/lib/firebase/firestore';
import {Language, ThemeMode, TrackId} from '@/types';
import {NavRoute} from '@/components/layout/AppShell';
import {Button, Card, Input, Select, StatusLabel} from '@/components/ui/primitives';

const settingsSchema = z.object({
  name: z.string().min(2, 'Name is required').max(100),
  photoURL: z.string().max(500).optional(),
  college: z.string().max(150).optional(),
  program: z.string().max(100).optional(),
  targetOutcome: z.string().max(200).optional(),
  portfolioUrl: z.string().max(500).optional(),
  resumeProgress: z.coerce.number().min(0).max(100),
  learningTrack: z.string(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format'),
  dailyFocusMinutes: z.coerce.number().min(10).max(720),
  dailyPracticeQuestions: z.coerce.number().min(0).max(500),
  language: z.enum(['en', 'hi']),
  theme: z.enum(['light', 'dark', 'system']),
  dailyReminders: z.boolean(),
  revisionReminders: z.boolean(),
});

export function SettingsPage({onNavigate}: {onNavigate?: (route: NavRoute) => void}) {
  const {userDoc} = useApp();
  const [savedMsg, setSavedMsg] = useState('');
  const [courseMsg, setCourseMsg] = useState('');
  const [switchingCourse, setSwitchingCourse] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: {errors, isSubmitting},
  } = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema) as never,
    values: userDoc
      ? {
          name: userDoc.name,
          photoURL: userDoc.photoURL || '',
          college: userDoc.college || '',
          program: userDoc.program || 'Self-Directed Cohort',
          targetOutcome: userDoc.targetOutcome || 'Internship & Placement Readiness',
          portfolioUrl: userDoc.portfolioUrl || '',
          resumeProgress: userDoc.resumeProgress ?? 20,
          learningTrack: userDoc.learningTrack,
          startDate: userDoc.startDate,
          dailyFocusMinutes: userDoc.dailyFocusMinutes,
          dailyPracticeQuestions: userDoc.dailyPracticeQuestions ?? 5,
          language: userDoc.language,
          theme: userDoc.theme,
          dailyReminders: userDoc.dailyReminders,
          revisionReminders: userDoc.revisionReminders,
        }
      : undefined,
  });

  if (!userDoc) return null;

  const activeTrack = getTrackDefinition(userDoc.learningTrack);
  const formSelectedTrack = getTrackDefinition((watch('learningTrack') as TrackId) || userDoc.learningTrack);

  const handleInstantCourseSwitch = async (nextTrack: TrackId) => {
    if (nextTrack === userDoc.learningTrack || switchingCourse) return;
    setSwitchingCourse(true);
    setCourseMsg('');
    try {
      setValue('learningTrack', nextTrack, {shouldDirty: false});
      await switchLearningTrack(userDoc.uid, nextTrack, userDoc.startDate);
      const nextDef = getTrackDefinition(nextTrack);
      setCourseMsg(`Switched active course to ${nextDef.name}. Your 90-day roadmap and weekly projects are updated.`);
      setTimeout(() => setCourseMsg(''), 4000);
    } finally {
      setSwitchingCourse(false);
    }
  };

  const onSubmit = async (vals: z.infer<typeof settingsSchema>) => {
    const nextTrack = vals.learningTrack as TrackId;
    await updateUserProfile(userDoc.uid, {
      name: vals.name,
      photoURL: vals.photoURL || '',
      college: vals.college || '',
      program: vals.program || 'Self-Directed Cohort',
      targetOutcome: vals.targetOutcome || 'Internship & Placement Readiness',
      portfolioUrl: vals.portfolioUrl || '',
      resumeProgress: vals.resumeProgress,
      learningTrack: nextTrack,
      startDate: vals.startDate,
      dailyFocusMinutes: vals.dailyFocusMinutes,
      dailyPracticeQuestions: vals.dailyPracticeQuestions,
      language: vals.language as Language,
      theme: vals.theme as ThemeMode,
      dailyReminders: vals.dailyReminders,
      revisionReminders: vals.revisionReminders,
    });
    if (nextTrack !== userDoc.learningTrack) {
      await seedWeeklyProjects(userDoc.uid, nextTrack, vals.startDate);
    }
    setSavedMsg('Profile and settings saved.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleRestart = async () => {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    await resetUserPlan(userDoc.uid);
    setConfirmReset(false);
    setSavedMsg('Your 90-day plan has been restarted from Day 1.');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">
          <span className="text-gradient-futuristic">Profile &amp; Settings</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
          Switch your 90-day course curriculum, manage profile details, set daily goals, and customize language or theme.
        </p>
      </div>

      {/* Course Selection & Curriculum Overview */}
      <Card glow className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB]/20 to-[#22D3EE]/20 text-[#2563EB] dark:text-[#22D3EE]">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-bold">Course & 90-Day Curriculum</h2>
                <StatusLabel tone="success">
                  <CheckCircle2 className="h-3.5 w-3.5" /> {activeTrack.name}
                </StatusLabel>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">{activeTrack.tagline}</p>
            </div>
          </div>
          {onNavigate && (
            <Button type="button" size="sm" variant="outline" onClick={() => onNavigate('tracks')}>
              <Compass className="h-4 w-4 text-electric-500" />
              <span>Browse 13-Week Syllabi</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label
              htmlFor="profile-course-select"
              className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Select Active Course (Switches 90-Day Roadmap & Projects)
            </label>
            <Select
              id="profile-course-select"
              value={userDoc.learningTrack}
              disabled={switchingCourse}
              onChange={(e) => void handleInstantCourseSwitch(e.target.value as TrackId)}
              aria-label="Course selection dropdown"
            >
              {TRACKS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.name} — {tr.tagline}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
          <span className="font-semibold text-slate-800 dark:text-slate-100">Capstone Project: </span>
          {activeTrack.capstone}
        </div>

        {courseMsg && (
          <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">{courseMsg}</p>
        )}
      </Card>

      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Full Name
              </label>
              <Input {...register('name')} />
              {errors.name && <p className="mt-1 text-xs text-rose-500">{errors.name.message}</p>}
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Profile Picture URL
              </label>
              <Input placeholder="https://..." {...register('photoURL')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                College / Organization
              </label>
              <Input {...register('college')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Cohort / Program
              </label>
              <Input placeholder="Self-Directed Cohort" {...register('program')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Target Career Outcome
              </label>
              <Input placeholder="Internship & Placement Readiness" {...register('targetOutcome')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Portfolio URL
              </label>
              <Input placeholder="https://..." {...register('portfolioUrl')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Resume Progress (%)
              </label>
              <Input type="number" min={0} max={100} {...register('resumeProgress')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Course / Learning Track
              </label>
              <Select {...register('learningTrack')}>
                {TRACKS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
              <p className="mt-1 text-[11px] text-slate-400">{formSelectedTrack.tagline}</p>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Plan Start Date
              </label>
              <Input type="date" {...register('startDate')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Daily Focus Goal (minutes)
              </label>
              <Input type="number" min={10} max={720} {...register('dailyFocusMinutes')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Daily Practice Goal (questions)
              </label>
              <Input type="number" min={0} max={500} {...register('dailyPracticeQuestions')} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Preferred Language
              </label>
              <Select {...register('language')}>
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Appearance
              </label>
              <Select {...register('theme')}>
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </div>
          </div>

          <div className="space-y-2 pt-2">
            <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" {...register('dailyReminders')} className="h-4 w-4 accent-electric-500" />
              <span>Enable daily learning goal reminders</span>
            </label>
            <label className="flex min-h-[36px] cursor-pointer items-center gap-2.5 text-sm">
              <input type="checkbox" {...register('revisionReminders')} className="h-4 w-4 accent-electric-500" />
              <span>Enable spaced-repetition flashcard reminders</span>
            </label>
          </div>

          <div className="flex items-center gap-4 pt-2">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : 'Save Settings'}
            </Button>
            {savedMsg && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {savedMsg}
              </span>
            )}
          </div>
        </form>
      </Card>

      <Card className="border-rose-500/30">
        <h2 className="font-display text-base font-bold text-rose-600 dark:text-rose-400">
          Restart 90-Day Plan
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Clears daily tracker logs, focus history, and weekly reviews while preserving your notes,
          flashcards, and saved resources.
        </p>
        <div className="mt-4 flex gap-3">
          <Button variant="danger" size="sm" onClick={handleRestart}>
            {confirmReset ? 'Click Again to Confirm Reset' : 'Restart Learning Plan'}
          </Button>
          {confirmReset && (
            <Button variant="outline" size="sm" onClick={() => setConfirmReset(false)}>
              Cancel
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
