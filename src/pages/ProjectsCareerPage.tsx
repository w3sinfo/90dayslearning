import React, {useEffect, useState} from 'react';
import {useForm} from 'react-hook-form';
import {zodResolver} from '@hookform/resolvers/zod';
import {z} from 'zod';
import {
  Briefcase,
  Check,
  Copy,
  Eye,
  FileText,
  FolderGit2,
  Globe,
  Printer,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {getTrackDefinition} from '@/data/roadmaps';
import {
  fetchPublicPortfolio,
  publishPublicPortfolio,
  removeDocItem,
  saveInternship,
  saveWeeklyReview,
  updateProject,
  updateUserProfile,
} from '@/lib/firebase/firestore';
import {getTodayISO} from '@/lib/utils';
import {InternshipStatus, ProjectStatus, ResumeGeneratorResult} from '@/types';
import {Button, Card, Input, ProgressBar, Select, StatusLabel, Textarea} from '@/components/ui/primitives';

const jobSchema = z.object({
  company: z.string().min(1, 'Company required').max(120),
  role: z.string().min(1, 'Role required').max(120),
  status: z.enum(['Wishlist', 'Applied', 'Assignment', 'Interview', 'Offer', 'Rejected']),
  link: z.string().max(500).optional(),
});

export function ProjectsCareerPage({
  onPreviewPortfolio,
}: {
  onPreviewPortfolio?: (uid: string) => void;
}) {
  const {userDoc, stats, projects, internships, weeklyReviews} = useApp();
  const [reviewWeek, setReviewWeek] = useState(1);
  const [reviewDraft, setReviewDraft] = useState<{
    biggestWin?: string;
    challenges?: string;
    nextWeekGoal?: string;
    confidence?: number;
  }>({});
  const [reviewSaved, setReviewSaved] = useState('');

  const [targetJd, setTargetJd] = useState('');
  const [generatingResume, setGeneratingResume] = useState(false);
  const [resumeError, setResumeError] = useState('');
  const [resumeData, setResumeData] = useState<ResumeGeneratorResult | null>(null);
  const [publishingPortfolio, setPublishingPortfolio] = useState(false);
  const [portfolioIsPublic, setPortfolioIsPublic] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: {errors, isSubmitting},
  } = useForm<z.infer<typeof jobSchema>>({
    resolver: zodResolver(jobSchema),
    defaultValues: {status: 'Applied'},
  });

  useEffect(() => {
    if (!userDoc?.uid) return;
    fetchPublicPortfolio(userDoc.uid)
      .then((pub) => {
        if (pub) setPortfolioIsPublic(Boolean(pub.isPublic));
      })
      .catch(() => {});
  }, [userDoc?.uid]);

  if (!userDoc || !stats) return null;

  const track = getTrackDefinition(userDoc.learningTrack);
  const totalFocusHours = Math.round((stats.totalFocusMinutes / 60) * 10) / 10;
  const activeReview = weeklyReviews.find((w) => w.week === reviewWeek);
  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/?portfolio=${userDoc.uid}` : '';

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

  const handleGenerateResume = async () => {
    setGeneratingResume(true);
    setResumeError('');
    try {
      const res = await fetch('/api/career/resume', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          profile: {
            name: userDoc.name,
            track: track.name,
            program: userDoc.program,
            college: userDoc.college,
            targetOutcome: userDoc.targetOutcome,
            skills: userDoc.skills,
          },
          stats: {
            doneDays: stats.doneDays,
            currentStreak: stats.currentStreak,
            totalXp: stats.totalXp,
            totalFocusHours,
            level: stats.levelInfo.name,
          },
          projects: projects.map((p) => ({
            week: p.week,
            title: p.title,
            description: p.description,
            status: p.status,
            repoUrl: p.repoUrl,
            liveUrl: p.liveUrl,
            learnings: p.learnings,
          })),
          internships: internships.map((j) => ({
            company: j.company,
            role: j.role,
            status: j.status,
          })),
          targetJobDescription: targetJd,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate AI resume.');
      }
      setResumeData(data.resume as ResumeGeneratorResult);
    } catch (err: unknown) {
      setResumeError(err instanceof Error ? err.message : 'Failed to generate AI resume.');
    } finally {
      setGeneratingResume(false);
    }
  };

  const handlePublishPortfolio = async (makePublic: boolean) => {
    setPublishingPortfolio(true);
    setResumeError('');
    try {
      const completedProjects = (
        resumeData?.projectBullets?.length
          ? resumeData.projectBullets.map((pb, idx) => {
              const matched = projects.find(
                (p) => p.title.toLowerCase() === pb.projectTitle.toLowerCase(),
              );
              return {
                title: pb.projectTitle,
                week: matched?.week ?? idx + 1,
                repoUrl: matched?.repoUrl,
                liveUrl: matched?.liveUrl,
                bullets: pb.bullets,
                techStack: pb.techStack,
              };
            })
          : projects
              .filter((p) => p.status !== 'Not Started')
              .slice(0, 6)
              .map((p) => ({
                title: p.title,
                week: p.week,
                repoUrl: p.repoUrl,
                liveUrl: p.liveUrl,
                bullets: [p.description || `Completed Week ${p.week} deliverable in ${track.name}.`],
                techStack: userDoc.skills.slice(0, 4).map((s) => s.name),
              }))
      ).slice(0, 20);

      await publishPublicPortfolio(userDoc.uid, {
        displayName: userDoc.name,
        photoURL: userDoc.photoURL,
        college: userDoc.college,
        program: userDoc.program,
        trackName: track.name,
        learningTrack: userDoc.learningTrack,
        headline:
          resumeData?.headline ||
          `${track.name} Builder · ${stats.doneDays}/90 Days Completed`,
        summary:
          resumeData?.professionalSummary ||
          `Focused ${track.name} engineer completing structured daily sprints, technical quizzes, and weekly deliverables (${totalFocusHours} focus hours, ${stats.currentStreak}-day streak).`,
        targetOutcome: userDoc.targetOutcome,
        doneDays: stats.doneDays,
        currentStreak: stats.currentStreak,
        totalXp: stats.totalXp,
        levelName: stats.levelInfo.name,
        totalFocusHours,
        skills: userDoc.skills,
        completedProjects,
        isPublic: makePublic,
      });

      setPortfolioIsPublic(makePublic);
      if (makePublic && shareUrl) {
        await updateUserProfile(userDoc.uid, {portfolioUrl: shareUrl});
      }
    } catch (err: unknown) {
      setResumeError(err instanceof Error ? err.message : 'Failed to update public portfolio.');
    } finally {
      setPublishingPortfolio(false);
    }
  };

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div className="space-y-8">
      <div className="print:hidden">
        <h1 className="font-display text-2xl font-bold">
          <span className="text-gradient-futuristic">Projects, Skills &amp; Career Hub</span>
        </h1>
        <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
          Manage weekly projects, generate ATS-matched resume bullets, publish a shareable portfolio, and track applications.
        </p>
      </div>

      {/* AI Resume, ATS Matcher & Public Portfolio Generator */}
      <Card glow className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-[#26344D]/70 print:hidden">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <FileText className="h-5 w-5 text-[#0EA5E9]" /> AI Resume &amp; Public Portfolio Studio
            </h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
              Turns your verified projects, skill matrix, and streak metrics into ATS-friendly resume bullets and a live public URL.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusLabel tone={portfolioIsPublic ? 'success' : 'neutral'}>
              <Globe className="h-3.5 w-3.5" />
              {portfolioIsPublic ? 'Portfolio Live' : 'Portfolio Private'}
            </StatusLabel>
            {portfolioIsPublic && shareUrl && (
              <>
                <Button size="sm" variant="outline" onClick={handleCopyShareLink}>
                  {copiedLink ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied Link
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Share URL
                    </>
                  )}
                </Button>
                {onPreviewPortfolio && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => onPreviewPortfolio(userDoc.uid)}
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview Public Page
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        <div className="space-y-3 print:hidden">
          <label className="block text-xs font-semibold text-slate-500">
            Target Job Description (optional — enables ATS Keyword Match &amp; Score)
          </label>
          <Textarea
            rows={3}
            placeholder="Paste a target internship or engineer job description here to score ATS match and highlight missing keywords..."
            value={targetJd}
            onChange={(e) => setTargetJd(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={handleGenerateResume} disabled={generatingResume}>
              <Sparkles className="h-4 w-4" />
              <span>
                {generatingResume ? 'Generating ATS Resume...' : 'Generate AI Resume & ATS Check'}
              </span>
            </Button>

            <Button
              variant="secondary"
              disabled={publishingPortfolio}
              onClick={() => void handlePublishPortfolio(true)}
            >
              <Globe className="h-4 w-4 text-emerald-500" />
              <span>
                {publishingPortfolio
                  ? 'Publishing...'
                  : portfolioIsPublic
                    ? 'Refresh Public Portfolio'
                    : 'Publish Public Portfolio'}
              </span>
            </Button>

            {portfolioIsPublic && (
              <Button
                variant="outline"
                size="sm"
                disabled={publishingPortfolio}
                onClick={() => void handlePublishPortfolio(false)}
              >
                Set Private
              </Button>
            )}

            {resumeData && (
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-4 w-4" /> Print / Save PDF
              </Button>
            )}
          </div>
          {resumeError && <p className="text-xs text-rose-500">{resumeError}</p>}
        </div>

        {resumeData && (
          <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 dark:border-slate-800 dark:bg-slate-900/70">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/70 pb-3 dark:border-slate-800">
              <div>
                <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                  {userDoc.name}
                </h3>
                <p className="text-sm font-semibold text-electric-600 dark:text-sky-400">
                  {resumeData.headline}
                </p>
                {(userDoc.college || userDoc.program) && (
                  <p className="text-xs text-slate-500">
                    {[userDoc.program, userDoc.college].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
              {typeof resumeData.atsScore === 'number' && (
                <StatusLabel
                  tone={resumeData.atsScore >= 75 ? 'success' : 'warning'}
                  className="text-sm font-bold tabular-nums"
                >
                  ATS Match: {resumeData.atsScore}%
                </StatusLabel>
              )}
            </div>

            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {resumeData.professionalSummary}
            </p>

            {resumeData.skillsHighlighted.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-slate-500">Highlighted Skills: </span>
                <span className="font-mono text-slate-800 dark:text-slate-200">
                  {resumeData.skillsHighlighted.join(' · ')}
                </span>
              </div>
            )}

            <div className="space-y-3">
              <p className="text-xs font-semibold text-slate-500">Verified Project Bullets</p>
              {resumeData.projectBullets.map((proj, idx) => (
                <div
                  key={`${proj.projectTitle}-${idx}`}
                  className="rounded-xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold">{proj.projectTitle}</p>
                    <span className="font-mono text-[11px] text-slate-400">
                      {proj.techStack.join(', ')}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {proj.bullets.map((b, bi) => (
                      <li key={bi}>• {b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            {((resumeData.atsKeywordsMissing && resumeData.atsKeywordsMissing.length > 0) ||
              (resumeData.atsRecommendations && resumeData.atsRecommendations.length > 0)) && (
              <div className="grid grid-cols-1 gap-3 border-t border-slate-200/70 pt-3 sm:grid-cols-2 dark:border-slate-800 print:hidden">
                {resumeData.atsKeywordsMissing && resumeData.atsKeywordsMissing.length > 0 && (
                  <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs">
                    <p className="font-semibold text-amber-700 dark:text-amber-400">
                      ATS Keywords to Add
                    </p>
                    <p className="mt-1 text-slate-600 dark:text-slate-300">
                      {resumeData.atsKeywordsMissing.join(', ')}
                    </p>
                  </div>
                )}
                {resumeData.atsRecommendations && resumeData.atsRecommendations.length > 0 && (
                  <div className="rounded-xl border border-electric-500/25 bg-electric-500/5 p-3 text-xs">
                    <p className="font-semibold text-electric-600 dark:text-sky-400">
                      ATS Optimization Tips
                    </p>
                    <ul className="mt-1 space-y-0.5 text-slate-600 dark:text-slate-300">
                      {resumeData.atsRecommendations.map((rec, ri) => (
                        <li key={ri}>• {rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* Weekly Projects */}
      <Card className="print:hidden">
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
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 print:hidden">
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
      <Card className="space-y-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Briefcase className="h-5 w-5 text-electric-500" /> Internship &amp; Career Pipeline
            </h2>
            <p className="text-xs text-slate-500">
              Track applications alongside your resume and portfolio readiness.
            </p>
          </div>
          <div className="w-full max-w-xs space-y-1">
            <div className="flex justify-between text-xs font-medium tabular-nums">
              <span>Resume &amp; Portfolio Readiness</span>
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
