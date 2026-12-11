import React, {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {useApp} from '@/context/AuthContext';
import {TRACKS} from '@/data/roadmaps';
import {resetUserPlan, seedWeeklyProjects, updateUserProfile} from '@/lib/firebase/firestore';
import {Language, ThemeMode, TrackId} from '@/types';
import {Button, Card, Input, Select} from '@/components/ui/primitives';

const settingsSchema = z.object({
  name: z.string().min(2, 'Name is required').max(100),
  photoURL: z.string().max(500).optional(),
  college: z.string().max(150).optional(),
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

export function SettingsPage() {
  const {userDoc} = useApp();
  const [savedMsg, setSavedMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const {
    register,
    handleSubmit,
    formState: {errors, isSubmitting},
  } = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema) as never,
    values: userDoc
      ? {
          name: userDoc.name,
          photoURL: userDoc.photoURL || '',
          college: userDoc.college || '',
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

  const onSubmit = async (vals: z.infer<typeof settingsSchema>) => {
    const nextTrack = vals.learningTrack as TrackId;
    await updateUserProfile(userDoc.uid, {
      name: vals.name,
      photoURL: vals.photoURL || '',
      college: vals.college || '',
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
        <h1 className="font-display text-2xl font-bold">Profile & Settings</h1>
        <p className="text-sm text-slate-500">
          Configure your profile, learning track, language (English / हिन्दी), theme, and notification preferences.
        </p>
      </div>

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
                Learning Track
              </label>
              <Select {...register('learningTrack')}>
                {TRACKS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </Select>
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
