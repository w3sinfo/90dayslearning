import React, {useEffect, useState} from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Clock,
  ExternalLink,
  Flame,
  FolderGit2,
  Lock,
} from 'lucide-react';
import {fetchPublicPortfolio} from '@/lib/firebase/firestore';
import {PublicPortfolio} from '@/types';
import {Button, Card, ProgressBar, Skeleton, StatusLabel} from '@/components/ui/primitives';

export function PublicPortfolioPage({
  uid,
  onExitPublicView,
}: {
  uid: string;
  onExitPublicView: () => void;
}) {
  const [portfolio, setPortfolio] = useState<PublicPortfolio | null>(null);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setUnavailable(false);
    fetchPublicPortfolio(uid)
      .then((res) => {
        if (!active) return;
        if (!res || !res.isPublic) {
          setUnavailable(true);
          setPortfolio(null);
        } else {
          setPortfolio(res);
        }
      })
      .catch(() => {
        if (!active) return;
        setUnavailable(true);
        setPortfolio(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [uid]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6 p-6 lg:p-10">
        <Skeleton className="h-36 w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (unavailable || !portfolio) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-[#070c1c]">
        <Card className="max-w-md space-y-4 p-6 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 dark:bg-slate-800">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-display text-xl font-bold">Portfolio Not Found or Private</h1>
          <p className="text-sm text-slate-500">
            This learner has not published their 90-day portfolio yet, or set it back to private.
          </p>
          <Button onClick={onExitPublicView} className="w-full">
            <ArrowLeft className="h-4 w-4" /> Open 90-Day Learning Command Center
          </Button>
        </Card>
      </div>
    );
  }

  const completionPct = Math.round((portfolio.doneDays / 90) * 100);

  return (
    <div className="relative min-h-screen overflow-hidden bg-[var(--bg-primary)] px-4 py-8 text-[var(--text-primary)] lg:px-8">
      <div className="ambient-layer" aria-hidden="true">
        <div className="ambient-orb ambient-orb-primary" />
        <div className="ambient-orb ambient-orb-secondary" />
      </div>
      <div className="relative z-10 mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-xs font-semibold text-[#2563EB] dark:text-[#22D3EE]">
            VERIFIED 90-DAY ENGINEERING PORTFOLIO
          </span>
          <Button size="sm" variant="outline" onClick={onExitPublicView}>
            <ArrowLeft className="h-4 w-4" /> Command Center
          </Button>
        </div>

        {/* Hero Identity Card */}
        <Card glow className="space-y-4 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              {portfolio.photoURL ? (
                <img
                  src={portfolio.photoURL}
                  alt={portfolio.displayName}
                  referrerPolicy="no-referrer"
                  className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[#0EA5E9]/40"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#0EA5E9] to-[#8B5CF6] font-display text-2xl font-bold text-white shadow-lg shadow-blue-500/30">
                  {portfolio.displayName[0]?.toUpperCase() || 'L'}
                </div>
              )}
              <div>
                <h1 className="font-display text-2xl font-bold">
                  <span className="text-gradient-futuristic">{portfolio.displayName}</span>
                </h1>
                <p className="text-sm font-medium text-[#2563EB] dark:text-[#22D3EE]">
                  {portfolio.headline}
                </p>
                {(portfolio.college || portfolio.program || portfolio.trackName) && (
                  <p className="mt-1 text-xs text-slate-500">
                    {[portfolio.trackName, portfolio.program, portfolio.college]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
            <StatusLabel tone="success" className="tabular-nums">
              <Award className="h-3.5 w-3.5" /> {portfolio.levelName} · {portfolio.totalXp} XP
            </StatusLabel>
          </div>

          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {portfolio.summary}
          </p>

          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Roadmap Completion
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                {portfolio.doneDays}/90 Days ({completionPct}%)
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Flame className="h-4 w-4 text-amber-500" /> Active Streak
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                {portfolio.currentStreak} Days
              </p>
            </div>
            <div className="rounded-xl border border-slate-200/80 p-3.5 dark:border-slate-800">
              <p className="flex items-center gap-1.5 text-xs text-slate-500">
                <Clock className="h-4 w-4 text-electric-500" /> Verified Deep Work
              </p>
              <p className="mt-1 font-mono text-xl font-bold tabular-nums">
                {portfolio.totalFocusHours} Hours
              </p>
            </div>
          </div>
        </Card>

        {/* Skills Matrix */}
        {portfolio.skills.length > 0 && (
          <Card className="space-y-4 p-6">
            <h2 className="font-display text-lg font-bold">Core Skill Progression</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {portfolio.skills.map((s) => (
                <div key={s.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold tabular-nums">
                    <span>{s.name}</span>
                    <span className="font-mono text-electric-500">
                      {s.current} / {s.target}
                    </span>
                  </div>
                  <ProgressBar value={(s.current / 5) * 100} />
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Featured Projects */}
        <Card className="space-y-4 p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold">
            <FolderGit2 className="h-5 w-5 text-electric-500" /> Verified Engineering Deliverables
          </h2>
          {portfolio.completedProjects.length === 0 ? (
            <p className="text-sm text-slate-500">Projects will appear here as milestones are shipped.</p>
          ) : (
            <div className="space-y-4">
              {portfolio.completedProjects.map((proj, idx) => (
                <div
                  key={`${proj.title}-${idx}`}
                  className="space-y-2 rounded-xl border border-slate-200/80 p-4 dark:border-slate-800"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold">
                      Week {proj.week}: {proj.title}
                    </h3>
                    <div className="flex items-center gap-3 text-xs">
                      {proj.repoUrl && (
                        <a
                          href={proj.repoUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 font-semibold text-electric-600 hover:underline dark:text-sky-400"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Source Repo
                        </a>
                      )}
                      {proj.liveUrl && (
                        <a
                          href={proj.liveUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Live Demo
                        </a>
                      )}
                    </div>
                  </div>
                  {proj.techStack.length > 0 && (
                    <p className="font-mono text-[11px] text-slate-500">
                      Stack: {proj.techStack.join(' · ')}
                    </p>
                  )}
                  <ul className="space-y-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                    {proj.bullets.map((b, bi) => (
                      <li key={bi}>• {b}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
