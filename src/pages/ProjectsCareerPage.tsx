import React, {useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {Briefcase, FolderGit2, Trash2} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {
  removeDocItem,
  saveInternship,
  saveWeeklyReview,
  updateProject,
  updateUserProfile,
} from '@/lib/firebase/firestore';
import {getTodayISO} from '@/lib/utils';
import {InternshipStatus, ProjectStatus} from '@/types';
import {Button, Card, Input, ProgressBar, Select, Textarea} from '@/components/ui/primitives';

const jobSchema = z.object({
  company: z.string().min(1, 'Company required').max(120),
  role: z.string().min(1, 'Role required').max(120),
  status: z.enum(['Wishlist', 'Applied', 'Assignment', 'Interview', 'Offer', 'Rejected']),
  link: z.string().max(500).optional(),
});

export function ProjectsCareerPage() {
  const {userDoc, projects, internships, weeklyReviews} = useApp();
  const [reviewWeek, setReviewWeek] = useState(1);
  const [reviewDraft, setReviewDraft] = useState<{
    biggestWin?: string;
    challenges?: string;
    nextWeekGoal?: string;
    confidence?: number;
  }>({});
  const [reviewSaved, setReviewSaved] = useState('');

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<z.infer<typeof jobSchema>>({
    resolver: zodResolver(jobSchema),
    defaultValues: {status: 'Applied'},
  });

  if (!userDoc) return null;

  const activeReview = weeklyReviews.find((w) => w.week === reviewWeek);

  const addJob = async (vals: z.infer<typeof jobSchema>) => {
    await saveInternship(userDoc.uid, {
      ...vals,
      appliedDate: getTodayISO(),
    });
    reset({company: '', role: '', status: 'Applied', link: ''});
  };

  const updateSkill = async (idx: number, currentVal: number) => {
    const next = userDoc.skills.map((s, i) =>
      i === idx ? {...s, current: Math.max(1, Math.min(5, currentVal))} : s,
    );
    await updateUserProfile(userDoc.uid, {skills: next});
  };

  const handleSaveReview = async () => {
    await saveWeeklyReview(
      userDoc.uid,
      reviewWeek,
      {
        biggestWin: reviewDraft.biggestWin ?? activeReview?.biggestWin ?? '',
        challenges: reviewDraft.challenges ?? activeReview?.challenges ?? '',
        nextWeekGoal: reviewDraft.nextWeekGoal ?? activeReview?.nextWeekGoal ?? '',
        confidence: reviewDraft.confidence ?? activeReview?.confidence ?? 7,
      },
      activeReview,
    );
    setReviewSaved(`Week ${reviewWeek} review saved.`);
    setTimeout(() => setReviewSaved(''), 3000);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold">Projects, Skills & Career Hub</h1>
        <p className="text-sm text-slate-500">
          Manage weekly projects, self-assess skills, record weekly reviews, and track internship applications.
        </p>
      </div>

      {/* Weekly Projects */}
      <Card>
        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-bold">
          <FolderGit2 className="h-5 w-5 text-electric-500" /> 13-Week Project Tracker
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800">
                <th className="py-2.5 pr-3">Week</th>
                <th className="py-2.5 pr-3">Project Deliverable</th>
                <th className="py-2.5 pr-3">Deadline</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5">Repository / Demo URL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {projects.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 pr-3 font-mono font-bold tabular-nums">W{p.week}</td>
                  <td className="py-3 pr-3">
                    <p className="font-medium">{p.title}</p>
                    <p className="text-xs text-slate-400">{p.description}</p>
                  </td>
                  <td className="py-3 pr-3 font-mono text-xs text-slate-500 tabular-nums">
                    {p.deadline}
                  </td>
                  <td className="py-3 pr-3">
                    <Select
                      value={p.status}
                      onChange={(e) =>
                        updateProject(userDoc.uid, p.id, {
                          status: e.target.value as ProjectStatus,
                        })
                      }
                      className="min-w-[135px] text-xs"
                    >
                      <option value="Not Started">Not Started</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Done">Done</option>
                    </Select>
                  </td>
                  <td className="py-3">
                    <Input
                      className="min-w-[180px] text-xs"
                      placeholder="https://github.com/..."
                      defaultValue={p.repoUrl || ''}
                      onBlur={(e) => updateProject(userDoc.uid, p.id, {repoUrl: e.target.value})}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Skill Assessment + Weekly Review */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Skill Self-Assessment (1–5)</h2>
            <span className="text-xs text-slate-500">Feeds Analytics Radar</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {userDoc.skills.map((s, idx) => (
              <div key={s.name} className="flex items-center justify-between gap-4 py-2.5">
                <div>
                  <p className="text-sm font-medium">{s.name}</p>
                  <p className="font-mono text-xs text-slate-400 tabular-nums">
                    Start {s.start} · Target {s.target}
                  </p>
                </div>
                <Input
                  type="number"
                  min={1}
                  max={5}
                  value={s.current}
                  onChange={(e) => updateSkill(idx, Number(e.target.value))}
                  className="w-20 text-center font-mono tabular-nums"
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold">Weekly Retrospective</h2>
            <Select
              value={reviewWeek}
              onChange={(e) => {
                setReviewWeek(Number(e.target.value));
                setReviewDraft({});
              }}
              className="w-32"
            >
              {Array.from({length: 13}, (_, i) => (
                <option key={i + 1} value={i + 1}>
                  Week {i + 1}
                </option>
              ))}
            </Select>
          </div>
          <Input
            key={`win-${reviewWeek}`}
            placeholder="Biggest win this week..."
            defaultValue={activeReview?.biggestWin || ''}
            onChange={(e) => setReviewDraft((d) => ({...d, biggestWin: e.target.value}))}
          />
          <Textarea
            key={`chal-${reviewWeek}`}
            placeholder="Roadblocks or concepts to review..."
            defaultValue={activeReview?.challenges || ''}
            onChange={(e) => setReviewDraft((d) => ({...d, challenges: e.target.value}))}
          />
          <Input
            key={`next-${reviewWeek}`}
            placeholder="Top priority for next week..."
            defaultValue={activeReview?.nextWeekGoal || ''}
            onChange={(e) => setReviewDraft((d) => ({...d, nextWeekGoal: e.target.value}))}
          />
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              Confidence (1–10):
              <Input
                type="number"
                min={1}
                max={10}
                key={`conf-${reviewWeek}`}
                defaultValue={activeReview?.confidence ?? 7}
                onChange={(e) =>
                  setReviewDraft((d) => ({...d, confidence: Number(e.target.value) || 7}))
                }
                className="w-20 text-center font-mono tabular-nums"
              />
            </label>
            <Button size="sm" onClick={handleSaveReview}>
              Save Review
            </Button>
          </div>
          {reviewSaved && (
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {reviewSaved}
            </p>
          )}
        </Card>
      </div>

      {/* Resume & Portfolio + Internship Tracker */}
      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Briefcase className="h-5 w-5 text-electric-500" /> Internship & Career Pipeline
            </h2>
            <p className="text-xs text-slate-500">
              Track applications alongside your resume and portfolio readiness.
            </p>
          </div>
          <div className="w-full max-w-xs space-y-1">
            <div className="flex justify-between text-xs font-medium tabular-nums">
              <span>Resume & Portfolio Readiness</span>
              <span>{userDoc.resumeProgress}%</span>
            </div>
            <ProgressBar value={userDoc.resumeProgress} />
          </div>
        </div>

        <form onSubmit={handleSubmit(addJob)} className="grid grid-cols-1 gap-3 md:grid-cols-5">
          <div>
            <Input placeholder="Company" {...register('company')} />
            {errors.company && <p className="mt-1 text-xs text-rose-500">{errors.company.message}</p>}
          </div>
          <div>
            <Input placeholder="Role" {...register('role')} />
            {errors.role && <p className="mt-1 text-xs text-rose-500">{errors.role.message}</p>}
          </div>
          <Select {...register('status')}>
            {['Wishlist', 'Applied', 'Assignment', 'Interview', 'Offer', 'Rejected'].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
          <Input placeholder="Job posting URL (optional)" {...register('link')} />
          <Button type="submit" disabled={isSubmitting}>
            Add Application
          </Button>
        </form>

        {internships.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">
            No internship or job applications logged yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {internships.map((job) => (
              <div
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white">
                    {job.company} · <span className="font-normal text-slate-500">{job.role}</span>
                  </p>
                  <p className="text-xs text-slate-400">Applied {job.appliedDate}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Select
                    value={job.status}
                    onChange={(e) =>
                      saveInternship(
                        userDoc.uid,
                        {status: e.target.value as InternshipStatus},
                        job.id,
                      )
                    }
                    className="w-36 text-xs"
                  >
                    {['Wishlist', 'Applied', 'Assignment', 'Interview', 'Offer', 'Rejected'].map(
                      (s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ),
                    )}
                  </Select>
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Delete application"
                    onClick={() => removeDocItem(userDoc.uid, 'internships', job.id)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-500" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
