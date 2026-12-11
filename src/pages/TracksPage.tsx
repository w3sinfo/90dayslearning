import React, {useState} from 'react';
import {CheckCircle2, Compass} from 'lucide-react';
import {TRACKS} from '@/data/roadmaps';
import {useApp} from '@/context/AuthContext';
import {seedWeeklyProjects, updateUserProfile} from '@/lib/firebase/firestore';
import {TrackId} from '@/types';
import {cn} from '@/lib/utils';
import {Button, Card, StatusLabel} from '@/components/ui/primitives';

export function TracksPage() {
  const {userDoc} = useApp();
  const [previewTrack, setPreviewTrack] = useState<TrackId>(userDoc?.learningTrack ?? 'web-dev');
  const [switching, setSwitching] = useState(false);

  if (!userDoc) return null;

  const selectedTrackDef = TRACKS.find((t) => t.id === previewTrack)!;

  const activateTrack = async (trackId: TrackId) => {
    setSwitching(true);
    try {
      await updateUserProfile(userDoc.uid, {learningTrack: trackId});
      await seedWeeklyProjects(userDoc.uid, trackId, userDoc.startDate);
    } finally {
      setSwitching(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">9 Structured Learning Tracks</h1>
        <p className="text-sm text-slate-500">
          Inspect any 90-day curriculum with weekly goals, assignments, mini-projects, and capstone.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {TRACKS.map((track) => {
          const isActive = userDoc.learningTrack === track.id;
          const isViewing = previewTrack === track.id;
          return (
            <button
              key={track.id}
              onClick={() => setPreviewTrack(track.id)}
              className={cn(
                'rounded-2xl border bg-white p-5 text-left transition-all dark:bg-slate-900',
                isViewing
                  ? 'border-electric-500 ring-2 ring-electric-500/20'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <Compass className="h-5 w-5 text-electric-500" />
                {isActive && <StatusLabel tone="success">Active Track</StatusLabel>}
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                {track.name}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">{track.tagline}</p>
            </button>
          );
        })}
      </div>

      <Card className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-bold">
              {selectedTrackDef.name} — 13-Week Blueprint
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Capstone: {selectedTrackDef.capstone}
            </p>
          </div>
          {userDoc.learningTrack !== previewTrack && (
            <Button onClick={() => activateTrack(previewTrack)} disabled={switching}>
              {switching ? 'Switching...' : 'Activate This Track'}
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {selectedTrackDef.weeks.map((wk, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
            >
              <p className="text-xs font-semibold text-electric-500">
                Week {idx + 1} · Days {idx * 7 + 1}–{Math.min(90, idx * 7 + 7)}
              </p>
              <h3 className="mt-1 font-display text-base font-bold">{wk.goal}</h3>
              <p className="mt-1 text-xs text-slate-500">Assignment: {wk.assignment}</p>
              <ul className="mt-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                {wk.days.map((d) => (
                  <li key={d} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-electric-500" />
                    <span>{d}</span>
                  </li>
                ))}
                <li className="pt-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  Day {idx * 7 + 6}: {wk.project}
                </li>
                <li className="text-slate-500">
                  Day {Math.min(90, idx * 7 + 7)}: Weekly Revision, Quiz & Mock Review
                </li>
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
