import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Coffee,
  Crown,
  Flame,
  Pause,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Timer,
  Trophy,
  Users,
} from 'lucide-react';
import {useApp} from '@/context/AuthContext';
import {getTrackDefinition} from '@/data/roadmaps';
import {subscribeLeaderboard, syncLeaderboardEntry} from '@/lib/firebase/firestore';
import {cn} from '@/lib/utils';
import {LeaderboardEntry} from '@/types';
import {Button, Card, Input, ProgressBar, StatusLabel} from '@/components/ui/primitives';

interface RoomSummary {
  id: string;
  name: string;
  track: string;
  phase: 'focus' | 'break';
  timerStatus: 'idle' | 'running' | 'paused';
  remainingSeconds: number;
  participantCount: number;
}

interface RoomParticipant {
  clientId: string;
  uid: string;
  name: string;
  track: string;
  statusMessage: string;
  joinedAtMs: number;
}

interface RoomChatMessage {
  id: string;
  uid: string;
  name: string;
  text: string;
  timestampMs: number;
}

interface ActiveRoomState {
  id: string;
  name: string;
  track: string;
  phase: 'focus' | 'break';
  timerStatus: 'idle' | 'running' | 'paused';
  durationSeconds: number;
  remainingSeconds: number;
  participants: RoomParticipant[];
  messages: RoomChatMessage[];
}

function formatMMSS(sec: number) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${m}:${s}`;
}

export function CommunityPage() {
  const {userDoc, stats} = useApp();
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<ActiveRoomState | null>(null);
  const [wsConnected, setWsConnected] = useState(false);

  const [newRoomName, setNewRoomName] = useState('');
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [myStatus, setMyStatus] = useState('Deep Work');
  const [chatInput, setChatInput] = useState('');

  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [trackFilter, setTrackFilter] = useState<'all' | 'mine'>('all');
  const [syncingBoard, setSyncingBoard] = useState(false);

  const wsRef = useRef<WebSocket | null>(null);
  const activeRoomIdRef = useRef<string | null>('deep-work-lobby');
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [activeRoom?.messages.length]);

  // Sync user's latest verified stats to Firestore publicLeaderboard & subscribe
  const totalFocusHours = Math.round(((stats?.totalFocusMinutes ?? 0) / 60) * 10) / 10;

  useEffect(() => {
    if (!userDoc || !stats) return;
    const trackDef = getTrackDefinition(userDoc.learningTrack);
    void syncLeaderboardEntry(userDoc.uid, {
      displayName: userDoc.name,
      photoURL: userDoc.photoURL,
      learningTrack: userDoc.learningTrack,
      trackName: trackDef.name,
      totalXp: stats.totalXp,
      currentStreak: stats.currentStreak,
      doneDays: stats.doneDays,
      totalFocusHours,
      levelName: stats.levelInfo.name,
    }).catch(() => {});

    const unsub = subscribeLeaderboard((entries) => {
      setLeaderboard(entries);
    });
    return () => unsub();
  }, [
    userDoc,
    stats?.totalXp,
    stats?.currentStreak,
    stats?.doneDays,
    totalFocusHours,
    stats?.levelInfo.name,
  ]);

  // Real-time Study Rooms WebSocket connection with auto-reconnect
  useEffect(() => {
    if (!userDoc) return;
    let disposed = false;
    let reconnectTimer: number | null = null;
    const trackDef = getTrackDefinition(userDoc.learningTrack);

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/study-rooms`);
      wsRef.current = ws;

      ws.onopen = () => {
        if (disposed) return;
        setWsConnected(true);
        const targetRoom = activeRoomIdRef.current || 'deep-work-lobby';
        ws.send(
          JSON.stringify({
            type: 'room:join',
            roomId: targetRoom,
            uid: userDoc.uid,
            name: userDoc.name,
            track: trackDef.name,
            statusMessage: myStatus,
          }),
        );
      };

      ws.onmessage = (ev) => {
        try {
          const data = JSON.parse(String(ev.data)) as Record<string, unknown>;
          if (data.type === 'rooms:list' && Array.isArray(data.rooms)) {
            setRooms(data.rooms as RoomSummary[]);
          } else if (data.type === 'room:created' && typeof data.roomId === 'string') {
            activeRoomIdRef.current = data.roomId;
            ws.send(
              JSON.stringify({
                type: 'room:join',
                roomId: data.roomId,
                uid: userDoc.uid,
                name: userDoc.name,
                track: trackDef.name,
                statusMessage: myStatus,
              }),
            );
          } else if (data.type === 'room:state' && data.room) {
            const roomState = data.room as ActiveRoomState;
            activeRoomIdRef.current = roomState.id;
            setActiveRoom(roomState);
          } else if (data.type === 'room:tick') {
            setActiveRoom((curr) => {
              if (!curr || curr.id !== data.roomId) return curr;
              return {
                ...curr,
                remainingSeconds: Number(data.remainingSeconds ?? curr.remainingSeconds),
                timerStatus: (data.timerStatus as ActiveRoomState['timerStatus']) ?? curr.timerStatus,
                phase: (data.phase as ActiveRoomState['phase']) ?? curr.phase,
              };
            });
          } else if (data.type === 'room:chat' && data.message) {
            const chatMsg = data.message as RoomChatMessage;
            setActiveRoom((curr) => {
              if (!curr || curr.id !== data.roomId) return curr;
              if (curr.messages.some((m) => m.id === chatMsg.id)) return curr;
              return {...curr, messages: [...curr.messages, chatMsg].slice(-60)};
            });
          }
        } catch {
          // ignore malformed frame
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 2000);
        }
      };
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
      wsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userDoc?.uid, userDoc?.name, userDoc?.learningTrack]);

  if (!userDoc || !stats) return null;

  const trackDef = getTrackDefinition(userDoc.learningTrack);

  const joinRoom = (roomId: string) => {
    activeRoomIdRef.current = roomId;
    wsRef.current?.send(
      JSON.stringify({
        type: 'room:join',
        roomId,
        uid: userDoc.uid,
        name: userDoc.name,
        track: trackDef.name,
        statusMessage: myStatus,
      }),
    );
  };

  const handleCreateRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newRoomName.trim();
    if (!name || !wsRef.current) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'room:create',
        name,
        track: trackDef.name,
      }),
    );
    setNewRoomName('');
    setShowCreateRoom(false);
  };

  const sendTimerAction = (
    action: 'start' | 'pause' | 'reset' | 'phase',
    extra?: {minutes?: number; phase?: 'focus' | 'break'},
  ) => {
    wsRef.current?.send(JSON.stringify({type: 'room:timer', action, ...extra}));
  };

  const handleStatusChange = (nextStatus: string) => {
    setMyStatus(nextStatus);
    wsRef.current?.send(JSON.stringify({type: 'room:status', statusMessage: nextStatus}));
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text || !wsRef.current) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'room:chat',
        id: `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
      }),
    );
    setChatInput('');
  };

  const handleManualSyncLeaderboard = async () => {
    setSyncingBoard(true);
    try {
      await syncLeaderboardEntry(userDoc.uid, {
        displayName: userDoc.name,
        photoURL: userDoc.photoURL,
        learningTrack: userDoc.learningTrack,
        trackName: trackDef.name,
        totalXp: stats.totalXp,
        currentStreak: stats.currentStreak,
        doneDays: stats.doneDays,
        totalFocusHours,
        levelName: stats.levelInfo.name,
      });
    } finally {
      setSyncingBoard(false);
    }
  };

  const filteredLeaderboard = useMemo(() => {
    const base =
      trackFilter === 'mine'
        ? leaderboard.filter((e) => e.learningTrack === userDoc.learningTrack)
        : leaderboard;
    return base;
  }, [leaderboard, trackFilter, userDoc.learningTrack]);

  const myRank = filteredLeaderboard.findIndex((e) => e.uid === userDoc.uid) + 1;
  const topXp = Math.max(500, filteredLeaderboard[0]?.totalXp ?? 500, stats.totalXp);

  const timerProgressPct = activeRoom
    ? Math.round(
        ((activeRoom.durationSeconds - activeRoom.remainingSeconds) /
          Math.max(1, activeRoom.durationSeconds)) *
          100,
      )
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">
            <span className="text-gradient-futuristic">
              Live Study Rooms &amp; Cohort Leaderboard
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            Co-study with synchronized focus timers, live accountability check-ins, and verified XP rankings.
          </p>
        </div>
        <StatusLabel tone={wsConnected ? 'success' : 'warning'} className="tabular-nums">
          <Users className="h-3.5 w-3.5" />
          {wsConnected ? 'Rooms Connected' : 'Reconnecting...'}
        </StatusLabel>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Live Study Rooms */}
        <div className="space-y-5 lg:col-span-7">
          {/* Room Switcher */}
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold">Focus Lobbies</h2>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowCreateRoom((v) => !v)}
              >
                <Plus className="h-4 w-4" /> New Study Room
              </Button>
            </div>

            {showCreateRoom && (
              <form onSubmit={handleCreateRoom} className="flex gap-2">
                <Input
                  placeholder="Room name (e.g. Weekend System Design Sprint)"
                  value={newRoomName}
                  onChange={(e) => setNewRoomName(e.target.value)}
                />
                <Button type="submit" size="sm">
                  Create
                </Button>
              </form>
            )}

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {rooms.map((r) => {
                const isSelected = activeRoom?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => joinRoom(r.id)}
                    className={cn(
                      'rounded-xl border p-3 text-left transition-colors',
                      isSelected
                        ? 'border-electric-500 bg-electric-500/10'
                        : 'border-slate-200/80 hover:border-electric-400 dark:border-slate-800',
                    )}
                  >
                    <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {r.name}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">{r.track}</p>
                    <div className="mt-2 flex items-center justify-between text-[11px] font-mono tabular-nums">
                      <span className="text-electric-500">
                        {r.participantCount} online
                      </span>
                      <span className="text-slate-500">{formatMMSS(r.remainingSeconds)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Active Room Timer + Participants + Chat */}
          {activeRoom && (
            <Card className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4 dark:border-slate-800">
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-electric-500">
                    {activeRoom.phase === 'focus' ? (
                      <Timer className="h-3.5 w-3.5" />
                    ) : (
                      <Coffee className="h-3.5 w-3.5" />
                    )}
                    {activeRoom.phase === 'focus' ? 'Shared Deep Focus' : 'Shared Break'}
                  </p>
                  <h3 className="font-display text-lg font-bold">{activeRoom.name}</h3>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant={activeRoom.phase === 'focus' ? 'primary' : 'outline'}
                    onClick={() => sendTimerAction('phase', {phase: 'focus'})}
                  >
                    Focus 25m
                  </Button>
                  <Button
                    size="sm"
                    variant={activeRoom.phase === 'break' ? 'primary' : 'outline'}
                    onClick={() => sendTimerAction('phase', {phase: 'break'})}
                  >
                    Break 5m
                  </Button>
                </div>
              </div>

              {/* Synchronized Timer HUD */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <span className="font-mono text-4xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
                    {formatMMSS(activeRoom.remainingSeconds)}
                  </span>
                  <div className="flex items-center gap-2">
                    {activeRoom.timerStatus === 'running' ? (
                      <Button size="sm" variant="secondary" onClick={() => sendTimerAction('pause')}>
                        <Pause className="h-4 w-4" /> Pause
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => sendTimerAction('start')}>
                        <Play className="h-4 w-4" /> Start Room Timer
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => sendTimerAction('reset')}
                      title="Reset shared timer"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <ProgressBar value={timerProgressPct} />
              </div>

              {/* Active Participants + My Status */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    Active Learners in Room ({activeRoom.participants.length})
                  </span>
                  <div className="flex items-center gap-1.5">
                    {['Deep Work', 'Coding', 'Quiz Prep', 'Break'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleStatusChange(st)}
                        className={cn(
                          'rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors',
                          myStatus === st
                            ? 'border-electric-500 bg-electric-500/12 text-electric-600 dark:text-sky-400'
                            : 'border-slate-200 text-slate-500 hover:border-electric-400 dark:border-slate-700',
                        )}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {activeRoom.participants.map((p) => (
                    <div
                      key={p.clientId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 px-3 py-2 text-xs dark:border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900 dark:text-white">
                          {p.name} {p.uid === userDoc.uid ? '(You)' : ''}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">{p.track}</p>
                      </div>
                      <StatusLabel tone="info" className="shrink-0">
                        {p.statusMessage}
                      </StatusLabel>
                    </div>
                  ))}
                </div>
              </div>

              {/* Live Room Chat */}
              <div className="space-y-2 border-t border-slate-200/80 pt-4 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500">Study Room Accountability Chat</p>
                <div className="h-44 space-y-2 overflow-y-auto rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/70">
                  {activeRoom.messages.length === 0 ? (
                    <p className="py-12 text-center text-xs text-slate-400">
                      Share your focus goal for this 25-minute sprint!
                    </p>
                  ) : (
                    activeRoom.messages.map((m) => (
                      <div key={m.id} className="text-xs leading-relaxed">
                        <span className="font-semibold text-electric-600 dark:text-sky-400">
                          {m.name}:{' '}
                        </span>
                        <span className="text-slate-800 dark:text-slate-200">{m.text}</span>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>
                <form onSubmit={handleSendChat} className="flex gap-2">
                  <Input
                    placeholder="Share what you're tackling in this sprint..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                  />
                  <Button type="submit" size="sm" disabled={!chatInput.trim()}>
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            </Card>
          )}
        </div>

        {/* Right 5 cols: Cohort Leaderboard & Weekly XP Challenge */}
        <div className="space-y-5 lg:col-span-5">
          <Card className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                  <Trophy className="h-5 w-5 text-amber-500" /> Verified Learner Ranks
                </h2>
                <p className="text-xs text-slate-500 tabular-nums">
                  Your rank: {myRank > 0 ? `#${myRank}` : 'Syncing...'} · {stats.totalXp} XP
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={syncingBoard}
                onClick={handleManualSyncLeaderboard}
              >
                <RefreshCw className={cn('h-3.5 w-3.5', syncingBoard && 'animate-spin')} />
                <span>Sync</span>
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200/80 bg-slate-100/70 p-1 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setTrackFilter('all')}
                className={cn(
                  'rounded-lg py-1.5 text-xs font-semibold transition-colors',
                  trackFilter === 'all'
                    ? 'bg-electric-500 text-white'
                    : 'text-slate-600 dark:text-slate-300',
                )}
              >
                All Tracks
              </button>
              <button
                type="button"
                onClick={() => setTrackFilter('mine')}
                className={cn(
                  'rounded-lg py-1.5 text-xs font-semibold transition-colors',
                  trackFilter === 'mine'
                    ? 'bg-electric-500 text-white'
                    : 'text-slate-600 dark:text-slate-300',
                )}
              >
                My Track Only
              </button>
            </div>

            <div className="max-h-[460px] space-y-2.5 overflow-y-auto pr-1">
              {filteredLeaderboard.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  No verified learners ranked in this filter yet.
                </p>
              ) : (
                filteredLeaderboard.map((entry, idx) => {
                  const isMe = entry.uid === userDoc.uid;
                  const pctOfLeader = Math.min(100, Math.round((entry.totalXp / topXp) * 100));
                  return (
                    <div
                      key={entry.uid}
                      className={cn(
                        'space-y-2 rounded-xl border p-3',
                        isMe
                          ? 'border-electric-500 bg-electric-500/8'
                          : 'border-slate-200/80 dark:border-slate-800',
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-bold tabular-nums dark:bg-slate-800">
                            {idx === 0 ? <Crown className="h-4 w-4 text-amber-500" /> : `#${idx + 1}`}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                              {entry.displayName} {isMe ? '(You)' : ''}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {entry.trackName} · {entry.doneDays}/90d
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right font-mono tabular-nums">
                          <p className="text-xs font-bold text-electric-600 dark:text-sky-400">
                            {entry.totalXp} XP
                          </p>
                          <p className="flex items-center justify-end gap-1 text-[11px] text-amber-500">
                            <Flame className="h-3 w-3" /> {entry.currentStreak}d
                          </p>
                        </div>
                      </div>
                      <ProgressBar value={pctOfLeader} />
                    </div>
                  );
                })
              )}
            </div>
          </Card>

          <Card className="space-y-2">
            <h3 className="font-display text-sm font-bold">Weekly XP Cohort Challenge</h3>
            <p className="text-xs text-slate-500">
              Complete daily tasks, topic quizzes, and live focus sprints to climb the verified leaderboard.
            </p>
            <div className="flex items-center justify-between pt-1 text-xs font-semibold tabular-nums">
              <span>Your Level: {stats.levelInfo.name}</span>
              <span className="font-mono text-electric-500">{totalFocusHours}h focus logged</span>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
