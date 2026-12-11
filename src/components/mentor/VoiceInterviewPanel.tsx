import React, {useEffect, useRef, useState} from 'react';
import {
  Award,
  Check,
  Mic,
  MicOff,
  NotebookPen,
  Phone,
  PhoneOff,
  Radio,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import {saveNote, upsertDailyProgress} from '@/lib/firebase/firestore';
import {cn, getTodayISO} from '@/lib/utils';
import {DailyProgress, VoiceInterviewScorecard} from '@/types';
import {Button, Card, ProgressBar, Select, StatusLabel} from '@/components/ui/primitives';

interface TranscriptTurn {
  id: string;
  role: 'user' | 'model';
  text: string;
}

const VOICES = ['Zephyr', 'Puck', 'Kore', 'Fenrir', 'Charon'] as const;
const DIFFICULTIES = ['Junior', 'Mid', 'Senior'] as const;

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToInt16Array(base64: string): Int16Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Int16Array(bytes.buffer);
}

export function VoiceInterviewPanel({
  uid,
  trackName,
  dayNumber,
  dayDate,
  topic,
  existingEntry,
  onClose,
}: {
  uid: string;
  trackName: string;
  dayNumber: number;
  dayDate: string;
  topic: string;
  existingEntry?: DailyProgress;
  onClose: () => void;
}) {
  const [voiceName, setVoiceName] = useState<(typeof VOICES)[number]>('Zephyr');
  const [difficulty, setDifficulty] = useState<(typeof DIFFICULTIES)[number]>('Mid');
  const [callState, setCallState] = useState<'idle' | 'connecting' | 'live' | 'scoring' | 'done'>('idle');
  const [muted, setMuted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [aiSpeaking, setAiSpeaking] = useState(false);

  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [scorecard, setScorecard] = useState<VoiceInterviewScorecard | null>(null);
  const [savedToNotes, setSavedToNotes] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const captureCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playbackCtxRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const mutedRef = useRef(false);
  const transcriptRef = useRef<TranscriptTurn[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    transcriptRef.current = transcript;
    scrollRef.current?.scrollTo({top: scrollRef.current.scrollHeight, behavior: 'smooth'});
  }, [transcript]);

  useEffect(() => {
    if (callState !== 'live') return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [callState]);

  const stopQueuedAudio = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current = [];
    if (playbackCtxRef.current) {
      nextStartTimeRef.current = playbackCtxRef.current.currentTime;
    }
    setAiSpeaking(false);
  };

  const cleanupMediaAndSocket = () => {
    stopQueuedAudio();
    if (processorRef.current) {
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (captureCtxRef.current) {
      void captureCtxRef.current.close().catch(() => {});
      captureCtxRef.current = null;
    }
    if (playbackCtxRef.current) {
      void playbackCtxRef.current.close().catch(() => {});
      playbackCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }
  };

  useEffect(() => {
    return () => cleanupMediaAndSocket();
  }, []);

  const schedulePlaybackChunk = (base64Pcm: string) => {
    const ctx = playbackCtxRef.current;
    if (!ctx) return;
    const int16 = base64ToInt16Array(base64Pcm);
    if (int16.length === 0) return;

    const float32 = new Float32Array(int16.length);
    for (let i = 0; i < int16.length; i++) {
      float32[i] = int16[i] / 32768;
    }

    const audioBuffer = ctx.createBuffer(1, float32.length, 24000);
    audioBuffer.copyToChannel(float32, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;
    setAiSpeaking(true);

    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
      if (activeSourcesRef.current.length === 0) {
        setAiSpeaking(false);
      }
    };
  };

  const appendTranscript = (role: 'user' | 'model', chunkText: string) => {
    const clean = chunkText;
    if (!clean) return;
    setTranscript((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.role === role) {
        return [
          ...prev.slice(0, -1),
          {...last, text: `${last.text}${last.text && !last.text.endsWith(' ') && !clean.startsWith(' ') ? ' ' : ''}${clean}`},
        ];
      }
      return [...prev, {id: `${role}-${Date.now()}-${Math.random()}`, role, text: clean.trimStart()}];
    });
  };

  const startCall = async () => {
    setErrorMsg('');
    setScorecard(null);
    setTranscript([]);
    setElapsedSec(0);
    setSavedToNotes(false);
    setCallState('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      micStreamRef.current = stream;

      const captureCtx = new AudioContext({sampleRate: 16000});
      captureCtxRef.current = captureCtx;

      const playbackCtx = new AudioContext({sampleRate: 24000});
      playbackCtxRef.current = playbackCtx;
      nextStartTimeRef.current = playbackCtx.currentTime;

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/voice-interview`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start',
            track: trackName,
            dayNumber,
            topic,
            difficulty,
            voiceName,
          }),
        );
      };

      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(String(ev.data)) as {
            type?: string;
            data?: string;
            text?: string;
            error?: string;
          };
          if (data.type === 'ready') {
            setCallState('live');
            const source = captureCtx.createMediaStreamSource(stream);
            const processor = captureCtx.createScriptProcessor(4096, 1, 1);
            processorRef.current = processor;

            processor.onaudioprocess = (audioEv) => {
              if (mutedRef.current || ws.readyState !== WebSocket.OPEN) return;
              const input = audioEv.inputBuffer.getChannelData(0);
              const pcm16 = new Int16Array(input.length);
              for (let i = 0; i < input.length; i++) {
                const clamped = Math.max(-1, Math.min(1, input[i]));
                pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
              }
              ws.send(
                JSON.stringify({
                  type: 'audio',
                  audio: arrayBufferToBase64(pcm16.buffer),
                }),
              );
            };

            source.connect(processor);
            processor.connect(captureCtx.destination);
          } else if (data.type === 'audio' && data.data) {
            schedulePlaybackChunk(data.data);
          } else if (data.type === 'inputTranscript' && data.text) {
            appendTranscript('user', data.text);
          } else if (data.type === 'outputTranscript' && data.text) {
            appendTranscript('model', data.text);
          } else if (data.type === 'interrupted') {
            stopQueuedAudio();
          } else if (data.type === 'error') {
            setErrorMsg(data.error || 'Voice interview stream error.');
            cleanupMediaAndSocket();
            setCallState('idle');
          } else if (data.type === 'closed') {
            setCallState((curr) => (curr === 'live' ? 'idle' : curr));
          }
        } catch {
          // ignore malformed packet
        }
      };

      ws.onerror = () => {
        setErrorMsg('Could not establish real-time audio connection.');
        cleanupMediaAndSocket();
        setCallState('idle');
      };
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Microphone access denied. Please allow mic permissions.';
      setErrorMsg(msg);
      cleanupMediaAndSocket();
      setCallState('idle');
    }
  };

  const endAndScoreCall = async () => {
    const finalTranscript = transcriptRef.current.map((t) => ({role: t.role, text: t.text}));
    cleanupMediaAndSocket();

    if (finalTranscript.length === 0) {
      setCallState('idle');
      setErrorMsg('Speak at least one answer before generating an interview scorecard.');
      return;
    }

    setCallState('scoring');
    setErrorMsg('');

    try {
      const res = await fetch('/api/mentor/interview-scorecard', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          track: trackName,
          topic,
          difficulty,
          transcript: finalTranscript,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate scorecard.');
      }
      setScorecard(data.scorecard as VoiceInterviewScorecard);
      setCallState('done');

      await upsertDailyProgress(
        uid,
        dayNumber,
        dayDate,
        {mockInterviewDone: true},
        existingEntry,
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to score interview.');
      setCallState('done');
    }
  };

  const handleSaveScorecardToNotes = async () => {
    if (!scorecard) return;
    const text = [
      `Voice Mock Interview (${difficulty} · ${trackName})`,
      `Day ${dayNumber}: ${topic}`,
      `Overall Score: ${scorecard.overallScore}% (Tech ${scorecard.technicalScore}/10 · Comm ${scorecard.communicationScore}/10 · Problem Solving ${scorecard.problemSolvingScore}/10)`,
      '',
      `Summary: ${scorecard.summary}`,
      '',
      'Strengths:',
      ...scorecard.strengths.map((s) => `- ${s}`),
      '',
      'Gaps to Fix:',
      ...scorecard.gapsToFix.map((g) => `- ${g}`),
      '',
      `Next Practice Question: ${scorecard.nextPracticeQuestion}`,
    ].join('\n');

    await saveNote(uid, {
      title: `Voice Interview Scorecard: ${topic}`.slice(0, 160),
      topic: topic.slice(0, 100),
      content: text,
      date: getTodayISO(),
      dayNumber,
    });
    setSavedToNotes(true);
  };

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Live Voice Mock Interview"
    >
      <Card className="animate-modal-reveal flex max-h-[90vh] w-full max-w-3xl flex-col gap-4 overflow-hidden p-5 sm:p-6">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 pb-3 dark:border-slate-800">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-semibold text-electric-500">
              <Radio className="h-3.5 w-3.5" /> Real-Time Voice Mock Interview (+40 XP on completion)
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold">
              Day {dayNumber}: {topic}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              cleanupMediaAndSocket();
              onClose();
            }}
            aria-label="Close voice interview"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-600 dark:text-rose-400">
            {errorMsg}
          </div>
        )}

        {/* Setup Controls (when idle) */}
        {(callState === 'idle' || callState === 'connecting') && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">
                Interviewer Voice
              </label>
              <Select
                value={voiceName}
                disabled={callState === 'connecting'}
                onChange={(e) => setVoiceName(e.target.value as (typeof VOICES)[number])}
              >
                {VOICES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-500">
                Interview Difficulty
              </label>
              <Select
                value={difficulty}
                disabled={callState === 'connecting'}
                onChange={(e) => setDifficulty(e.target.value as (typeof DIFFICULTIES)[number])}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d} Engineer
                  </option>
                ))}
              </Select>
            </div>
          </div>
        )}

        {/* Live Call HUD */}
        {callState === 'live' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/8 px-4 py-3">
            <div className="flex items-center gap-3">
              <div
                className={cn(
                  'flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500 text-white',
                  aiSpeaking && 'animate-pulse ring-4 ring-emerald-500/30',
                )}
              >
                <Volume2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {aiSpeaking ? `${voiceName} is speaking...` : 'Listening to your answer...'}
                </p>
                <p className="font-mono text-xs text-slate-500 tabular-nums">
                  {difficulty} · {mins}:{secs}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={muted ? 'danger' : 'outline'}
                onClick={() => setMuted((m) => !m)}
              >
                {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                <span>{muted ? 'Unmute Mic' : 'Mute Mic'}</span>
              </Button>
              <Button type="button" size="sm" variant="danger" onClick={endAndScoreCall}>
                <PhoneOff className="h-4 w-4" />
                <span>End &amp; Score</span>
              </Button>
            </div>
          </div>
        )}

        {/* Live Scrolling Transcript */}
        {(callState === 'live' || callState === 'scoring' || (callState === 'done' && transcript.length > 0)) && (
          <div
            ref={scrollRef}
            className="max-h-56 flex-1 space-y-2.5 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-900/70"
          >
            {transcript.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">
                Connecting audio transcript — speak naturally once the interviewer greets you.
              </p>
            ) : (
              transcript.map((turn) => (
                <div
                  key={turn.id}
                  className={cn(
                    'flex flex-col gap-0.5 text-xs',
                    turn.role === 'user' ? 'items-end' : 'items-start',
                  )}
                >
                  <span className="text-[10px] font-semibold text-slate-400">
                    {turn.role === 'user' ? 'You' : `${voiceName} (Interviewer)`}
                  </span>
                  <p
                    className={cn(
                      'max-w-[88%] rounded-xl px-3 py-2 leading-relaxed',
                      turn.role === 'user'
                        ? 'bg-electric-500 text-white'
                        : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200',
                    )}
                  >
                    {turn.text}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {callState === 'scoring' && (
          <div className="rounded-xl border border-slate-200/80 p-6 text-center text-sm text-slate-500 dark:border-slate-800">
            <Sparkles className="mx-auto mb-2 h-6 w-6 animate-spin text-electric-500" />
            Grading technical accuracy, communication clarity, and problem-solving structure...
          </div>
        )}

        {/* Structured Scorecard */}
        {callState === 'done' && scorecard && (
          <div className="space-y-4 overflow-y-auto pr-1">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-4">
              <div>
                <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  Mock Interview Complete · Marked Done (+40 XP)
                </p>
                <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-200">
                  {scorecard.summary}
                </p>
              </div>
              <StatusLabel tone={scorecard.overallScore >= 75 ? 'success' : 'warning'} className="text-base font-bold tabular-nums">
                <Award className="h-4 w-4" /> {scorecard.overallScore}%
              </StatusLabel>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
                <div className="mb-1.5 flex justify-between text-xs font-semibold tabular-nums">
                  <span>Technical</span>
                  <span>{scorecard.technicalScore}/10</span>
                </div>
                <ProgressBar value={scorecard.technicalScore * 10} />
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
                <div className="mb-1.5 flex justify-between text-xs font-semibold tabular-nums">
                  <span>Communication</span>
                  <span>{scorecard.communicationScore}/10</span>
                </div>
                <ProgressBar value={scorecard.communicationScore * 10} />
              </div>
              <div className="rounded-xl border border-slate-200/80 p-3 dark:border-slate-800">
                <div className="mb-1.5 flex justify-between text-xs font-semibold tabular-nums">
                  <span>Problem Solving</span>
                  <span>{scorecard.problemSolvingScore}/10</span>
                </div>
                <ProgressBar value={scorecard.problemSolvingScore * 10} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs">
                <p className="mb-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                  Key Strengths
                </p>
                <ul className="space-y-1 text-slate-700 dark:text-slate-200">
                  {scorecard.strengths.map((s, idx) => (
                    <li key={idx}>• {s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 text-xs">
                <p className="mb-1.5 font-semibold text-amber-700 dark:text-amber-400">
                  Gaps to Fix
                </p>
                <ul className="space-y-1 text-slate-700 dark:text-slate-200">
                  {scorecard.gapsToFix.map((g, idx) => (
                    <li key={idx}>• {g}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 p-3 text-xs dark:border-slate-800">
              <p className="font-semibold text-slate-500">Recommended Next Practice Question</p>
              <p className="mt-1 font-medium text-slate-800 dark:text-slate-200">
                {scorecard.nextPracticeQuestion}
              </p>
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-slate-800">
          {callState === 'idle' || callState === 'connecting' ? (
            <>
              <p className="text-xs text-slate-500">
                Speak into your mic — Gemini responds with live voice and evaluates your depth.
              </p>
              <Button onClick={startCall} disabled={callState === 'connecting'}>
                <Phone className="h-4 w-4" />
                <span>{callState === 'connecting' ? 'Connecting Mic & Audio...' : 'Start Live Call'}</span>
              </Button>
            </>
          ) : callState === 'done' ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setCallState('idle')}>
                Practice Another Round
              </Button>
              <div className="flex items-center gap-2">
                {scorecard && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={savedToNotes}
                    onClick={handleSaveScorecardToNotes}
                  >
                    {savedToNotes ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-500" /> Saved to Notes
                      </>
                    ) : (
                      <>
                        <NotebookPen className="h-4 w-4" /> Save Feedback to Notes
                      </>
                    )}
                  </Button>
                )}
                <Button size="sm" onClick={onClose}>
                  Done
                </Button>
              </div>
            </>
          ) : (
            <span className="text-xs text-slate-400">
              Live two-way PCM audio session active
            </span>
          )}
        </div>
      </Card>
    </div>
  );
}
