import React, {useEffect, useRef, useState} from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {useApp, useTrackRoadmap} from '@/context/AuthContext';
import {addFocusSession, upsertDailyProgress} from '@/lib/firebase/firestore';
import {addDaysISO, cn, getTodayISO} from '@/lib/utils';
import {FocusMode} from '@/types';
import {Button, Card, Input} from '@/components/ui/primitives';

type PresetId = 'classic' | 'deep' | 'sprint';
type SoundscapeId = 'off' | 'brown' | 'rain' | 'gamma';

const PRESETS: Record<PresetId, {label: string; durations: Record<FocusMode, number>}> = {
  classic: {
    label: '25 / 5 Classic',
    durations: {focus: 25 * 60, 'short-break': 5 * 60, 'long-break': 15 * 60},
  },
  deep: {
    label: '50 / 10 Deep Work',
    durations: {focus: 50 * 60, 'short-break': 10 * 60, 'long-break': 20 * 60},
  },
  sprint: {
    label: '15 / 3 Quick Sprint',
    durations: {focus: 15 * 60, 'short-break': 3 * 60, 'long-break': 10 * 60},
  },
};

const SOUNDSCAPES: {id: SoundscapeId; label: string}[] = [
  {id: 'off', label: 'Muted'},
  {id: 'brown', label: 'Warm Brown Noise'},
  {id: 'rain', label: 'Soft Rain'},
  {id: 'gamma', label: '40Hz Focus Hum'},
];

function playCompletionChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.14);
      gain.gain.setValueAtTime(0.001, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + idx * 0.14 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.7);
    });
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore audio context restrictions
  }
}

export function FocusPage() {
  const {userDoc, stats, progressMap, focusSessions} = useApp();
  const roadmap = useTrackRoadmap();
  const [preset, setPreset] = useState<PresetId>('classic');
  const [mode, setMode] = useState<FocusMode>('focus');
  const [secondsLeft, setSecondsLeft] = useState(PRESETS.classic.durations.focus);
  const [running, setRunning] = useState(false);
  const [topic, setTopic] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [soundscape, setSoundscape] = useState<SoundscapeId>('off');
  const [volume, setVolume] = useState(0.3);

  const completedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  const totalDuration = PRESETS[preset].durations[mode];
  const currentTopic =
    topic.trim() || (stats ? roadmap[stats.currentDay - 1]?.topic : 'Deep Work Session') || 'Deep Work';

  const logSession = async (completedMode: FocusMode, customMinutes?: number) => {
    if (!userDoc || !stats) return;
    const mins = customMinutes ?? Math.round(PRESETS[preset].durations[completedMode] / 60);
    await addFocusSession(userDoc.uid, {
      mode: completedMode,
      durationMinutes: mins,
      date: getTodayISO(),
      topic: currentTopic,
    });
    if (completedMode === 'focus') {
      const existingEntry = progressMap[stats.currentDay];
      const existingMins = existingEntry?.focusMinutes || 0;
      await upsertDailyProgress(
        userDoc.uid,
        stats.currentDay,
        addDaysISO(userDoc.startDate, stats.currentDay - 1),
        {focusMinutes: existingMins + mins},
        existingEntry,
      );
    }
    setStatusMsg(`Logged ${mins}m ${completedMode} session.`);
    setTimeout(() => setStatusMsg(''), 4000);
  };

  // Timer interval
  useEffect(() => {
    if (!running) return;
    completedRef.current = false;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (!completedRef.current) {
            completedRef.current = true;
            playCompletionChime();
            logSession(mode);
          }
          return PRESETS[preset].durations[mode];
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode, preset]);

  // Live document title countdown while active
  useEffect(() => {
    const baseTitle = '90 Day Learning Command Center';
    if (running) {
      const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
      const s = String(secondsLeft % 60).padStart(2, '0');
      document.title = `${m}:${s} · ${mode === 'focus' ? 'Focus' : 'Break'} | 90DayCC`;
    } else {
      document.title = baseTitle;
    }
    return () => {
      document.title = baseTitle;
    };
  }, [running, secondsLeft, mode]);

  // Web Audio ambient soundscape synthesis
  useEffect(() => {
    const cleanupAudio = () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
        gainNodeRef.current = null;
      }
    };

    if (soundscape === 'off') {
      cleanupAudio();
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;

      cleanupAudio();
      const ctx = new AudioCtx();
      const masterGain = ctx.createGain();
      masterGain.gain.value = volume * 0.25;
      masterGain.connect(ctx.destination);
      audioCtxRef.current = ctx;
      gainNodeRef.current = masterGain;

      if (soundscape === 'gamma') {
        const oscLeft = ctx.createOscillator();
        const oscRight = ctx.createOscillator();
        const merger = ctx.createChannelMerger(2);
        oscLeft.type = 'sine';
        oscRight.type = 'sine';
        oscLeft.frequency.value = 180;
        oscRight.frequency.value = 220;
        oscLeft.connect(merger, 0, 0);
        oscRight.connect(merger, 0, 1);
        merger.connect(masterGain);
        oscLeft.start();
        oscRight.start();
      } else {
        const bufferSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          if (soundscape === 'brown') {
            output[i] = (lastOut + 0.02 * white) / 1.02;
            lastOut = output[i];
            output[i] *= 3.2;
          } else {
            output[i] = (lastOut + 0.09 * white) / 1.09;
            lastOut = output[i];
            output[i] *= 1.9;
          }
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = soundscape === 'brown' ? 420 : 1200;

        noise.connect(filter);
        filter.connect(masterGain);
        noise.start();
      }
    } catch {
      cleanupAudio();
    }

    return cleanupAudio;
  }, [soundscape]);

  useEffect(() => {
    if (gainNodeRef.current && audioCtxRef.current) {
      gainNodeRef.current.gain.setTargetAtTime(
        volume * 0.25,
        audioCtxRef.current.currentTime,
        0.05,
      );
    }
  }, [volume]);

  const switchPreset = (nextPreset: PresetId) => {
    setRunning(false);
    setPreset(nextPreset);
    setSecondsLeft(PRESETS[nextPreset].durations[mode]);
  };

  const switchMode = (next: FocusMode) => {
    setRunning(false);
    setMode(next);
    setSecondsLeft(PRESETS[preset].durations[next]);
  };

  const elapsedMinutes = Math.max(1, Math.round((totalDuration - secondsLeft) / 60));
  const progressRatio = totalDuration > 0 ? (totalDuration - secondsLeft) / totalDuration : 0;
  const ringRadius = 104;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progressRatio);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">
            <span className="text-gradient-futuristic">Pomodoro Focus Studio</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            Completed focus blocks automatically credit minutes and XP to your 90-day tracker.
          </p>
        </div>

        {/* Preset Selector */}
        <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/80 bg-white/80 p-1 dark:border-[#26344D] dark:bg-[#101A30]/80">
          {(Object.keys(PRESETS) as PresetId[]).map((pId) => (
            <button
              key={pId}
              type="button"
              onClick={() => switchPreset(pId)}
              className={cn(
                'min-h-[36px] cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap',
                preset === pId
                  ? 'bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white shadow-sm shadow-blue-500/25'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
              )}
            >
              {PRESETS[pId].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card glow={running} className="flex flex-col items-center space-y-6 p-6 text-center sm:p-8">
          <div className="flex flex-wrap justify-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-[#0B1530] dark:border dark:border-[#26344D]/80">
            {(
              [
                ['focus', `Focus ${Math.round(PRESETS[preset].durations.focus / 60)}m`],
                ['short-break', `Short Break ${Math.round(PRESETS[preset].durations['short-break'] / 60)}m`],
                ['long-break', `Long Break ${Math.round(PRESETS[preset].durations['long-break'] / 60)}m`],
              ] as [FocusMode, string][]
            ).map(([m, label]) => (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className={cn(
                  'min-h-[40px] cursor-pointer rounded-lg px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap',
                  mode === m
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-[#14223D] dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 3D Depth Progress Timer Ring with Orbital Holographic Ticks */}
          <div className="spatial-stage relative flex h-68 w-68 items-center justify-center">
            {running && (
              <div
                aria-hidden="true"
                className={cn(
                  'focus-ring-glow absolute inset-3 rounded-full blur-2xl',
                  mode === 'focus'
                    ? 'bg-gradient-to-tr from-[#2563EB]/50 via-[#22D3EE]/38 to-[#C084FC]/38'
                    : 'bg-gradient-to-tr from-emerald-500/45 to-teal-400/30',
                )}
              />
            )}
            <svg
              className={cn(
                'pointer-events-none absolute inset-0 h-full w-full opacity-55',
                running && 'ring-orbit-spin',
              )}
              viewBox="0 0 240 240"
              aria-hidden="true"
            >
              <circle
                cx="120"
                cy="120"
                r="116"
                fill="none"
                stroke={mode === 'focus' ? '#22D3EE' : '#34D399'}
                strokeWidth="1.2"
                strokeDasharray="3 9"
                strokeLinecap="round"
              />
            </svg>
            <svg
              className={cn(
                'pointer-events-none absolute inset-3 h-[calc(100%-1.5rem)] w-[calc(100%-1.5rem)] opacity-35',
                running && 'ring-orbit-spin-rev',
              )}
              viewBox="0 0 240 240"
              aria-hidden="true"
            >
              <circle
                cx="120"
                cy="120"
                r="102"
                fill="none"
                stroke={mode === 'focus' ? '#A855F7' : '#10B981'}
                strokeWidth="1"
                strokeDasharray="12 18"
              />
            </svg>
            <svg
              className="relative z-10 h-64 w-64 -rotate-90 drop-shadow-[0_0_16px_rgba(34,211,238,0.35)]"
              viewBox="0 0 240 240"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="focusRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={mode === 'focus' ? '#22D3EE' : '#34D399'} />
                  <stop offset="55%" stopColor={mode === 'focus' ? '#0EA5E9' : '#10B981'} />
                  <stop offset="100%" stopColor={mode === 'focus' ? '#A855F7' : '#059669'} />
                </linearGradient>
              </defs>
              <circle
                cx="120"
                cy="120"
                r={ringRadius}
                fill="none"
                strokeWidth="10"
                className="stroke-slate-200/80 dark:stroke-[#14223D]"
              />
              <circle
                cx="120"
                cy="120"
                r={ringRadius}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                stroke="url(#focusRingGrad)"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringOffset}
                className="transition-[stroke-dashoffset] duration-700 ease-out"
              />
            </svg>
            <div className="depth-layer-2 absolute inset-0 z-10 flex flex-col items-center justify-center">
              <span className="text-xs font-medium text-slate-400">
                {mode === 'focus' ? 'Deep Focus' : 'Recovery Break'}
              </span>
              <span className="font-mono text-5xl font-bold tracking-tight tabular-nums text-slate-900 dark:text-white sm:text-6xl">
                {mm}:{ss}
              </span>
              <span className="mt-1 font-mono text-xs text-slate-400 tabular-nums">
                {Math.round(progressRatio * 100)}% complete
              </span>
            </div>
          </div>

          <Input
            placeholder={`Session topic (default: ${currentTopic})`}
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="max-w-sm text-center"
          />

          <div className="flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={() => setRunning((r) => !r)}>
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {running ? 'Pause' : 'Start'}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={() => {
                setRunning(false);
                setSecondsLeft(totalDuration);
              }}
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
            {secondsLeft < totalDuration && (
              <Button
                size="lg"
                variant="secondary"
                onClick={() => {
                  setRunning(false);
                  logSession(mode, elapsedMinutes);
                  setSecondsLeft(totalDuration);
                }}
              >
                <CheckCircle2 className="h-4 w-4" /> Finish & Log ({elapsedMinutes}m)
              </Button>
            )}
          </div>

          {/* Ambient Soundscape Controls */}
          <div className="w-full max-w-md space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-slate-600 dark:text-slate-300">
                {soundscape === 'off' ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4 text-electric-500" />
                )}
                Ambient Focus Soundscape
              </span>
              {soundscape !== 'off' && (
                <input
                  type="range"
                  min={0.05}
                  max={1}
                  step={0.05}
                  value={volume}
                  aria-label="Soundscape volume"
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-24 accent-electric-500"
                />
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {SOUNDSCAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSoundscape(s.id)}
                  className={cn(
                    'min-h-[36px] rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors',
                    soundscape === s.id
                      ? 'border-electric-500 bg-electric-500/10 text-electric-600 dark:text-sky-400'
                      : 'border-slate-200 text-slate-500 hover:border-slate-300 dark:border-slate-800 dark:text-slate-400',
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {statusMsg && (
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              {statusMsg}
            </p>
          )}
        </Card>

        <Card className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold">
              <Timer className="h-5 w-5 text-electric-500" /> Session History
            </h2>
            <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
              Today {stats?.todayFocusMinutes ?? 0}m · Total{' '}
              {((stats?.totalFocusMinutes ?? 0) / 60).toFixed(1)}h
            </span>
          </div>

          {focusSessions.length === 0 ? (
            <p className="py-12 text-center text-sm text-slate-500">
              No completed focus sessions yet. Start your first focus block on the left.
            </p>
          ) : (
            <div className="max-h-[420px] divide-y divide-slate-100 overflow-y-auto pr-1 dark:divide-slate-800">
              {focusSessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{s.topic}</p>
                    <p className="text-xs text-slate-400">
                      {s.date} · {s.mode}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                    {s.durationMinutes} min
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
