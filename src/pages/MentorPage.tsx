import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  BookMarked,
  BookmarkPlus,
  Bot,
  BrainCircuit,
  Briefcase,
  Bug,
  Check,
  CheckSquare,
  Clock,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  GraduationCap,
  History,
  ImagePlus,
  Layers,
  Link2,
  Mic,
  MicOff,
  NotebookPen,
  PhoneCall,
  Plus,
  Send,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {useApp, useTrackRoadmap} from '@/context/AuthContext';
import {getTrackDefinition, TRACKS} from '@/data/roadmaps';
import {SandboxLanguage} from '@/data/sandboxChallenges';
import {
  removeDocItem,
  saveFlashcard,
  saveMentorThread,
  saveNote,
  saveResource,
  saveStudyGuide,
  switchLearningTrack,
  updateStudyGuideBlocks,
} from '@/lib/firebase/firestore';
import {cn, getTodayISO} from '@/lib/utils';
import {
  MentorChatMessage,
  MentorMode,
  MentorSource,
  SavedStudyGuide,
  StudyGuideData,
  TrackId,
} from '@/types';
import {VoiceInterviewPanel} from '@/components/mentor/VoiceInterviewPanel';
import {SceneErrorBoundary} from '@/components/ui/spatial3d';
import {Button, Card, Input, ProgressBar, Select, Textarea} from '@/components/ui/primitives';

const HoloOrbScene = React.lazy(() => import('@/components/three/HoloOrbScene'));

export interface SandboxSnippetPayload {
  language: SandboxLanguage;
  code?: string;
  html?: string;
  css?: string;
  title?: string;
}

const MODE_OPTIONS: {
  id: MentorMode;
  label: string;
  hint: string;
  icon: React.ElementType;
}[] = [
  {id: 'tutor', label: 'Tutor', hint: 'Clear explanations & examples', icon: GraduationCap},
  {id: 'socratic', label: 'Socratic', hint: 'Guided hints without spoilers', icon: BrainCircuit},
  {id: 'interview', label: 'Interview', hint: 'Mock Q&A with rubric scoring', icon: Briefcase},
  {id: 'debug', label: 'Code Review', hint: 'Find bugs & optimize complexity', icon: Bug},
];

function mapFenceLangToSandbox(lang: string): SandboxLanguage | null {
  const clean = lang.trim().toLowerCase();
  if (['js', 'javascript', 'jsx', 'ts', 'typescript'].includes(clean)) return 'javascript';
  if (['py', 'python', 'python3'].includes(clean)) return 'python';
  if (['html', 'htm', 'css'].includes(clean)) return 'html-css';
  return null;
}

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md bg-slate-200/80 px-1.5 py-0.5 font-mono text-[12px] text-slate-900 dark:bg-slate-800 dark:text-sky-300"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function CodeBlockCard({
  lang,
  code,
  onOpenSandbox,
}: {
  lang: string;
  code: string;
  onOpenSandbox?: (payload: SandboxSnippetPayload) => void;
}) {
  const [copied, setCopied] = useState(false);
  const sandboxLang = mapFenceLangToSandbox(lang);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted iframe contexts
    }
  };

  const handleRunInSandbox = () => {
    if (!onOpenSandbox || !sandboxLang) return;
    if (sandboxLang === 'html-css') {
      if (lang.trim().toLowerCase() === 'css') {
        onOpenSandbox({
          language: 'html-css',
          html: '<div class="demo">Preview container</div>',
          css: code,
          title: 'Mentor CSS Snippet',
        });
      } else {
        onOpenSandbox({
          language: 'html-css',
          html: code,
          css: 'body { font-family: system-ui, sans-serif; padding: 20px; }',
          title: 'Mentor HTML Snippet',
        });
      }
      return;
    }
    onOpenSandbox({
      language: sandboxLang,
      code,
      title: `Mentor ${sandboxLang === 'python' ? 'Python' : 'JavaScript'} Snippet`,
    });
  };

  return (
    <div className="my-2 overflow-hidden rounded-xl border border-slate-200/80 bg-slate-950 dark:border-slate-800">
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-1.5 text-[11px] text-slate-400">
        <span className="font-mono uppercase">{lang || 'code'}</span>
        <div className="flex items-center gap-2">
          {sandboxLang && onOpenSandbox && (
            <button
              type="button"
              onClick={handleRunInSandbox}
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium text-sky-400 transition-colors hover:bg-slate-800 hover:text-sky-300"
            >
              <Code2 className="h-3 w-3" /> Run in Sandbox
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-400" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> Copy
              </>
            )}
          </button>
        </div>
      </div>
      <pre className="overflow-x-auto p-3 font-mono text-xs leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function FormattedMessage({
  text,
  onOpenSandbox,
}: {
  text: string;
  onOpenSandbox?: (payload: SandboxSnippetPayload) => void;
}) {
  const segments = text.split(/(```[a-zA-Z0-9_-]*\n[\s\S]*?```|```[\s\S]*?```)/g);
  return (
    <div className="space-y-2 text-sm leading-relaxed">
      {segments.map((seg, idx) => {
        if (seg.startsWith('```') && seg.endsWith('```')) {
          const match = seg.match(/^```([a-zA-Z0-9_-]*)\n?([\s\S]*)```$/);
          const lang = match?.[1] ?? '';
          const inner = (match?.[2] ?? seg.slice(3, -3)).trimEnd();
          return <CodeBlockCard key={idx} lang={lang} code={inner} onOpenSandbox={onOpenSandbox} />;
        }
        const trimmed = seg.trim();
        if (!trimmed) return null;
        return (
          <p key={idx} className="whitespace-pre-wrap">
            {renderInlineFormatting(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

export function MentorPage({
  onOpenSandbox,
}: {
  onOpenSandbox?: (payload: SandboxSnippetPayload) => void;
}) {
  const {
    userDoc,
    stats,
    progressMap,
    notes,
    flashcards,
    resources,
    projects,
    focusSessions,
    internships,
    mentorThreads,
    studyGuides,
  } = useApp();
  const roadmap = useTrackRoadmap();

  const [selectedDay, setSelectedDay] = useState<number>(stats?.currentDay ?? 1);
  const [mode, setMode] = useState<MentorMode>('tutor');
  const [depth, setDepth] = useState<'fast' | 'deep'>('fast');
  const [useWebSearch, setUseWebSearch] = useState(true);

  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [messages, setMessages] = useState<MentorChatMessage[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  const [inputText, setInputText] = useState('');
  const [showCodeAttach, setShowCodeAttach] = useState(false);
  const [attachedCode, setAttachedCode] = useState('');
  const [attachedLang, setAttachedLang] = useState('javascript');
  const [showUrlAttach, setShowUrlAttach] = useState(false);
  const [referenceUrl, setReferenceUrl] = useState('');
  const [attachedImage, setAttachedImage] = useState<{
    mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
    data: string;
    previewUrl: string;
    name: string;
  } | null>(null);
  const [sessionImagePreviews, setSessionImagePreviews] = useState<Record<string, string>>({});
  const [showVoiceInterview, setShowVoiceInterview] = useState(false);

  const [streaming, setStreaming] = useState(false);
  const [streamStatus, setStreamStatus] = useState<string | null>(null);
  const [chatError, setChatError] = useState('');
  const [savedReplyId, setSavedReplyId] = useState<string | null>(null);
  const [cardsNoticeId, setCardsNoticeId] = useState<string | null>(null);
  const [extractingCardMsgId, setExtractingCardMsgId] = useState<string | null>(null);
  const [savingSourceUri, setSavingSourceUri] = useState<string | null>(null);

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [listening, setListening] = useState(false);

  const [guideTab, setGuideTab] = useState<'active' | 'saved'>('active');
  const [focusMins, setFocusMins] = useState<number>(userDoc?.dailyFocusMinutes ?? 60);
  const [studyStyle, setStudyStyle] = useState<'balanced' | 'hands-on' | 'interview-prep'>(
    'balanced',
  );
  const [generatingGuide, setGeneratingGuide] = useState(false);
  const [guideError, setGuideError] = useState('');
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null);
  const [studyGuide, setStudyGuide] = useState<StudyGuideData | null>(null);
  const [completedBlocks, setCompletedBlocks] = useState<number[]>([]);
  const [guideSavedNote, setGuideSavedNote] = useState(false);
  const [guideCardsNotice, setGuideCardsNotice] = useState('');

  const chatEndRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<{stop: () => void} | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: unknown;
      webkitSpeechRecognition?: unknown;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages, streaming]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const todayIso = getTodayISO();

  const realDataPayload = useMemo(() => {
    const progressRecords = Object.values(progressMap).map((p) => {
      const planTopic = roadmap[p.dayNumber - 1]?.topic ?? `Day ${p.dayNumber}`;
      return {
        dayNumber: p.dayNumber,
        topic: p.customTopic || planTopic,
        status: p.status,
        quizScore: typeof p.quizScore === 'number' ? p.quizScore : null,
        focusMinutes: p.focusMinutes,
        notes: p.notes.slice(0, 220),
      };
    });

    const sortedCards = [...flashcards].sort((a, b) => {
      const aScore = (a.nextReview <= todayIso ? 2 : 0) + (a.lastRating === 'again' ? 2 : 0);
      const bScore = (b.nextReview <= todayIso ? 2 : 0) + (b.lastRating === 'again' ? 2 : 0);
      return bScore - aScore;
    });

    return {
      notes: notes.map((n) => ({
        title: n.title,
        topic: n.topic,
        dayNumber: n.dayNumber ?? 0,
        date: n.date,
        content: n.content,
      })),
      flashcards: sortedCards.map((c) => ({
        question: c.question,
        answer: c.answer,
        topic: c.topic,
        nextReview: c.nextReview,
        lastRating: c.lastRating ?? 'none',
        isDue: c.nextReview <= todayIso,
      })),
      progressRecords,
      projects: projects.map((p) => ({
        week: p.week,
        title: p.title,
        status: p.status,
        deadline: p.deadline,
        repoUrl: p.repoUrl ?? '',
      })),
      resources: resources.map((r) => ({
        title: r.title,
        url: r.url,
        category: r.category,
      })),
      focusSessions: focusSessions.map((f) => ({
        topic: f.topic,
        durationMinutes: f.durationMinutes,
        date: f.date,
        mode: f.mode,
      })),
      internships: internships.map((j) => ({
        company: j.company,
        role: j.role,
        status: j.status,
      })),
      skills: userDoc?.skills ?? [],
    };
  }, [
    progressMap,
    roadmap,
    flashcards,
    todayIso,
    notes,
    projects,
    resources,
    focusSessions,
    internships,
    userDoc?.skills,
  ]);

  if (!userDoc || !stats) return null;

  const track = getTrackDefinition(userDoc.learningTrack);
  const dayPlan = roadmap[selectedDay - 1] ?? roadmap[0];
  const dayEntry = progressMap[selectedDay];
  const topic = dayEntry?.customTopic || dayPlan.topic;
  const completedTasks = dayEntry?.completedTasks ?? [];
  const remainingTasks = dayPlan.tasks.filter((tItem) => !completedTasks.includes(tItem));
  const dueFlashcardsCount = flashcards.filter((c) => c.nextReview <= todayIso).length;

  const starterPromptsByMode: Record<MentorMode, string[]> = {
    tutor: [
      `Analyze my missed days, quiz scores & due flashcards and tell me what to focus on today.`,
      `Search latest docs & real-world best practices for "${topic}" with a runnable example.`,
      `Review my saved notes & flashcards on "${topic}" and fill any gaps.`,
    ],
    socratic: [
      `Coach me step-by-step on "${topic}" based on my current progress — start with Question 1.`,
      `Give me a real-world scenario about "${topic}" and guide me without spoiling the solution.`,
      `Test my understanding of "${topic}" using my weak areas and past quiz history.`,
    ],
    interview: [
      `Start a 3-question technical mock interview on "${topic}" tailored to my track & projects.`,
      `Ask me an interview question connecting "${topic}" with one of my weekly projects.`,
      `Quiz me on edge cases, trade-offs, and latest production patterns for "${topic}".`,
    ],
    debug: [
      `Review my code snippet below for bugs, edge cases, and cleaner patterns.`,
      `Check my active projects and warn me about architectural pitfalls in "${topic}".`,
      `Walk me through debugging a failing test case for "${topic}".`,
    ],
  };

  const quickFollowUps =
    mode === 'interview'
      ? ['Ask the next question', 'Score my approach & explain optimal answer', 'Search latest industry practices']
      : mode === 'socratic'
        ? ['Give me a small hint', 'Check my saved notes for clues', 'Show the full example now']
        : ['Analyze my weak spots from real data', 'Search latest official docs', 'Explain in simple Hinglish'];

  const startNewThread = () => {
    abortControllerRef.current?.abort();
    setStreaming(false);
    setActiveThreadId(null);
    setMessages([]);
    setChatError('');
  };

  const loadThread = (threadId: string) => {
    const found = mentorThreads.find((tItem) => tItem.id === threadId);
    if (!found) return;
    abortControllerRef.current?.abort();
    setStreaming(false);
    setActiveThreadId(found.id);
    setSelectedDay(found.dayNumber);
    setMode(found.mode);
    setMessages(found.messages);
    setChatError('');
    setShowHistory(false);
  };

  const handleStopStream = () => {
    abortControllerRef.current?.abort();
    setStreaming(false);
  };

  const processImageFile = async (file: File) => {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setChatError('Please attach a PNG, JPEG, or WebP screenshot or diagram.');
      return;
    }
    setChatError('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Could not decode image.'));
        el.src = dataUrl;
      });

      const maxDim = 1400;
      const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable.');
      ctx.drawImage(img, 0, 0, width, height);

      const outMime: 'image/png' | 'image/jpeg' =
        file.type === 'image/png' && file.size < 1_200_000 ? 'image/png' : 'image/jpeg';
      const compressedUrl =
        outMime === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85);
      const base64 = compressedUrl.split(',')[1] || '';
      if (!base64) throw new Error('Empty image payload.');

      setAttachedImage({
        mimeType: outMime,
        data: base64,
        previewUrl: compressedUrl,
        name: file.name || `screenshot-${Date.now()}.${outMime === 'image/png' ? 'png' : 'jpg'}`,
      });
    } catch (err: unknown) {
      setChatError(err instanceof Error ? err.message : 'Failed to process screenshot.');
    }
  };

  const sendMessage = async (rawText: string) => {
    const cleanText = rawText.trim();
    const cleanCode = attachedCode.trim();
    const cleanRefUrl = referenceUrl.trim();
    const currentImage = attachedImage;
    if ((!cleanText && !cleanCode && !cleanRefUrl && !currentImage) || streaming) return;

    const baseText =
      cleanText ||
      (currentImage
        ? 'Please analyze this screenshot/diagram, explain any errors or key concepts, and guide me on the next step.'
        : cleanCode
          ? 'Please review this snippet and explain any issues or improvements:'
          : `Please summarize and apply insights from ${cleanRefUrl} to "${topic}".`);
    const combinedMessage = cleanCode
      ? `${baseText}\n\n\`\`\`${attachedLang}\n${cleanCode}\n\`\`\``
      : baseText;

    setChatError('');
    const userMsgId = `u-${Date.now()}`;
    const userMsg: MentorChatMessage = {
      id: userMsgId,
      role: 'user',
      text: cleanRefUrl ? `${combinedMessage}\n\nReference: ${cleanRefUrl}` : combinedMessage,
      ...(currentImage ? {imageLabel: currentImage.name} : {}),
      createdAtMs: Date.now(),
    };
    if (currentImage) {
      setSessionImagePreviews((prev) => ({...prev, [userMsgId]: currentImage.previewUrl}));
    }
    const modelId = `m-${Date.now() + 1}`;
    const priorHistory = messages.map((m) => ({role: m.role, text: m.text}));
    const optimisticMessages: MentorChatMessage[] = [
      ...messages,
      userMsg,
      {id: modelId, role: 'model', text: '', createdAtMs: Date.now()},
    ];

    setMessages(optimisticMessages);
    setInputText('');
    setAttachedCode('');
    setShowCodeAttach(false);
    setReferenceUrl('');
    setShowUrlAttach(false);
    setAttachedImage(null);
    setStreamStatus(
      currentImage
        ? 'Inspecting your screenshot & checking study context...'
        : useWebSearch
          ? 'Searching live web & checking your study data...'
          : 'Checking your study data...',
    );
    setStreaming(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    let finalReplyText = '';
    let finalSources: MentorSource[] = [];
    let finalDataUsed: string[] = [];

    try {
      const res = await fetch('/api/mentor/chat', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        signal: controller.signal,
        body: JSON.stringify({
          track: track.name,
          dayNumber: selectedDay,
          topic,
          weeklyGoal: dayPlan.weeklyGoal,
          streak: stats.currentStreak,
          mode,
          depth,
          useWebSearch,
          referenceUrl: cleanRefUrl || undefined,
          ...(currentImage
            ? {image: {mimeType: currentImage.mimeType, data: currentImage.data}}
            : {}),
          learnerContext: {
            name: userDoc.name,
            targetOutcome: userDoc.targetOutcome,
            dayStatus: dayEntry?.status ?? 'pending',
            completedTasks,
            remainingTasks,
            quizScore: typeof dayEntry?.quizScore === 'number' ? dayEntry.quizScore : undefined,
            completionRate: stats.completionRate,
            dueFlashcardsCount,
            language: userDoc.language,
          },
          realData: realDataPayload,
          history: priorHistory,
          message: combinedMessage,
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || contentType.includes('application/json')) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Mentor error (${res.status}).`);
      }
      if (!res.body) {
        throw new Error('No response stream received from server.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const {value, done} = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, {stream: true});
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const cleanLine = line.trim();
          if (!cleanLine.startsWith('data:')) continue;
          const payload = cleanLine.slice(5).trim();
          if (payload === '[DONE]') break;

          const parsed = JSON.parse(payload) as {
            text?: string;
            status?: string;
            sources?: MentorSource[];
            dataUsed?: string[];
            error?: string;
          };
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          if (parsed.status) {
            setStreamStatus(parsed.status);
          }
          if (parsed.text) {
            finalReplyText += parsed.text;
            setMessages((prev) =>
              prev.map((m) => (m.id === modelId ? {...m, text: finalReplyText} : m)),
            );
          }
          if (Array.isArray(parsed.sources) && parsed.sources.length > 0) {
            finalSources = parsed.sources;
            setMessages((prev) =>
              prev.map((m) => (m.id === modelId ? {...m, sources: finalSources} : m)),
            );
          }
          if (Array.isArray(parsed.dataUsed) && parsed.dataUsed.length > 0) {
            finalDataUsed = parsed.dataUsed;
            setMessages((prev) =>
              prev.map((m) => (m.id === modelId ? {...m, dataUsed: finalDataUsed} : m)),
            );
          }
        }
      }

      if (finalReplyText.trim()) {
        const persistedMessages: MentorChatMessage[] = [
          ...messages,
          userMsg,
          {
            id: modelId,
            role: 'model',
            text: finalReplyText,
            ...(finalSources.length > 0 ? {sources: finalSources} : {}),
            ...(finalDataUsed.length > 0 ? {dataUsed: finalDataUsed} : {}),
            createdAtMs: Date.now(),
          },
        ];
        const firstUserTitle =
          persistedMessages.find((m) => m.role === 'user')?.text.split('\n')[0].slice(0, 72) ||
          topic;
        const savedId = await saveMentorThread(
          userDoc.uid,
          {
            id: activeThreadId ?? undefined,
            title: firstUserTitle,
            dayNumber: selectedDay,
            topic,
            mode,
            messages: persistedMessages,
          },
          Boolean(activeThreadId),
        );
        if (!activeThreadId && savedId) {
          setActiveThreadId(savedId);
        }
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Failed to contact AI Mentor.';
      setChatError(msg);
      setMessages((prev) => prev.filter((m) => m.id !== modelId || m.text.length > 0));
    } finally {
      abortControllerRef.current = null;
      setStreamStatus(null);
      setStreaming(false);
    }
  };

  const handleSaveSourceAsResource = async (src: MentorSource) => {
    setSavingSourceUri(src.uri);
    try {
      await saveResource(userDoc.uid, {
        title: src.title.slice(0, 160),
        url: src.uri.slice(0, 1000),
        category: 'Article',
        notes: `Saved from Day ${selectedDay} AI Mentor (${topic})`,
      });
    } finally {
      setSavingSourceUri(null);
    }
  };

  const handleSaveReplyToNotes = async (msg: MentorChatMessage) => {
    await saveNote(userDoc.uid, {
      title: `Mentor Insight: ${topic}`.slice(0, 160),
      topic: topic.slice(0, 100),
      content: msg.text,
      date: getTodayISO(),
      dayNumber: selectedDay,
    });
    setSavedReplyId(msg.id);
    setTimeout(() => setSavedReplyId((curr) => (curr === msg.id ? null : curr)), 2800);
  };

  const handleExtractFlashcards = async (sourceText: string, sourceId: string) => {
    setExtractingCardMsgId(sourceId);
    setChatError('');
    try {
      const res = await fetch('/api/mentor/flashcards', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({topic, sourceText}),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.error || 'Could not extract flashcards.');
        return;
      }
      const cards: Array<{question: string; answer: string}> = data.cards || [];
      for (let i = 0; i < cards.length; i++) {
        await saveFlashcard(
          userDoc.uid,
          {
            question: cards[i].question,
            answer: cards[i].answer,
            topic: topic.slice(0, 100),
          },
        );
      }
      if (sourceId === 'study-guide') {
        setGuideCardsNotice(`+${cards.length} flashcards saved`);
        setTimeout(() => setGuideCardsNotice(''), 3000);
      } else {
        setCardsNoticeId(sourceId);
        setTimeout(() => setCardsNoticeId((c) => (c === sourceId ? null : c)), 3000);
      }
    } catch {
      setChatError('Network error while extracting flashcards.');
    } finally {
      setExtractingCardMsgId(null);
    }
  };

  const toggleSpeak = (msg: MentorChatMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const plain = msg.text.replace(/```[\s\S]*?```/g, ' Code snippet omitted. ').replace(/[*`#]/g, '');
    const utter = new SpeechSynthesisUtterance(plain);
    utter.onend = () => setSpeakingId(null);
    utter.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceInput = () => {
    if (!speechSupported) return;
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) return;
    const rec = new Rec();
    rec.lang = userDoc.language === 'hi' ? 'hi-IN' : 'en-US';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const handleGenerateGuide = async () => {
    setGeneratingGuide(true);
    setGuideError('');
    setGuideSavedNote(false);
    try {
      const res = await fetch('/api/study-guide', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          track: track.name,
          dayNumber: selectedDay,
          topic,
          weeklyGoal: dayPlan.weeklyGoal,
          focusMinutes: focusMins,
          learningStyle: studyStyle,
          remainingTasks,
          quizScore: typeof dayEntry?.quizScore === 'number' ? dayEntry.quizScore : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setGuideError(data.error || 'Could not generate study guide.');
      } else {
        const nextGuide = data.guide as StudyGuideData;
        setStudyGuide(nextGuide);
        setCompletedBlocks([]);
        setGuideTab('active');
        const newId = await saveStudyGuide(userDoc.uid, {
          dayNumber: selectedDay,
          topic,
          focusMinutes: focusMins,
          learningStyle: studyStyle,
          guide: nextGuide,
          completedBlocks: [],
        });
        setActiveGuideId(newId);
      }
    } catch {
      setGuideError('Network error while generating customized study guide.');
    } finally {
      setGeneratingGuide(false);
    }
  };

  const handleSelectSavedGuide = (g: SavedStudyGuide) => {
    setActiveGuideId(g.id);
    setStudyGuide({
      title: g.title,
      summary: g.summary,
      keyConcepts: g.keyConcepts,
      timeboxedPlan: g.timeboxedPlan,
      practicePrompt: g.practicePrompt,
      pitfalls: g.pitfalls,
    });
    setCompletedBlocks(g.completedBlocks ?? []);
    setSelectedDay(g.dayNumber);
    setFocusMins(g.focusMinutes);
    setStudyStyle(g.learningStyle);
    setGuideTab('active');
  };

  const handleToggleGuideBlock = async (idx: number) => {
    const next = completedBlocks.includes(idx)
      ? completedBlocks.filter((i) => i !== idx)
      : [...completedBlocks, idx];
    setCompletedBlocks(next);
    if (activeGuideId) {
      await updateStudyGuideBlocks(userDoc.uid, activeGuideId, next);
    }
  };

  const handleSaveGuideToNotes = async () => {
    if (!studyGuide) return;
    const formatted = [
      studyGuide.summary,
      '',
      'TIMEBOXED STUDY PLAN:',
      ...studyGuide.timeboxedPlan.map((b) => `- ${b.block} (${b.minutes}m): ${b.activity}`),
      '',
      'KEY CONCEPTS:',
      ...studyGuide.keyConcepts.map((c) => `• ${c.name}: ${c.explanation}\n  Example: ${c.example}`),
      '',
      `HANDS-ON CHALLENGE:\n${studyGuide.practicePrompt}`,
      '',
      'COMMON PITFALLS:',
      ...studyGuide.pitfalls.map((p) => `- ${p}`),
    ].join('\n');

    await saveNote(userDoc.uid, {
      title: studyGuide.title.slice(0, 160),
      topic: topic.slice(0, 100),
      content: formatted,
      date: getTodayISO(),
      dayNumber: selectedDay,
    });
    setGuideSavedNote(true);
    setTimeout(() => setGuideSavedNote(false), 2800);
  };

  const activeGuideProgressPct = studyGuide?.timeboxedPlan?.length
    ? Math.round((completedBlocks.length / studyGuide.timeboxedPlan.length) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Studio Header with 3D Holographic AI Orb */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#22D3EE]/35 bg-[#060b18] shadow-[0_0_24px_-6px_rgba(34,211,238,0.5)]">
            <SceneErrorBoundary
              fallback={
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0ea5e9]/30 to-[#8b5cf6]/30 text-[#22d3ee]">
                  <Bot className="h-7 w-7" />
                </div>
              }
            >
              <React.Suspense
                fallback={
                  <div className="flex h-full w-full items-center justify-center text-[#22d3ee]">
                    <Bot className="h-6 w-6" />
                  </div>
                }
              >
                <HoloOrbScene active={streaming || generatingGuide} className="h-full w-full" />
              </React.Suspense>
            </SceneErrorBoundary>
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">
              <span className="text-gradient-futuristic">AI Mentor &amp; Study Guide Studio</span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-[#94A3B8] tabular-nums">
              {track.name} · Day {selectedDay}/90 · {stats.completionRate}% course completion ·{' '}
              {stats.currentStreak}d streak · {remainingTasks.length} tasks remaining today
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="w-full sm:w-48">
            <Select
              value={userDoc.learningTrack}
              onChange={(e) => {
                const next = e.target.value as TrackId;
                if (next !== userDoc.learningTrack) {
                  void switchLearningTrack(userDoc.uid, next, userDoc.startDate);
                }
              }}
              aria-label="Select course"
            >
              {TRACKS.map((tr) => (
                <option key={tr.id} value={tr.id}>
                  {tr.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="w-full sm:w-64">
            <Select
              value={selectedDay}
              onChange={(e) => setSelectedDay(Number(e.target.value))}
              aria-label="Select roadmap day"
            >
              {roadmap.map((d) => (
                <option key={d.dayNumber} value={d.dayNumber}>
                  Day {d.dayNumber}: {progressMap[d.dayNumber]?.customTopic || d.topic}
                </option>
              ))}
            </Select>
          </div>
          <Button size="sm" variant="secondary" onClick={() => setShowVoiceInterview(true)}>
            <PhoneCall className="h-4 w-4 text-emerald-500" /> Voice Interview
          </Button>
          <Button
            size="sm"
            variant={showHistory ? 'primary' : 'outline'}
            onClick={() => setShowHistory((v) => !v)}
          >
            <History className="h-4 w-4" />
            <span className="tabular-nums">Threads ({mentorThreads.length})</span>
          </Button>
          <Button size="sm" variant="outline" onClick={startNewThread}>
            <Plus className="h-4 w-4" /> New Chat
          </Button>
        </div>
      </div>

      {/* Collapsible Saved Threads Drawer */}
      {showHistory && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold">Saved Mentor Threads</h2>
            <span className="text-xs text-slate-400 tabular-nums">
              {mentorThreads.length} saved conversations
            </span>
          </div>
          {mentorThreads.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              Your mentor conversations automatically save here once you send your first message.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {mentorThreads.map((th) => {
                const isActive = th.id === activeThreadId;
                return (
                  <div
                    key={th.id}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors',
                      isActive
                        ? 'border-electric-500 bg-electric-500/8'
                        : 'border-slate-200/80 hover:border-electric-400 dark:border-slate-800',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => loadThread(th.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {th.title}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500 tabular-nums">
                        Day {th.dayNumber} · {th.mode} · {th.messages.length} msgs
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeThreadId === th.id) startNewThread();
                        void removeDocItem(userDoc.uid, 'mentorThreads', th.id);
                      }}
                      aria-label="Delete mentor thread"
                      className="flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      )}

      {/* Main Split Studio */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols: Advanced AI Mentor */}
        <Card className="flex h-[740px] flex-col justify-between overflow-hidden p-0 lg:col-span-7">
          {/* Top Mode & Capability Bar */}
          <div className="space-y-3 border-b border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-electric-500">
                  <Bot className="h-4 w-4" />
                  <span>
                    Day {selectedDay} Mentor · {MODE_OPTIONS.find((m) => m.id === mode)?.label} Mode
                  </span>
                </p>
                <h2 className="truncate font-display text-base font-bold text-slate-900 dark:text-white">
                  {topic}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDepth((d) => (d === 'fast' ? 'deep' : 'fast'))}
                  title="Switch between Fast responses and Deep Technical Reasoning"
                  className={cn(
                    'inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors',
                    depth === 'deep'
                      ? 'border-electric-500 bg-electric-500/12 text-electric-600 dark:text-sky-400'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800',
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{depth === 'deep' ? 'Deep Think' : 'Fast'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setUseWebSearch((w) => !w)}
                  title="Ground mentor replies with live Google Search docs & references"
                  className={cn(
                    'inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors',
                    useWebSearch
                      ? 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-400'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800',
                  )}
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>Web Grounding</span>
                </button>
              </div>
            </div>

            {/* 4 Coaching Mode Tabs */}
            <div
              role="tablist"
              aria-label="AI Mentor Coaching Mode"
              className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200/80 bg-slate-100/70 p-1 sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
            >
              {MODE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    title={opt.hint}
                    onClick={() => setMode(opt.id)}
                    className={cn(
                      'inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-all',
                      active
                        ? 'bg-electric-500 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Conversation Stream */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center space-y-4 text-center">
                <div className="relative h-44 w-44">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-[#22D3EE]/30 via-[#2563EB]/20 to-[#A855F7]/30 blur-2xl"
                  />
                  <SceneErrorBoundary
                    fallback={
                      <div className="flex h-full w-full items-center justify-center rounded-full border border-[#22D3EE]/35 bg-[#060b18] text-[#22D3EE]">
                        <Bot className="h-12 w-12" />
                      </div>
                    }
                  >
                    <React.Suspense
                      fallback={
                        <div className="flex h-full w-full items-center justify-center text-[#22D3EE]">
                          <Bot className="h-10 w-10" />
                        </div>
                      }
                    >
                      <HoloOrbScene active={streaming} className="relative z-10 h-full w-full" />
                    </React.Suspense>
                  </SceneErrorBoundary>
                </div>
                <div className="max-w-md space-y-1">
                  <p className="font-display text-lg font-bold">
                    {MODE_OPTIONS.find((m) => m.id === mode)?.label} Mentor Ready
                  </p>
                  <p className="text-xs text-slate-500">
                    {MODE_OPTIONS.find((m) => m.id === mode)?.hint}. Aware of your Day {selectedDay}{' '}
                    tasks, streak ({stats.currentStreak}d), and quiz progress.
                  </p>
                </div>
                <div className="flex w-full max-w-lg flex-col gap-2 pt-2">
                  {starterPromptsByMode[mode].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => {
                        if (mode === 'debug' && prompt.includes('Review my code')) {
                          setShowCodeAttach(true);
                          setInputText('Please review this snippet for bugs and complexity:');
                        } else {
                          void sendMessage(prompt);
                        }
                      }}
                      className="min-h-[40px] rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2 text-left text-xs font-medium text-slate-700 transition-colors hover:border-electric-400 hover:text-electric-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-300 dark:hover:text-sky-400"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg, msgIdx) => {
                const isLastModel =
                  msg.role === 'model' && msgIdx === messages.length - 1 && !streaming;
                return (
                  <div
                    key={msg.id}
                    className={cn(
                      'flex flex-col gap-1.5',
                      msg.role === 'user' ? 'items-end' : 'items-start',
                    )}
                  >
                    <div
                      className={cn(
                        'max-w-[92%] rounded-2xl px-4 py-3',
                        msg.role === 'user'
                          ? 'bg-electric-500 text-white'
                          : 'border border-slate-200/80 bg-slate-50/90 text-slate-800 dark:border-slate-800 dark:bg-slate-900/90 dark:text-slate-200',
                      )}
                    >
                      {msg.imageLabel && (
                        <div className="mb-2 space-y-1.5">
                          {sessionImagePreviews[msg.id] && (
                            <img
                              src={sessionImagePreviews[msg.id]}
                              alt={msg.imageLabel}
                              className="max-h-48 rounded-lg border border-white/20 object-contain"
                            />
                          )}
                          <p
                            className={cn(
                              'inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium',
                              msg.role === 'user'
                                ? 'bg-white/15 text-white'
                                : 'bg-slate-200/70 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                            )}
                          >
                            <ImagePlus className="h-3 w-3" /> {msg.imageLabel}
                          </p>
                        </div>
                      )}
                      {msg.role === 'model' && !msg.text && streaming ? (
                        <span className="text-xs text-slate-400">
                          {streamStatus ||
                            (depth === 'deep'
                              ? 'Reasoning deeply...'
                              : useWebSearch
                                ? 'Searching docs & composing...'
                                : 'Thinking...')}
                        </span>
                      ) : (
                        <FormattedMessage text={msg.text} onOpenSandbox={onOpenSandbox} />
                      )}

                      {msg.dataUsed && msg.dataUsed.length > 0 && (
                        <p className="mt-2.5 border-t border-slate-200/70 pt-2 text-[11px] font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
                          Live data consulted: {msg.dataUsed.join(' · ')}
                        </p>
                      )}

                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-2.5 space-y-1.5 border-t border-slate-200/70 pt-2.5 dark:border-slate-800">
                          <p className="text-[11px] font-semibold text-slate-500">
                            Verified Web Sources
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {msg.sources.map((src) => {
                              const alreadySaved = resources.some((r) => r.url === src.uri);
                              const isSaving = savingSourceUri === src.uri;
                              return (
                                <div
                                  key={src.uri}
                                  className="inline-flex max-w-full items-center gap-1 rounded-lg border border-slate-200/80 bg-white px-2 py-1 text-[11px] dark:border-slate-700 dark:bg-slate-950"
                                >
                                  <a
                                    href={src.uri}
                                    target="_blank"
                                    rel="noreferrer noopener"
                                    className="inline-flex max-w-[190px] items-center gap-1 font-medium text-electric-600 hover:underline dark:text-sky-400"
                                  >
                                    <ExternalLink className="h-3 w-3 shrink-0" />
                                    <span className="truncate">{src.title}</span>
                                  </a>
                                  <button
                                    type="button"
                                    disabled={alreadySaved || isSaving}
                                    onClick={() => void handleSaveSourceAsResource(src)}
                                    title="Save link to Learning Resources"
                                    className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-electric-600 disabled:text-emerald-600 dark:hover:bg-slate-800 dark:disabled:text-emerald-400"
                                  >
                                    {alreadySaved ? (
                                      <>
                                        <Check className="h-2.5 w-2.5" /> Saved
                                      </>
                                    ) : isSaving ? (
                                      '...'
                                    ) : (
                                      <>
                                        <BookmarkPlus className="h-2.5 w-2.5" /> Save
                                      </>
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {msg.role === 'model' && msg.text.length > 0 && !streaming && (
                      <div className="flex flex-wrap items-center gap-3 px-1">
                        <button
                          type="button"
                          onClick={() => handleSaveReplyToNotes(msg)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-electric-500"
                        >
                          {savedReplyId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" /> Saved to Notes
                            </>
                          ) : (
                            <>
                              <NotebookPen className="h-3 w-3" /> Save to Notes
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={extractingCardMsgId === msg.id}
                          onClick={() => handleExtractFlashcards(msg.text, msg.id)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-electric-500 disabled:opacity-50"
                        >
                          {cardsNoticeId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-500" /> Flashcards Saved
                            </>
                          ) : (
                            <>
                              <Layers className="h-3 w-3" />
                              {extractingCardMsgId === msg.id
                                ? 'Creating cards...'
                                : 'Make Flashcards'}
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => toggleSpeak(msg)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-electric-500"
                        >
                          {speakingId === msg.id ? (
                            <>
                              <VolumeX className="h-3 w-3 text-rose-500" /> Stop Audio
                            </>
                          ) : (
                            <>
                              <Volume2 className="h-3 w-3" /> Listen
                            </>
                          )}
                        </button>
                      </div>
                    )}

                    {isLastModel && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {quickFollowUps.map((fup) => (
                          <button
                            key={fup}
                            type="button"
                            onClick={() => void sendMessage(fup)}
                            className="rounded-lg border border-slate-200/80 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-electric-400 hover:text-electric-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:text-sky-400"
                          >
                            {fup}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Composer + Optional Code Attachment */}
          <div className="space-y-2 border-t border-slate-200/80 p-4 dark:border-slate-800">
            {chatError && <p className="text-xs text-rose-500">{chatError}</p>}

            {showCodeAttach && (
              <div className="space-y-2 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Attach Code / Error Snippet
                  </span>
                  <div className="flex items-center gap-2">
                    <select
                      value={attachedLang}
                      onChange={(e) => setAttachedLang(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-950"
                      aria-label="Snippet language"
                    >
                      <option value="javascript">JavaScript</option>
                      <option value="python">Python</option>
                      <option value="html">HTML/CSS</option>
                      <option value="sql">SQL</option>
                      <option value="text">Error Log</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCodeAttach(false);
                        setAttachedCode('');
                      }}
                      className="text-xs text-slate-400 hover:text-slate-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
                <textarea
                  rows={4}
                  value={attachedCode}
                  onChange={(e) => setAttachedCode(e.target.value)}
                  placeholder="Paste code or stack trace here for review..."
                  spellCheck={false}
                  className="w-full rounded-lg border border-slate-200 bg-slate-950 p-2.5 font-mono text-xs text-slate-100 focus:border-electric-500 focus:outline-none dark:border-slate-800"
                />
              </div>
            )}

            {showUrlAttach && (
              <div className="space-y-2 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Analyze Documentation or Saved Resource URL
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUrlAttach(false);
                      setReferenceUrl('');
                    }}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    Remove
                  </button>
                </div>
                <Input
                  type="url"
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  placeholder="https://react.dev/... or paste any docs/article link"
                />
                {resources.length > 0 && (
                  <div className="flex max-h-20 flex-wrap items-center gap-1.5 overflow-y-auto pt-0.5">
                    <span className="text-[11px] text-slate-400">Saved links:</span>
                    {resources.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setReferenceUrl(r.url)}
                        className="max-w-[180px] truncate rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600 hover:border-electric-400 hover:text-electric-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
                      >
                        {r.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {attachedImage && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-electric-500/40 bg-electric-500/5 p-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={attachedImage.previewUrl}
                    alt={attachedImage.name}
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                      {attachedImage.name}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Ready to analyze error screenshot, diagram, or handwritten notes
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  aria-label="Remove attached image"
                  className="flex min-h-[32px] min-w-[32px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void processImageFile(file);
                e.target.value = '';
              }}
            />

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(inputText);
              }}
              className="flex items-end gap-2"
            >
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload or paste error screenshot / diagram / notes"
                className={cn(
                  'flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition-colors',
                  attachedImage
                    ? 'border-electric-500 bg-electric-500/12 text-electric-600 dark:text-sky-400'
                    : 'border-slate-200/90 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800',
                )}
              >
                <ImagePlus className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowCodeAttach((v) => !v)}
                title="Attach code or error snippet"
                className={cn(
                  'flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition-colors',
                  showCodeAttach || attachedCode
                    ? 'border-electric-500 bg-electric-500/12 text-electric-600 dark:text-sky-400'
                    : 'border-slate-200/90 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800',
                )}
              >
                <Code2 className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setShowUrlAttach((v) => !v)}
                title="Attach documentation or saved resource URL"
                className={cn(
                  'flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition-colors',
                  showUrlAttach || referenceUrl
                    ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                    : 'border-slate-200/90 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800',
                )}
              >
                <Link2 className="h-4 w-4" />
              </button>

              {speechSupported && (
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  title={listening ? 'Stop voice dictation' : 'Dictate question'}
                  className={cn(
                    'flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition-colors',
                    listening
                      ? 'border-rose-500 bg-rose-500/12 text-rose-500'
                      : 'border-slate-200/90 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800',
                  )}
                >
                  {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
              )}

              <Textarea
                rows={1}
                placeholder={`Ask ${MODE_OPTIONS.find((m) => m.id === mode)?.label} Mentor or paste screenshot (Ctrl+V)...`}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onPaste={(e) => {
                  const items = Array.from(e.clipboardData?.items || []);
                  const imgItem = items.find((item) => item.type.startsWith('image/'));
                  const file = imgItem?.getAsFile();
                  if (file) {
                    e.preventDefault();
                    void processImageFile(file);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void sendMessage(inputText);
                  }
                }}
                disabled={streaming}
                className="min-h-[40px] max-h-28 resize-none py-2.5"
              />

              {streaming ? (
                <Button type="button" variant="danger" onClick={handleStopStream}>
                  <Square className="h-4 w-4" />
                  <span>Stop</span>
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={
                    !inputText.trim() &&
                    !attachedCode.trim() &&
                    !referenceUrl.trim() &&
                    !attachedImage
                  }
                >
                  <Send className="h-4 w-4" />
                  <span>Send</span>
                </Button>
              )}
            </form>
          </div>
        </Card>

        {/* Right 5 cols: Customized Study Guide Studio */}
        <Card className="flex h-[740px] flex-col space-y-4 overflow-hidden lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold">
                <BookMarked className="h-5 w-5 text-electric-500" />
                Study Guide Studio
              </h2>
              <p className="text-xs text-slate-500">
                Interactive checklist, code examples &amp; flashcard export.
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-slate-200/80 p-0.5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setGuideTab('active')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-semibold',
                  guideTab === 'active'
                    ? 'bg-electric-500 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                )}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('saved')}
                className={cn(
                  'rounded-md px-2.5 py-1 text-xs font-semibold tabular-nums',
                  guideTab === 'saved'
                    ? 'bg-electric-500 text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                )}
              >
                Saved ({studyGuides.length})
              </button>
            </div>
          </div>

          {guideTab === 'saved' ? (
            <div className="flex-1 space-y-2.5 overflow-y-auto pr-1">
              {studyGuides.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">
                  Generated study guides automatically save here with your block checklist progress.
                </p>
              ) : (
                studyGuides.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 p-3 transition-colors hover:border-electric-400 dark:border-slate-800"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectSavedGuide(g)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {g.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                        Day {g.dayNumber} · {g.focusMinutes}m · {g.learningStyle} ·{' '}
                        {g.completedBlocks?.length ?? 0}/{g.timeboxedPlan.length} done
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (activeGuideId === g.id) {
                          setActiveGuideId(null);
                          setStudyGuide(null);
                        }
                        void removeDocItem(userDoc.uid, 'studyGuides', g.id);
                      }}
                      aria-label="Delete study guide"
                      className="flex min-h-[34px] min-w-[34px] shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">
                    Time Budget
                  </label>
                  <Select
                    value={focusMins}
                    onChange={(e) => setFocusMins(Number(e.target.value))}
                  >
                    <option value={30}>30 minutes</option>
                    <option value={60}>60 minutes</option>
                    <option value={90}>90 minutes</option>
                    <option value={120}>120 minutes</option>
                    <option value={180}>180 minutes</option>
                    <option value={240}>240 minutes</option>
                    <option value={360}>360 minutes</option>
                  </Select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">
                    Study Focus
                  </label>
                  <Select
                    value={studyStyle}
                    onChange={(e) =>
                      setStudyStyle(
                        e.target.value as 'balanced' | 'hands-on' | 'interview-prep',
                      )
                    }
                  >
                    <option value="balanced">Balanced</option>
                    <option value="hands-on">Hands-On Build</option>
                    <option value="interview-prep">Interview Prep</option>
                  </Select>
                </div>
              </div>

              <Button
                onClick={handleGenerateGuide}
                disabled={generatingGuide}
                className="w-full"
              >
                <Sparkles className="h-4 w-4" />
                {generatingGuide
                  ? 'Building Personalized Guide...'
                  : `Generate Day ${selectedDay} Study Guide`}
              </Button>

              {guideError && <p className="text-xs text-rose-500">{guideError}</p>}

              <div className="flex-1 space-y-4 overflow-y-auto pr-1">
                {!studyGuide ? (
                  <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500 dark:border-slate-800">
                    Pick your available focus time and study focus above to generate a custom
                    Day {selectedDay} study blueprint.
                  </div>
                ) : (
                  <div className="space-y-4 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div>
                      <h3 className="font-display text-base font-bold">{studyGuide.title}</h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                        {studyGuide.summary}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-slate-500">
                          <Clock className="h-3.5 w-3.5 text-electric-500" /> Interactive Timebox
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-electric-500 tabular-nums">
                          {completedBlocks.length}/{studyGuide.timeboxedPlan.length} done (
                          {activeGuideProgressPct}%)
                        </span>
                      </div>
                      <ProgressBar value={activeGuideProgressPct} />

                      <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 px-3 dark:divide-slate-800 dark:border-slate-800">
                        {studyGuide.timeboxedPlan.map((step, i) => {
                          const checked = completedBlocks.includes(i);
                          return (
                            <button
                              key={i}
                              type="button"
                              onClick={() => void handleToggleGuideBlock(i)}
                              className="flex w-full items-start justify-between gap-3 py-2.5 text-left text-xs transition-colors hover:text-electric-500"
                            >
                              <div className="flex items-start gap-2.5">
                                <CheckSquare
                                  className={cn(
                                    'mt-0.5 h-4 w-4 shrink-0',
                                    checked
                                      ? 'text-emerald-500'
                                      : 'text-slate-300 dark:text-slate-600',
                                  )}
                                />
                                <div>
                                  <p
                                    className={cn(
                                      'font-semibold',
                                      checked
                                        ? 'text-slate-400 line-through'
                                        : 'text-slate-800 dark:text-slate-200',
                                    )}
                                  >
                                    {step.block}
                                  </p>
                                  <p className="text-slate-500">{step.activity}</p>
                                </div>
                              </div>
                              <span className="shrink-0 font-mono font-semibold text-electric-500 tabular-nums">
                                {step.minutes}m
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-slate-500">Key Concepts &amp; Examples</p>
                      {studyGuide.keyConcepts.map((c, i) => (
                        <div
                          key={i}
                          className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 text-xs dark:border-slate-800 dark:bg-slate-950/60"
                        >
                          <p className="font-semibold text-slate-900 dark:text-white">{c.name}</p>
                          <p className="mt-1 text-slate-600 dark:text-slate-300">{c.explanation}</p>
                          <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-950 p-2 font-mono text-[11px] text-slate-100">
                            <code>{c.example}</code>
                          </pre>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
                      <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Practice Challenge
                      </p>
                      <p className="text-slate-700 dark:text-slate-200">
                        {studyGuide.practicePrompt}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          void sendMessage(
                            `Help me tackle this practice challenge step by step: ${studyGuide.practicePrompt}`,
                          )
                        }
                        className="inline-flex items-center gap-1 font-semibold text-electric-600 hover:underline dark:text-sky-400"
                      >
                        <Bot className="h-3.5 w-3.5" /> Discuss challenge with Mentor →
                      </button>
                    </div>

                    <div className="space-y-1 text-xs text-slate-600 dark:text-slate-300">
                      <p className="font-semibold text-slate-500">Common Pitfalls</p>
                      {studyGuide.pitfalls.map((p, i) => (
                        <p key={i}>· {p}</p>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      <Button size="sm" variant="outline" onClick={handleSaveGuideToNotes}>
                        {guideSavedNote ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-500" /> Saved to Notes
                          </>
                        ) : (
                          <>
                            <NotebookPen className="h-3.5 w-3.5" /> Save to Notes
                          </>
                        )}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        disabled={extractingCardMsgId === 'study-guide'}
                        onClick={() =>
                          void handleExtractFlashcards(
                            `${studyGuide.summary}\n${studyGuide.keyConcepts
                              .map((c) => `${c.name}: ${c.explanation}`)
                              .join('\n')}`,
                            'study-guide',
                          )
                        }
                      >
                        <Layers className="h-3.5 w-3.5" />
                        <span>
                          {guideCardsNotice ||
                            (extractingCardMsgId === 'study-guide'
                              ? 'Extracting...'
                              : 'Export Flashcards')}
                        </span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </Card>
      </div>

      {showVoiceInterview && (
        <VoiceInterviewPanel
          uid={userDoc.uid}
          trackName={track.name}
          dayNumber={selectedDay}
          dayDate={dayEntry?.date ?? todayIso}
          topic={topic}
          existingEntry={dayEntry}
          onClose={() => setShowVoiceInterview(false)}
        />
      )}
    </div>
  );
}
