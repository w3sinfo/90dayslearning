import React, {useState} from 'react';
import {CheckCircle2, Compass, Settings} from 'lucide-react';
import {getTrackDefinition, TRACKS} from '@/data/roadmaps';
import {useApp} from '@/context/AuthContext';
import {switchLearningTrack} from '@/lib/firebase/firestore';
import {TrackId} from '@/types';
import {cn} from '@/lib/utils';
import {NavRoute} from '@/components/layout/AppShell';
import {Button, Card, Select, StatusLabel} from '@/components/ui/primitives';

export function TracksPage({onNavigate}: {onNavigate?: (route: NavRoute) => void}) {
  const {userDoc} = useApp();
  const [previewTrack, setPreviewTrack] = useState<TrackId>(userDoc?.learningTrack ?? 'web-dev');
  const [switchingId, setSwitchingId] = useState<TrackId | null>(null);
  const [switchBanner, setSwitchBanner] = useState('');

  if (!userDoc) return null;

  const selectedTrackDef = TRACKS.find((t) => t.id === previewTrack)!;

  const activateTrack = async (trackId: TrackId) => {
    setSwitchingId(trackId);
    setPreviewTrack(trackId);
    setSwitchBanner('');
    try {
      await switchLearningTrack(userDoc.uid, trackId, userDoc.startDate);
      const nextDef = getTrackDefinition(trackId);
      setSwitchBanner(`Active course updated to ${nextDef.name}. Your 90-day roadmap and weekly projects are synced.`);
      setTimeout(() => setSwitchBanner(''), 4000);
    } finally {
      setSwitchingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold">Select Course · 9 Learning Tracks</h1>
          <p className="text-sm text-slate-500">
            Choose Web Development, Data Analytics, Machine Learning, or any specialized 90-day curriculum.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-2.5">
          <div className="min-w-[230px]">
            <label
              htmlFor="tracks-course-dropdown"
              className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300"
            >
              Active Course Dropdown
            </label>
            <Select
              id="tracks-course-dropdown"
              value={userDoc.learningTrack}
              disabled={switchingId !== null}
              onChange={(e) => void activateTrack(e.target.value as TrackId)}
              aria-label="Select active learning curriculum"
            >
              {TRACKS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.name}
                </option>
              ))}
            </Select>
          </div>
          {onNavigate && (
            <Button type="button" variant="outline" onClick={() => onNavigate('settings')}>
              <Settings className="h-4 w-4 text-electric-500" />
              <span>Course Settings</span>
            </Button>
          )}
        </div>
      </div>

      {switchBanner && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300">
          {switchBanner}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {TRACKS.map((track) => {
          const isActive = userDoc.learningTrack === track.id;
          const isViewing = previewTrack === track.id;
          const isSwitchingThis = switchingId === track.id;
          return (
            <div
              key={track.id}
              onClick={() => setPreviewTrack(track.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setPreviewTrack(track.id);
                }
              }}
              className={cn(
                'flex cursor-pointer flex-col justify-between rounded-2xl border bg-white p-5 text-left transition-all dark:bg-slate-900',
                isViewing
                  ? 'border-electric-500 ring-2 ring-electric-500/20'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700',
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Compass className="h-5 w-5 text-electric-500" />
                  {isActive && <StatusLabel tone="success">Active Course</StatusLabel>}
                </div>
                <h2 className="mt-3 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {track.name}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{track.tagline}</p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                <span className="text-[11px] font-medium text-slate-400">
                  {isViewing ? 'Viewing syllabus' : 'Click to preview'}
                </span>
                {!isActive && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={switchingId !== null}
                    onClick={(e) => {
                      e.stopPropagation();
                      void activateTrack(track.id);
                    }}
                  >
                    {isSwitchingThis ? 'Selecting...' : 'Select Course'}
                  </Button>
                )}
              </div>
            </div>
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
            <Button onClick={() => void activateTrack(previewTrack)} disabled={switchingId !== null}>
              {switchingId === previewTrack ? 'Switching...' : 'Select This Course'}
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
