import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {
  Content,
  FunctionDeclaration,
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  Part,
  ThinkingLevel,
  Tool,
  Type,
} from '@google/genai';
import {WebSocket, WebSocketServer} from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Live API requires v1beta; SDK 3.x defaults to v1.
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

function extractInnerErrorText(raw: string): string {
  let current = raw;
  for (let depth = 0; depth < 3; depth++) {
    try {
      const parsed = JSON.parse(current) as {error?: {message?: string}; message?: string};
      const next = parsed?.error?.message || parsed?.message;
      if (typeof next === 'string' && next.trim()) {
        current = next.trim();
        continue;
      }
      break;
    } catch {
      break;
    }
  }
  return current;
}

function isQuotaOrRateLimitError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  return (
    raw.includes('RESOURCE_EXHAUSTED') ||
    raw.includes('"code":429') ||
    raw.includes('"code": 429') ||
    raw.includes('429')
  );
}

function isTransientServerError(err: unknown): boolean {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  return (
    raw.includes('UNAVAILABLE') ||
    raw.includes('"code":503') ||
    raw.includes('"code": 503') ||
    raw.includes('"code":500') ||
    raw.includes('"code": 500') ||
    raw.includes('high demand')
  );
}

function formatGeminiError(err: unknown, fallback: string): string {
  const raw = err instanceof Error ? err.message : fallback;
  if (isQuotaOrRateLimitError(err)) {
    return 'AI Mentor hit a Gemini API rate limit or quota limit. Please wait a moment and try again, or check your key quota in Settings > Secrets.';
  }
  if (isTransientServerError(err)) {
    return 'Gemini is experiencing a temporary traffic spike. Please retry in a few seconds.';
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('"code":403')) {
    return 'Gemini API key appears invalid or lacks permission. Please verify your key in Settings > Secrets.';
  }
  const unwrapped = extractInnerErrorText(raw);
  return unwrapped.slice(0, 300) || fallback;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

let hydrogenCooldownUntil = 0;
let searchQuotaCooldownUntil = 0;

async function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_resolve, reject) => {
        timer = setTimeout(() => reject(new Error(`UNAVAILABLE: ${label} timed out after ${ms}ms`)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
  options?: {preferDeep?: boolean},
) {
  const preferDeep = Boolean(options?.preferDeep) && Date.now() >= hydrogenCooldownUntil;
  const candidateModels = preferDeep
    ? ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']
    : ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
  let lastErr: unknown;

  for (const modelName of candidateModels) {
    if (modelName === 'gemini-4-hydrogen' && Date.now() < hydrogenCooldownUntil && candidateModels.length > 1) {
      continue;
    }
    const isLite = modelName === 'gemini-3.5-flash-lite';
    const nextConfig =
      isLite && params.config
        ? {
            ...params.config,
            thinkingConfig: {thinkingLevel: ThinkingLevel.MINIMAL},
          }
        : params.config;

    const maxAttempts = isLite ? 3 : 1;
    const timeoutMs = isLite ? 25_000 : 12_000;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await withTimeout(
          ai.models.generateContent({
            ...params,
            model: modelName,
            config: nextConfig,
          }),
          timeoutMs,
          modelName,
        );
      } catch (err: unknown) {
        lastErr = err;
        if (modelName === 'gemini-4-hydrogen' && isTransientServerError(err)) {
          hydrogenCooldownUntil = Date.now() + 90_000;
          break;
        }
        if (isTransientServerError(err) || isQuotaOrRateLimitError(err)) {
          await delay(350 * (attempt + 1));
          continue;
        }
        throw err;
      }
    }
  }

  throw lastErr;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({limit: '10mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok'});
  });

  // Server-side AI Learning Mentor endpoint using @google/genai
  app.post('/api/mentor', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets to use the AI Learning Mentor.',
      });
      return;
    }

    const {track, dayNumber, topic, streak, question} = req.body || {};
    if (!track || !topic) {
      res.status(400).json({error: 'Track and topic are required.'});
      return;
    }

    const safeTrack = String(track);
    const safeTopic = String(topic);
    const safeDay = Number(dayNumber) || 1;
    const safeStreak = Number(streak) || 0;
    const safeQuestion = question ? String(question).trim() : '';

    const prompt = safeQuestion
      ? `Student is on Day ${safeDay}/90 of ${safeTrack} (current streak: ${safeStreak} days), studying "${safeTopic}". Student asks: "${safeQuestion}". Provide a practical, thorough answer with concrete examples or steps.`
      : `Student is on Day ${safeDay}/90 of ${safeTrack} (current streak: ${safeStreak} days), studying "${safeTopic}". Give 2 crisp, actionable study/project tips for today and 1 practice interview question to test understanding.`;

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'You are an experienced technical mentor helping students build real engineering skills over a 90-day structured program. Be concrete, encouraging, and practical.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        },
      });

      const text = response.text?.trim();
      if (!text) {
        res.status(502).json({error: 'Empty response received from Gemini API.'});
        return;
      }
      res.json({advice: text});
    } catch (err: unknown) {
      res.status(500).json({error: formatGeminiError(err, 'Failed to reach Gemini mentor.')});
    }
  });

  // Server-side AI Daily Knowledge Check Quiz generator using @google/genai
  app.post('/api/quiz', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your secret key to generate fresh AI quizzes, or use the built-in topic quiz below.',
      });
      return;
    }

    const {track, dayNumber, topic, weeklyGoal} = req.body || {};
    if (!track || !topic) {
      res.status(400).json({error: 'Track and topic are required.'});
      return;
    }

    const safeTrack = String(track).slice(0, 120);
    const safeTopic = String(topic).slice(0, 200);
    const safeGoal = weeklyGoal ? String(weeklyGoal).slice(0, 200) : '';
    const safeDay = Math.max(1, Math.min(90, Number(dayNumber) || 1));

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.5-flash-lite',
        contents: `Generate 5 practical multiple-choice knowledge check questions for Day ${safeDay}/90 in the "${safeTrack}" track.
Topic: "${safeTopic}".
${safeGoal ? `Weekly Goal: "${safeGoal}".` : ''}
Each question must have exactly 4 distinct options, a valid correctIndex (0 to 3), and a concise 1-sentence technical explanation.`,
        config: {
          systemInstruction:
            'You are a technical assessment author creating crisp, accurate multiple-choice questions that verify practical understanding rather than trivia.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: {type: Type.STRING},
                    options: {
                      type: Type.ARRAY,
                      items: {type: Type.STRING},
                    },
                    correctIndex: {type: Type.INTEGER},
                    explanation: {type: Type.STRING},
                  },
                  required: ['question', 'options', 'correctIndex', 'explanation'],
                },
              },
            },
            required: ['questions'],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({error: 'Empty response received from Gemini API.'});
        return;
      }

      const parsed = JSON.parse(raw) as {
        questions?: Array<{
          question?: string;
          options?: string[];
          correctIndex?: number;
          explanation?: string;
        }>;
      };

      const validQuestions = (parsed.questions || [])
        .filter(
          (q) =>
            typeof q.question === 'string' &&
            Array.isArray(q.options) &&
            q.options.length >= 4 &&
            typeof q.correctIndex === 'number' &&
            q.correctIndex >= 0 &&
            q.correctIndex <= 3 &&
            typeof q.explanation === 'string',
        )
        .slice(0, 5)
        .map((q, idx) => ({
          id: `ai-d${safeDay}-${Date.now()}-${idx}`,
          question: q.question!.trim(),
          options: q.options!.slice(0, 4).map((o) => String(o).trim()),
          correctIndex: q.correctIndex!,
          explanation: q.explanation!.trim(),
        }));

      if (validQuestions.length === 0) {
        res.status(502).json({error: 'Model did not return valid quiz questions.'});
        return;
      }

      res.json({questions: validQuestions});
    } catch (err: unknown) {
      res.status(500).json({error: formatGeminiError(err, 'Failed to generate AI quiz.')});
    }
  });

  // Server-side AI Flashcard generator using @google/genai
  app.post('/api/flashcards', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Add your secret key to generate AI flashcards.',
      });
      return;
    }

    const {track, topic} = req.body || {};
    if (!topic) {
      res.status(400).json({error: 'Topic is required to generate flashcards.'});
      return;
    }

    const safeTrack = track ? String(track).slice(0, 120) : 'Engineering';
    const safeTopic = String(topic).slice(0, 200);

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-3.5-flash-lite',
        contents: `Generate 4 concise, high-yield spaced-repetition flashcards for "${safeTopic}" in the "${safeTrack}" curriculum. Each card needs a clear question testing practical recall and a crisp, accurate 1-3 sentence answer.`,
        config: {
          systemInstruction:
            'You are an active-recall learning designer creating focused flashcards suitable for SM-2 spaced repetition.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              cards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: {type: Type.STRING},
                    answer: {type: Type.STRING},
                  },
                  required: ['question', 'answer'],
                },
              },
            },
            required: ['cards'],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({error: 'Empty response received from Gemini API.'});
        return;
      }

      const parsed = JSON.parse(raw) as {
        cards?: Array<{question?: string; answer?: string}>;
      };

      const validCards = (parsed.cards || [])
        .filter(
          (c) =>
            typeof c.question === 'string' &&
            c.question.trim().length > 0 &&
            typeof c.answer === 'string' &&
            c.answer.trim().length > 0,
        )
        .slice(0, 4)
        .map((c) => ({
          question: c.question!.trim().slice(0, 1000),
          answer: c.answer!.trim().slice(0, 3000),
        }));

      if (validCards.length === 0) {
        res.status(502).json({error: 'Model did not return valid flashcards.'});
        return;
      }

      res.json({cards: validCards});
    } catch (err: unknown) {
      res.status(500).json({error: formatGeminiError(err, 'Failed to generate AI flashcards.')});
    }
  });

  // Server-side multi-turn conversational AI Mentor (SSE streaming + hybrid Search + URL Context + Real Data tools)
  app.post('/api/mentor/chat', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets to chat with the AI Mentor.',
      });
      return;
    }

    const {
      track,
      dayNumber,
      topic,
      weeklyGoal,
      streak,
      mode,
      depth,
      useWebSearch,
      referenceUrl,
      image,
      learnerContext,
      realData,
      history,
      message,
    } = req.body || {};

    const allowedImageMimes = new Set(['image/png', 'image/jpeg', 'image/webp']);
    const safeImage =
      image &&
      typeof image === 'object' &&
      typeof image.mimeType === 'string' &&
      allowedImageMimes.has(image.mimeType) &&
      typeof image.data === 'string' &&
      image.data.trim().length > 10 &&
      image.data.length <= 8_000_000
        ? {mimeType: image.mimeType, data: image.data.trim()}
        : null;

    const rawMsgStr = typeof message === 'string' ? message.trim() : '';
    if (!rawMsgStr && !safeImage) {
      res.status(400).json({error: 'A message or image attachment is required.'});
      return;
    }

    const safeTrack = track ? String(track) : 'Engineering';
    const safeTopic = topic ? String(topic) : 'Daily Learning';
    const safeGoal = weeklyGoal ? String(weeklyGoal) : '';
    const safeDay = Math.max(1, Math.min(90, Number(dayNumber) || 1));
    const safeStreak = Math.max(0, Number(streak) || 0);
    const safeMode = ['tutor', 'socratic', 'interview', 'debug'].includes(String(mode))
      ? (String(mode) as 'tutor' | 'socratic' | 'interview' | 'debug')
      : 'tutor';
    const thinkingLevel = depth === 'deep' ? ThinkingLevel.HIGH : ThinkingLevel.LOW;
    const enableSearch = useWebSearch !== false;
    const safeRefUrl =
      typeof referenceUrl === 'string' && /^https?:\/\//i.test(referenceUrl.trim())
        ? referenceUrl.trim()
        : '';
    const safeMessage =
      rawMsgStr ||
      'Analyze this attached screenshot, error trace, handwritten note, or architecture diagram carefully and explain the root cause or key insights.';
    const promptWithUrl = safeRefUrl
      ? `${safeMessage}\n\nReference URL to inspect and incorporate: ${safeRefUrl}`
      : safeMessage;
    const hasUrls = /https?:\/\/[^\s]+/i.test(promptWithUrl);

    const ctx = typeof learnerContext === 'object' && learnerContext !== null ? learnerContext : {};
    const learnerName = ctx.name ? String(ctx.name) : 'Learner';
    const targetOutcome = ctx.targetOutcome ? String(ctx.targetOutcome) : '';
    const dayStatus = ctx.dayStatus ? String(ctx.dayStatus) : 'pending';
    const completionRate = typeof ctx.completionRate === 'number' ? ctx.completionRate : 0;
    const quizScore = typeof ctx.quizScore === 'number' ? ctx.quizScore : null;
    const dueFlashcardsCount = typeof ctx.dueFlashcardsCount === 'number' ? ctx.dueFlashcardsCount : 0;
    const completedTasks = Array.isArray(ctx.completedTasks)
      ? ctx.completedTasks.map((t: unknown) => String(t))
      : [];
    const remainingTasks = Array.isArray(ctx.remainingTasks)
      ? ctx.remainingTasks.map((t: unknown) => String(t))
      : [];
    const preferredLang =
      ctx.language === 'hi'
        ? 'Hindi/Hinglish (keep code and technical terms in English)'
        : 'English (match Hinglish naturally if the user writes in Hindi/Hinglish)';

    // Sanitize full real Firestore records for unrestricted server-side tool queries
    interface SanitizedNote {
      title: string;
      topic: string;
      dayNumber: number;
      date: string;
      content: string;
    }
    interface SanitizedFlashcard {
      question: string;
      answer: string;
      topic: string;
      nextReview: string;
      lastRating: string;
      isDue: boolean;
    }
    interface SanitizedProgress {
      dayNumber: number;
      topic: string;
      status: string;
      quizScore: number | null;
      focusMinutes: number;
      notes: string;
    }
    interface SanitizedProject {
      week: number;
      title: string;
      status: string;
      deadline: string;
      repoUrl: string;
    }
    interface SanitizedResource {
      title: string;
      url: string;
      category: string;
    }
    interface SanitizedFocus {
      topic: string;
      durationMinutes: number;
      date: string;
      mode: string;
    }
    interface SanitizedInternship {
      company: string;
      role: string;
      status: string;
    }
    interface SanitizedSkill {
      name: string;
      current: number;
      target: number;
    }

    const rd: Record<string, unknown> =
      typeof realData === 'object' && realData !== null ? (realData as Record<string, unknown>) : {};
    const asRecords = (val: unknown): Record<string, unknown>[] =>
      Array.isArray(val)
        ? val.filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
        : [];

    const rdNotes: SanitizedNote[] = asRecords(rd.notes).map((n) => ({
      title: String(n.title || ''),
      topic: String(n.topic || ''),
      dayNumber: Number(n.dayNumber) || 0,
      date: String(n.date || ''),
      content: String(n.content || ''),
    }));
    const rdFlashcards: SanitizedFlashcard[] = asRecords(rd.flashcards).map((c) => ({
      question: String(c.question || ''),
      answer: String(c.answer || ''),
      topic: String(c.topic || ''),
      nextReview: String(c.nextReview || ''),
      lastRating: String(c.lastRating || 'none'),
      isDue: Boolean(c.isDue),
    }));
    const rdProgress: SanitizedProgress[] = asRecords(rd.progressRecords).map((p) => ({
      dayNumber: Number(p.dayNumber) || 0,
      topic: String(p.topic || ''),
      status: String(p.status || 'pending'),
      quizScore: typeof p.quizScore === 'number' ? p.quizScore : null,
      focusMinutes: Number(p.focusMinutes) || 0,
      notes: String(p.notes || ''),
    }));
    const rdProjects: SanitizedProject[] = asRecords(rd.projects).map((p) => ({
      week: Number(p.week) || 0,
      title: String(p.title || ''),
      status: String(p.status || ''),
      deadline: String(p.deadline || ''),
      repoUrl: String(p.repoUrl || ''),
    }));
    const rdResources: SanitizedResource[] = asRecords(rd.resources).map((r) => ({
      title: String(r.title || ''),
      url: String(r.url || ''),
      category: String(r.category || ''),
    }));
    const rdFocus: SanitizedFocus[] = asRecords(rd.focusSessions).map((f) => ({
      topic: String(f.topic || ''),
      durationMinutes: Number(f.durationMinutes) || 0,
      date: String(f.date || ''),
      mode: String(f.mode || 'focus'),
    }));
    const rdInternships: SanitizedInternship[] = asRecords(rd.internships).map((j) => ({
      company: String(j.company || ''),
      role: String(j.role || ''),
      status: String(j.status || ''),
    }));
    const rdSkills: SanitizedSkill[] = asRecords(rd.skills).map((s) => ({
      name: String(s.name || ''),
      current: Number(s.current) || 0,
      target: Number(s.target) || 5,
    }));

    const missedOrPartialDays = rdProgress.filter(
      (p) => p.status === 'missed' || p.status === 'partial',
    );
    const lowQuizDays = rdProgress.filter(
      (p) => typeof p.quizScore === 'number' && p.quizScore < 75,
    );
    const weakFlashcards = rdFlashcards.filter(
      (c) => c.isDue || c.lastRating === 'again',
    );
    const activeProjects = rdProjects.filter((p) => p.status !== 'Done');

    const modeInstructions: Record<'tutor' | 'socratic' | 'interview' | 'debug', string> = {
      tutor:
        'COACHING MODE — TUTOR: Teach clearly from first principles with intuitive mental models, crisp runnable code snippets fenced with language tags (```js, ```python, ```html), and one concrete next practice step.',
      socratic:
        'COACHING MODE — SOCRATIC COACH: Do NOT dump the full solution upfront unless explicitly asked twice. Acknowledge what the learner got right, expose subtle gaps with hints, and end with 1 sharp guiding question to build deep engineering intuition.',
      interview:
        'COACHING MODE — MOCK INTERVIEWER: Act as a Staff Engineer conducting a technical interview. Ask realistic questions probing edge cases, complexity, and trade-offs. When the learner answers, score it briefly (Clarity, Correctness, Depth out of 10), explain how to level up, and ask the next follow-up.',
      debug:
        'COACHING MODE — CODE & DEBUG REVIEWER: Perform a senior engineering review on pasted code or error logs. Identify root causes, edge-case bugs, time/space complexity, and provide a clean corrected implementation with concise explanations.',
    };

    const lookupLearnerRecordsDecl: FunctionDeclaration = {
      name: 'lookup_learner_records',
      description:
        'Reads the learner’s real personal study records (missed/partial days, quiz scores, saved notes, flashcards, weekly projects, saved resource URLs, focus sessions, internships, or skill ratings) so advice is grounded in their actual data.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          queryType: {
            type: Type.STRING,
            description:
              'Which dataset to inspect: "weak_areas", "notes", "flashcards", "projects", "resources", "focus_history", "internships", or "skills".',
          },
          keyword: {
            type: Type.STRING,
            description: 'Optional topic or keyword filter (e.g., "React", "SQL", "Day 12").',
          },
        },
        required: ['queryType'],
      },
    };

    const executeRecordLookup = (
      queryType: string,
      keyword?: string,
    ): {label: string; payload: unknown} => {
      const kw = (keyword || '').trim().toLowerCase();
      const matches = (val: string) => !kw || val.toLowerCase().includes(kw);

      switch (queryType) {
        case 'weak_areas':
          return {
            label: 'Weak Areas & Progress',
            payload: {
              missedOrPartialDays,
              lowQuizDays,
              weakOrDueFlashcards: weakFlashcards,
            },
          };
        case 'notes':
          return {
            label: 'Saved Notes',
            payload: rdNotes.filter(
              (n) => matches(n.title) || matches(n.topic) || matches(n.content),
            ),
          };
        case 'flashcards':
          return {
            label: 'Flashcards Deck',
            payload: rdFlashcards.filter(
              (c) => matches(c.question) || matches(c.topic) || matches(c.answer),
            ),
          };
        case 'projects':
          return {
            label: 'Weekly Projects',
            payload: rdProjects.filter((p) => matches(p.title) || matches(p.status)),
          };
        case 'resources':
          return {
            label: 'Saved Resources',
            payload: rdResources.filter(
              (r) => matches(r.title) || matches(r.category) || matches(r.url),
            ),
          };
        case 'focus_history':
          return {
            label: 'Focus History',
            payload: rdFocus.filter((f) => matches(f.topic)),
          };
        case 'internships':
          return {
            label: 'Career & Internships',
            payload: rdInternships.filter(
              (j) => matches(j.company) || matches(j.role) || matches(j.status),
            ),
          };
        case 'skills':
          return {
            label: 'Skill Matrix',
            payload: rdSkills,
          };
        default:
          return {
            label: 'Study Overview',
            payload: {
              missedOrPartialDays,
              recentNotes: rdNotes,
              dueFlashcardsCount,
              activeProjects,
            },
          };
      }
    };

    const formattedHistory: Content[] = Array.isArray(history)
      ? history
          .filter(
            (m: unknown): m is {role: 'user' | 'model'; text: string} =>
              typeof m === 'object' &&
              m !== null &&
              ((m as {role?: string}).role === 'user' || (m as {role?: string}).role === 'model') &&
              typeof (m as {text?: string}).text === 'string' &&
              (m as {text: string}).text.trim().length > 0,
          )
          .map((m) => ({
            role: m.role,
            parts: [{text: m.text}],
          }))
      : [];

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const systemInstruction = `You are an ultra-responsive personal engineering mentor inside a 90-Day Learning Command Center.
Learner: ${learnerName}${targetOutcome ? ` · Goal: ${targetOutcome}` : ''}
Active Track: ${safeTrack}
Day ${safeDay}/90 Topic: "${safeTopic}"${safeGoal ? ` (Weekly Goal: ${safeGoal})` : ''}
Live Progress Snapshot:
- Overall Completion: ${completionRate}% · Streak: ${safeStreak} days · Day ${safeDay} status: ${dayStatus}${quizScore !== null ? ` · Day quiz score: ${quizScore}%` : ''}
- Tasks Today: Completed (${completedTasks.length ? completedTasks.join('; ') : 'None yet'}) | Remaining (${remainingTasks.length ? remainingTasks.join('; ') : 'None'})
- Personal Knowledge Base: ${rdNotes.length} saved notes · ${rdFlashcards.length} flashcards (${dueFlashcardsCount} due today, ${weakFlashcards.length} needing review) · ${missedOrPartialDays.length} missed/partial days · ${lowQuizDays.length} low quiz scores (<75%) · ${activeProjects.length} active weekly projects · ${rdResources.length} saved resource URLs.
Response Language Preference: ${preferredLang}

${modeInstructions[safeMode]}

Tool & Speed Rules:
- When the user asks about their personal notes, weak areas, missed days, quiz scores, flashcards, projects, focus sessions, internships, or saved resources, call \`lookup_learner_records\` to ground your reply in their exact real data.
- When live web facts, current library APIs, documentation, or recent best practices are relevant, use Google Search grounding (or URL Context if URLs are provided) and cite concrete takeaways concisely.
- For general conceptual questions that don't need personal record lookups, answer directly and fast without unnecessary tool delays.
- Use crisp sections and bullet points, and tag fenced code blocks with language identifiers (\`\`\`javascript, \`\`\`python, \`\`\`html).`;

      const buildTools = (withSearch: boolean): Tool[] => {
        const list: Tool[] = [{functionDeclarations: [lookupLearnerRecordsDecl]}];
        if (withSearch) {
          list.push({googleSearch: {}});
        }
        if (hasUrls) {
          list.push({urlContext: {}});
        }
        return list;
      };

      let useSearchThisRequest = enableSearch && Date.now() >= searchQuotaCooldownUntil;
      const userParts: Part[] = safeImage
        ? [{inlineData: {mimeType: safeImage.mimeType, data: safeImage.data}}, {text: promptWithUrl}]
        : [{text: promptWithUrl}];

      const conversationContents: Content[] = [
        ...formattedHistory,
        {role: 'user', parts: userParts},
      ];

      const collectedSources = new Map<string, {title: string; uri: string}>();
      const dataUsedSet = new Set<string>();

      const runStreamWithResilience = async (
        modelName: string,
        withSearch: boolean,
      ) => {
        const activeTools = buildTools(withSearch);
        const isLite = modelName === 'gemini-3.5-flash-lite';
        const timeoutMs = isLite ? 25_000 : 12_000;
        return withTimeout(
          ai.models.generateContentStream({
            model: modelName,
            contents: conversationContents,
            config: {
              systemInstruction,
              thinkingConfig: {thinkingLevel: isLite ? ThinkingLevel.MINIMAL : thinkingLevel},
              tools: activeTools,
              ...(withSearch || hasUrls ? {toolConfig: {includeServerSideToolInvocations: true}} : {}),
            },
          }),
          timeoutMs,
          modelName,
        );
      };

      const wantDeepModel = depth === 'deep' && Date.now() >= hydrogenCooldownUntil;

      for (let round = 0; round < 10; round++) {
        let streamedAnyTextInRound = false;
        const modelsToTry = wantDeepModel
          ? ['gemini-4-hydrogen', 'gemini-3.5-flash-lite']
          : ['gemini-3.5-flash-lite', 'gemini-4-hydrogen'];

        const modelParts: Part[] = [];
        const pendingCalls: Array<{id?: string; name?: string; args?: Record<string, unknown>}> = [];

        const consumeStreamWithFirstChunkTimeout = async (
          activeStream: Awaited<ReturnType<typeof runStreamWithResilience>>,
          firstChunkTimeoutMs: number,
        ) => {
          const iterator = activeStream[Symbol.asyncIterator]();
          let isFirst = true;
          while (true) {
            const nextStep = isFirst
              ? withTimeout(iterator.next(), firstChunkTimeoutMs, 'stream first chunk')
              : iterator.next();
            isFirst = false;
            const {value: chunk, done} = await nextStep;
            if (done) break;

            const text = chunk.text;
            if (text) {
              streamedAnyTextInRound = true;
              res.write(`data: ${JSON.stringify({text})}\n\n`);
            }

            const candidateParts = chunk.candidates?.[0]?.content?.parts;
            if (Array.isArray(candidateParts) && candidateParts.length > 0) {
              modelParts.push(...candidateParts);
            }

            if (Array.isArray(chunk.functionCalls) && chunk.functionCalls.length > 0) {
              pendingCalls.push(...chunk.functionCalls);
            }

            const groundingChunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks;
            if (Array.isArray(groundingChunks)) {
              for (const g of groundingChunks) {
                const uri = g?.web?.uri;
                if (typeof uri === 'string' && uri.startsWith('http')) {
                  const title =
                    typeof g?.web?.title === 'string' && g.web.title.trim()
                      ? g.web.title.trim()
                      : uri;
                  collectedSources.set(uri, {title, uri});
                }
              }
            }

            const urlMeta = chunk.candidates?.[0]?.urlContextMetadata?.urlMetadata;
            if (Array.isArray(urlMeta)) {
              for (const u of urlMeta) {
                const uri = u?.retrievedUrl;
                if (typeof uri === 'string' && uri.startsWith('http') && !collectedSources.has(uri)) {
                  collectedSources.set(uri, {title: uri, uri});
                }
              }
            }
          }
        };

        let roundSucceeded = false;
        let lastRoundErr: unknown;

        for (const modelName of modelsToTry) {
          if (
            modelName === 'gemini-4-hydrogen' &&
            Date.now() < hydrogenCooldownUntil &&
            modelsToTry.length > 1
          ) {
            continue;
          }
          const isLite = modelName === 'gemini-3.5-flash-lite';
          const maxAttempts = isLite ? 3 : 1;
          const firstChunkMs = isLite ? 25_000 : 10_000;

          for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
              modelParts.length = 0;
              pendingCalls.length = 0;
              const stream = await runStreamWithResilience(modelName, useSearchThisRequest);
              await consumeStreamWithFirstChunkTimeout(stream, firstChunkMs);
              roundSucceeded = true;
              break;
            } catch (err: unknown) {
              lastRoundErr = err;
              if (streamedAnyTextInRound) {
                throw err;
              }
              if (useSearchThisRequest && isQuotaOrRateLimitError(err)) {
                useSearchThisRequest = false;
                searchQuotaCooldownUntil = Date.now() + 60_000;
                res.write(
                  `data: ${JSON.stringify({
                    status: 'Web search quota reached — answering fast using your real study data...',
                  })}\n\n`,
                );
                // Immediately retry same attempt without search
                try {
                  modelParts.length = 0;
                  pendingCalls.length = 0;
                  const streamNoSearch = await runStreamWithResilience(modelName, false);
                  await consumeStreamWithFirstChunkTimeout(streamNoSearch, firstChunkMs);
                  roundSucceeded = true;
                  break;
                } catch (innerErr: unknown) {
                  lastRoundErr = innerErr;
                  if (streamedAnyTextInRound) throw innerErr;
                }
              }

              if (modelName === 'gemini-4-hydrogen' && isTransientServerError(lastRoundErr)) {
                hydrogenCooldownUntil = Date.now() + 90_000;
                res.write(
                  `data: ${JSON.stringify({
                    status: 'Primary model busy — switching to fast engine...',
                  })}\n\n`,
                );
                break;
              }

              if ((isTransientServerError(lastRoundErr) || isQuotaOrRateLimitError(lastRoundErr)) && attempt + 1 < maxAttempts) {
                await delay(350 * (attempt + 1));
                continue;
              }

              break;
            }
          }

          if (roundSucceeded) {
            break;
          }
        }

        if (!roundSucceeded) {
          throw lastRoundErr;
        }

        if (pendingCalls.length === 0) {
          break;
        }

        if (modelParts.length > 0) {
          conversationContents.push({role: 'model', parts: modelParts});
        }

        const functionResponseParts: Part[] = [];
        for (const call of pendingCalls) {
          if (call.name === 'lookup_learner_records') {
            const qType = String(call.args?.queryType || 'weak_areas');
            const kw = typeof call.args?.keyword === 'string' ? call.args.keyword : undefined;
            const lookup = executeRecordLookup(qType, kw);
            dataUsedSet.add(lookup.label);
            res.write(
              `data: ${JSON.stringify({status: `Reading your ${lookup.label}...`})}\n\n`,
            );
            functionResponseParts.push({
              functionResponse: {
                id: call.id,
                name: call.name,
                response: {records: lookup.payload},
              },
            });
          }
        }

        if (functionResponseParts.length === 0) {
          break;
        }
        conversationContents.push({role: 'user', parts: functionResponseParts});
      }

      if (collectedSources.size > 0 || dataUsedSet.size > 0) {
        res.write(
          `data: ${JSON.stringify({
            ...(collectedSources.size > 0
              ? {sources: Array.from(collectedSources.values())}
              : {}),
            ...(dataUsedSet.size > 0 ? {dataUsed: Array.from(dataUsedSet)} : {}),
          })}\n\n`,
        );
      }

      res.write('data: [DONE]\n\n');
      res.end();
    } catch (err: unknown) {
      const errMsg = formatGeminiError(err, 'Failed to stream response from AI Mentor.');
      res.write(`data: ${JSON.stringify({error: errMsg})}\n\n`);
      res.end();
    }
  });

  // Server-side Mentor Reply / Study Guide -> Spaced-Repetition Flashcard extractor
  app.post('/api/mentor/flashcards', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.',
      });
      return;
    }

    const {topic, sourceText} = req.body || {};
    if (!sourceText || typeof sourceText !== 'string' || !sourceText.trim()) {
      res.status(400).json({error: 'Source text is required to extract flashcards.'});
      return;
    }

    const safeTopic = topic ? String(topic) : 'Study Concept';
    const safeSource = sourceText.trim();

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Distill the following mentor explanation or study guide on "${safeTopic}" into 5 crisp, high-yield spaced-repetition flashcards (question + concise 1-3 sentence answer).

SOURCE MATERIAL:
${safeSource}`,
        config: {
          systemInstruction:
            'You convert technical explanations into sharp active-recall flashcards for spaced repetition.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              cards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: {type: Type.STRING},
                    answer: {type: Type.STRING},
                  },
                  required: ['question', 'answer'],
                },
              },
            },
            required: ['cards'],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({error: 'Empty response received from Gemini API.'});
        return;
      }

      const parsed = JSON.parse(raw) as {cards?: Array<{question?: string; answer?: string}>};
      const validCards = (parsed.cards || [])
        .filter(
          (c) =>
            typeof c.question === 'string' &&
            c.question.trim().length > 0 &&
            typeof c.answer === 'string' &&
            c.answer.trim().length > 0,
        )
        .slice(0, 10)
        .map((c) => ({
          question: c.question!.trim().slice(0, 1000),
          answer: c.answer!.trim().slice(0, 3000),
        }));

      if (validCards.length === 0) {
        res.status(502).json({error: 'Model did not return valid flashcards.'});
        return;
      }

      res.json({cards: validCards});
    } catch (err: unknown) {
      res.status(500).json({error: formatGeminiError(err, 'Failed to extract flashcards.')});
    }
  });

  // Server-side customized Study Guide generator using @google/genai structured JSON
  app.post('/api/study-guide', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets to generate custom study guides.',
      });
      return;
    }

    const {track, dayNumber, topic, weeklyGoal, focusMinutes, learningStyle, remainingTasks, quizScore} =
      req.body || {};
    if (!topic) {
      res.status(400).json({error: 'Topic is required to generate a study guide.'});
      return;
    }

    const safeTrack = track ? String(track) : 'Engineering';
    const safeTopic = String(topic);
    const safeGoal = weeklyGoal ? String(weeklyGoal) : '';
    const safeDay = Math.max(1, Math.min(90, Number(dayNumber) || 1));
    const safeMins = Math.max(15, Math.min(720, Number(focusMinutes) || 60));
    const safeStyle = ['balanced', 'hands-on', 'interview-prep'].includes(String(learningStyle))
      ? String(learningStyle)
      : 'balanced';
    const tasksHint = Array.isArray(remainingTasks) && remainingTasks.length > 0
      ? `Remaining daily tasks to cover: ${remainingTasks.map((t: unknown) => String(t)).join('; ')}.`
      : '';
    const quizHint = typeof quizScore === 'number'
      ? `The learner scored ${quizScore}% on today's knowledge check.`
      : '';

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Create a customized ${safeMins}-minute study guide for Day ${safeDay}/90 in "${safeTrack}".
Topic: "${safeTopic}".
${safeGoal ? `Weekly Goal: "${safeGoal}".` : ''}
${tasksHint}
${quizHint}
Preferred Style: "${safeStyle}" (balanced = theory + coding; hands-on = build-first exercises; interview-prep = patterns + whiteboard edge cases).
Make the timeboxed blocks add up to roughly ${safeMins} minutes, provide 3 concrete key concepts with clear runnable examples, 1 practical mini-challenge, and 3 common pitfalls.`,
        config: {
          systemInstruction:
            'You are an instructional architect producing crisp, practical, zero-fluff daily engineering study guides.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {type: Type.STRING},
              summary: {type: Type.STRING},
              keyConcepts: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: {type: Type.STRING},
                    explanation: {type: Type.STRING},
                    example: {type: Type.STRING},
                  },
                  required: ['name', 'explanation', 'example'],
                },
              },
              timeboxedPlan: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    block: {type: Type.STRING},
                    minutes: {type: Type.INTEGER},
                    activity: {type: Type.STRING},
                  },
                  required: ['block', 'minutes', 'activity'],
                },
              },
              practicePrompt: {type: Type.STRING},
              pitfalls: {
                type: Type.ARRAY,
                items: {type: Type.STRING},
              },
            },
            required: [
              'title',
              'summary',
              'keyConcepts',
              'timeboxedPlan',
              'practicePrompt',
              'pitfalls',
            ],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({error: 'Empty response received from Gemini API.'});
        return;
      }

      const guide = JSON.parse(raw);
      res.json({guide});
    } catch (err: unknown) {
      res.status(500).json({error: formatGeminiError(err, 'Failed to generate study guide.')});
    }
  });

  // Live Voice Mock Interview -> Structured Communication & Technical Scorecard
  app.post('/api/mentor/interview-scorecard', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.',
      });
      return;
    }

    const {track, topic, difficulty, transcript} = req.body || {};
    if (!Array.isArray(transcript) || transcript.length === 0) {
      res.status(400).json({error: 'An interview transcript is required to score.'});
      return;
    }

    const safeTrack = track ? String(track) : 'Engineering';
    const safeTopic = topic ? String(topic) : 'Technical Interview';
    const safeDifficulty = ['Junior', 'Mid', 'Senior'].includes(String(difficulty))
      ? String(difficulty)
      : 'Mid';
    const formattedTranscript = transcript
      .filter((t: unknown): t is {role?: string; text?: string} => typeof t === 'object' && t !== null)
      .map((t) => `${t.role === 'user' ? 'CANDIDATE' : 'INTERVIEWER'}: ${String(t.text || '').trim()}`)
      .filter((line) => line.length > 12)
      .join('\n');

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {'headers': {'User-Agent': 'aistudio-build'}},
      });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Evaluate this ${safeDifficulty}-level technical mock interview in "${safeTrack}" focused on "${safeTopic}".

TRANSCRIPT:
${formattedTranscript}

Score fairly on technical accuracy (0-10), communication clarity (0-10), problem-solving structure (0-10), and overall readiness (0-100). Provide concrete strengths, gaps to fix, a concise summary, and 1 tailored follow-up practice question.`,
        config: {
          systemInstruction:
            'You are a Principal Engineering Hiring Bar Raiser giving honest, constructive, structured interview feedback.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              technicalScore: {type: Type.INTEGER},
              communicationScore: {type: Type.INTEGER},
              problemSolvingScore: {type: Type.INTEGER},
              overallScore: {type: Type.INTEGER},
              strengths: {type: Type.ARRAY, items: {type: Type.STRING}},
              gapsToFix: {type: Type.ARRAY, items: {type: Type.STRING}},
              nextPracticeQuestion: {type: Type.STRING},
              summary: {type: Type.STRING},
            },
            required: [
              'technicalScore',
              'communicationScore',
              'problemSolvingScore',
              'overallScore',
              'strengths',
              'gapsToFix',
              'nextPracticeQuestion',
              'summary',
            ],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({error: 'Empty scorecard received from Gemini API.'});
        return;
      }
      const scorecard = JSON.parse(raw);
      res.json({scorecard});
    } catch (err: unknown) {
      res.status(500).json({error: formatGeminiError(err, 'Failed to evaluate interview.')});
    }
  });

  // Smart Catch-Up & Auto-Rescheduler for missed/partial days
  app.post('/api/roadmap/reschedule', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.',
      });
      return;
    }

    const {track, currentDay, dailyFocusMinutes, missedDays, partialDays, lowQuizDays, remainingDays} =
      req.body || {};

    if (!Array.isArray(remainingDays) || remainingDays.length === 0) {
      res.status(400).json({error: 'Remaining roadmap days are required to build a catch-up plan.'});
      return;
    }

    const safeTrack = track ? String(track) : 'Engineering';
    const safeCurrent = Math.max(1, Math.min(90, Number(currentDay) || 1));
    const safeMins = Math.max(15, Math.min(720, Number(dailyFocusMinutes) || 60));

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
      });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Rebalance the 90-day "${safeTrack}" roadmap for a learner currently on Day ${safeCurrent} with ${safeMins} mins/day available.
Missed Days: ${JSON.stringify(missedDays || [])}
Partial Days: ${JSON.stringify(partialDays || [])}
Low Quiz Days (<75%): ${JSON.stringify(lowQuizDays || [])}
Upcoming Days Available to Adapt (next window): ${JSON.stringify(remainingDays.slice(0, 14))}

Design a focused catch-up schedule across 5 to 10 upcoming days from the available upcoming days so missed fundamentals and weak quiz concepts are folded cleanly into upcoming milestones without overwhelming the learner. Every returned dayNumber MUST come from the upcoming days list provided.`,
        config: {
          systemInstruction:
            'You are a pragmatic curriculum planner who helps learners recover cleanly from missed days without burnout.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              strategySummary: {type: Type.STRING},
              assignments: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayNumber: {type: Type.INTEGER},
                    originalTopic: {type: Type.STRING},
                    updatedTopic: {type: Type.STRING},
                    focusReason: {type: Type.STRING},
                    priority: {type: Type.STRING},
                  },
                  required: ['dayNumber', 'originalTopic', 'updatedTopic', 'focusReason', 'priority'],
                },
              },
            },
            required: ['strategySummary', 'assignments'],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({error: 'Empty catch-up plan received from Gemini API.'});
        return;
      }
      const plan = JSON.parse(raw);
      res.json({plan});
    } catch (err: unknown) {
      res.status(500).json({error: formatGeminiError(err, 'Failed to generate catch-up plan.')});
    }
  });

  // AI Resume, ATS Keyword Matcher & Portfolio Bullet Generator
  app.post('/api/career/resume', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets.',
      });
      return;
    }

    const {profile, projects, stats, internships, targetJobDescription} = req.body || {};
    if (!profile) {
      res.status(400).json({error: 'User profile context is required.'});
      return;
    }

    const safeJd = typeof targetJobDescription === 'string' ? targetJobDescription.trim() : '';

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
      });

      const response = await generateContentWithRetry(ai, {
        model: 'gemini-4-hydrogen',
        contents: `Generate ATS-optimized, impact-driven resume bullets and a portfolio showcase summary based ONLY on the learner's verified progress and project records below. Do not invent fake employers or degrees.

LEARNER PROFILE & STATS:
${JSON.stringify({profile, stats, internships: Array.isArray(internships) ? internships : []})}

PROJECTS:
${JSON.stringify(Array.isArray(projects) ? projects : [])}

${safeJd ? `TARGET JOB DESCRIPTION FOR ATS MATCHING:\n${safeJd}` : 'No target job description provided — optimize generally for the learner’s active track and target role.'}`,
        config: {
          systemInstruction:
            'You are a technical career coach and ATS specialist. Write punchy, quantifiable, truth-grounded engineering resume bullets starting with strong action verbs.',
          thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {type: Type.STRING},
              professionalSummary: {type: Type.STRING},
              projectBullets: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    projectTitle: {type: Type.STRING},
                    bullets: {type: Type.ARRAY, items: {type: Type.STRING}},
                    techStack: {type: Type.ARRAY, items: {type: Type.STRING}},
                  },
                  required: ['projectTitle', 'bullets', 'techStack'],
                },
              },
              skillsHighlighted: {type: Type.ARRAY, items: {type: Type.STRING}},
              atsScore: {type: Type.INTEGER},
              atsKeywordsMissing: {type: Type.ARRAY, items: {type: Type.STRING}},
              atsRecommendations: {type: Type.ARRAY, items: {type: Type.STRING}},
            },
            required: [
              'headline',
              'professionalSummary',
              'projectBullets',
              'skillsHighlighted',
              'atsScore',
              'atsKeywordsMissing',
              'atsRecommendations',
            ],
          },
        },
      });

      const raw = response.text?.trim();
      if (!raw) {
        res.status(502).json({error: 'Empty resume output received from Gemini API.'});
        return;
      }
      const resume = JSON.parse(raw);
      res.json({resume});
    } catch (err: unknown) {
      res.status(500).json({error: formatGeminiError(err, 'Failed to generate resume bullets.')});
    }
  });

  // ---- WebSocket Servers: Live Voice Mock Interview & Real-Time Study Rooms ----
  const voiceWss = new WebSocketServer({noServer: true});
  const roomsWss = new WebSocketServer({noServer: true});

  voiceWss.on('connection', (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let closed = false;

    const cleanup = () => {
      if (closed) return;
      closed = true;
      if (session) {
        try {
          session.close();
        } catch {
          // ignore
        }
        session = null;
      }
    };

    clientWs.on('close', cleanup);
    clientWs.on('error', cleanup);

    clientWs.on('message', async (rawData) => {
      try {
        const msg = JSON.parse(rawData.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
          track?: string;
          dayNumber?: number;
          topic?: string;
          difficulty?: string;
          voiceName?: string;
        };

        if (msg.type === 'start') {
          if (!process.env.GEMINI_API_KEY) {
            clientWs.send(
              JSON.stringify({
                type: 'error',
                error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
              }),
            );
            clientWs.close();
            return;
          }
          if (session) {
            try {
              session.close();
            } catch {
              // ignore
            }
          }

          const safeTrack = String(msg.track || 'Engineering').slice(0, 120);
          const safeTopic = String(msg.topic || 'Core Concepts').slice(0, 200);
          const safeDiff = ['Junior', 'Mid', 'Senior'].includes(String(msg.difficulty))
            ? String(msg.difficulty)
            : 'Mid';
          const allowedVoices = new Set(['Zephyr', 'Puck', 'Kore', 'Fenrir', 'Charon']);
          const safeVoice = allowedVoices.has(String(msg.voiceName))
            ? String(msg.voiceName)
            : 'Zephyr';

          session = await liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              speechConfig: {
                voiceConfig: {prebuiltVoiceConfig: {voiceName: safeVoice}},
              },
              systemInstruction: `You are a real-time ${safeDiff}-level technical interviewer conducting a spoken mock interview for the "${safeTrack}" track on Day ${Number(msg.dayNumber) || 1} topic "${safeTopic}".
Start by briefly greeting the candidate and asking Question 1 clearly in spoken conversational style (keep each turn natural, under ~45 seconds, no markdown formatting). Listen closely, ask sharp follow-up questions probing trade-offs and edge cases, give brief coaching cues when needed, and guide through 3–4 progressive questions.`,
            },
            callbacks: {
              onmessage: (liveMsg: LiveServerMessage) => {
                if (closed || clientWs.readyState !== WebSocket.OPEN) return;
                const content = liveMsg.serverContent;
                if (content?.inputTranscription?.text) {
                  clientWs.send(
                    JSON.stringify({
                      type: 'inputTranscript',
                      text: content.inputTranscription.text,
                    }),
                  );
                }
                if (content?.outputTranscription?.text) {
                  clientWs.send(
                    JSON.stringify({
                      type: 'outputTranscript',
                      text: content.outputTranscription.text,
                    }),
                  );
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    clientWs.send(
                      JSON.stringify({
                        type: 'audio',
                        data: part.inlineData.data,
                      }),
                    );
                  }
                }
                if (content?.interrupted) {
                  clientWs.send(JSON.stringify({type: 'interrupted'}));
                }
                if (content?.turnComplete) {
                  clientWs.send(JSON.stringify({type: 'turnComplete'}));
                }
              },
              onerror: (err: unknown) => {
                if (!closed && clientWs.readyState === WebSocket.OPEN) {
                  clientWs.send(
                    JSON.stringify({
                      type: 'error',
                      error: formatGeminiError(err, 'Live interview audio stream disconnected.'),
                    }),
                  );
                }
              },
              onclose: () => {
                if (!closed && clientWs.readyState === WebSocket.OPEN) {
                  clientWs.send(JSON.stringify({type: 'closed'}));
                }
              },
            },
          });

          if (!closed && clientWs.readyState === WebSocket.OPEN) {
            clientWs.send(JSON.stringify({type: 'ready'}));
            session.sendRealtimeInput({
              text: `Begin the ${safeDiff}-level mock interview on "${safeTopic}" now with your greeting and Question 1.`,
            });
          }
        } else if (msg.type === 'audio' && msg.audio && session) {
          session.sendRealtimeInput({
            audio: {data: msg.audio, mimeType: 'audio/pcm;rate=16000'},
          });
        } else if (msg.type === 'text' && msg.text && session) {
          session.sendRealtimeInput({text: String(msg.text).slice(0, 1000)});
        }
      } catch (err: unknown) {
        if (clientWs.readyState === WebSocket.OPEN) {
          clientWs.send(
            JSON.stringify({
              type: 'error',
              error: formatGeminiError(err, 'Voice interview connection failed.'),
            }),
          );
        }
      }
    });
  });

  // Server-authoritative Study Rooms WebSocket Hub
  interface StudyRoomParticipant {
    clientId: string;
    uid: string;
    name: string;
    track: string;
    statusMessage: string;
    joinedAtMs: number;
  }
  interface StudyRoomMessage {
    id: string;
    uid: string;
    name: string;
    text: string;
    timestampMs: number;
  }
  interface StudyRoomState {
    id: string;
    name: string;
    track: string;
    phase: 'focus' | 'break';
    timerStatus: 'idle' | 'running' | 'paused';
    durationSeconds: number;
    remainingSeconds: number;
    participants: Map<string, StudyRoomParticipant>;
    sockets: Set<WebSocket>;
    messages: StudyRoomMessage[];
  }

  const studyRooms = new Map<string, StudyRoomState>();
  const ensureDefaultRoom = (id: string, name: string, track: string) => {
    if (!studyRooms.has(id)) {
      studyRooms.set(id, {
        id,
        name,
        track,
        phase: 'focus',
        timerStatus: 'idle',
        durationSeconds: 25 * 60,
        remainingSeconds: 25 * 60,
        participants: new Map(),
        sockets: new Set(),
        messages: [],
      });
    }
  };
  ensureDefaultRoom('deep-work-lobby', 'Deep Work Main Lobby', 'All Tracks');
  ensureDefaultRoom('fullstack-sprint', 'Web & System Design Sprint', 'Web Development');
  ensureDefaultRoom('dsa-grind', 'DSA & Interview Grind', 'Data Structures & Algorithms');

  const serializeRoom = (r: StudyRoomState) => ({
    id: r.id,
    name: r.name,
    track: r.track,
    phase: r.phase,
    timerStatus: r.timerStatus,
    durationSeconds: r.durationSeconds,
    remainingSeconds: r.remainingSeconds,
    participants: Array.from(r.participants.values()),
    messages: r.messages.slice(-60),
  });

  const serializeRoomsList = () =>
    Array.from(studyRooms.values()).map((r) => ({
      id: r.id,
      name: r.name,
      track: r.track,
      phase: r.phase,
      timerStatus: r.timerStatus,
      remainingSeconds: r.remainingSeconds,
      participantCount: r.participants.size,
    }));

  const broadcastToRoom = (room: StudyRoomState, payload: unknown) => {
    const json = JSON.stringify(payload);
    for (const sock of room.sockets) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(json);
      }
    }
  };

  const broadcastRoomsList = () => {
    const json = JSON.stringify({type: 'rooms:list', rooms: serializeRoomsList()});
    for (const sock of roomsWss.clients) {
      if (sock.readyState === WebSocket.OPEN) {
        sock.send(json);
      }
    }
  };

  const roomTickInterval = setInterval(() => {
    for (const room of studyRooms.values()) {
      if (room.timerStatus === 'running') {
        if (room.remainingSeconds > 0) {
          room.remainingSeconds -= 1;
        }
        if (room.remainingSeconds <= 0) {
          room.phase = room.phase === 'focus' ? 'break' : 'focus';
          room.durationSeconds = room.phase === 'focus' ? 25 * 60 : 5 * 60;
          room.remainingSeconds = room.durationSeconds;
          room.timerStatus = 'idle';
          broadcastToRoom(room, {type: 'room:state', room: serializeRoom(room)});
          broadcastRoomsList();
        } else {
          broadcastToRoom(room, {
            type: 'room:tick',
            roomId: room.id,
            remainingSeconds: room.remainingSeconds,
            timerStatus: room.timerStatus,
            phase: room.phase,
          });
        }
      }
    }
  }, 1000);

  httpServer.on('close', () => clearInterval(roomTickInterval));

  roomsWss.on('connection', (ws: WebSocket) => {
    const clientId = `c-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    let activeRoomId: string | null = null;

    const leaveCurrentRoom = () => {
      if (!activeRoomId) return;
      const room = studyRooms.get(activeRoomId);
      activeRoomId = null;
      if (!room) return;
      room.sockets.delete(ws);
      room.participants.delete(clientId);
      broadcastToRoom(room, {type: 'room:state', room: serializeRoom(room)});
      broadcastRoomsList();
    };

    ws.send(JSON.stringify({type: 'rooms:list', rooms: serializeRoomsList()}));

    ws.on('close', leaveCurrentRoom);
    ws.on('error', leaveCurrentRoom);

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as Record<string, unknown>;
        const evType = String(msg.type || '');

        if (evType === 'rooms:list') {
          ws.send(JSON.stringify({type: 'rooms:list', rooms: serializeRoomsList()}));
          return;
        }

        if (evType === 'room:create') {
          const roomName = String(msg.name || '').trim().slice(0, 60);
          const roomTrack = String(msg.track || 'All Tracks').trim().slice(0, 60);
          if (!roomName) return;
          const slug =
            roomName
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, '-')
              .replace(/^-|-$/g, '')
              .slice(0, 32) || `room-${Date.now()}`;
          const uniqueId = studyRooms.has(slug) ? `${slug}-${Date.now().toString(36)}` : slug;
          ensureDefaultRoom(uniqueId, roomName, roomTrack);
          broadcastRoomsList();
          ws.send(JSON.stringify({type: 'room:created', roomId: uniqueId}));
          return;
        }

        if (evType === 'room:join') {
          const roomId = String(msg.roomId || '');
          const room = studyRooms.get(roomId);
          if (!room) return;
          if (activeRoomId && activeRoomId !== roomId) {
            leaveCurrentRoom();
          }
          activeRoomId = roomId;
          room.sockets.add(ws);
          room.participants.set(clientId, {
            clientId,
            uid: String(msg.uid || clientId).slice(0, 128),
            name: String(msg.name || 'Learner').trim().slice(0, 60) || 'Learner',
            track: String(msg.track || 'Learner').trim().slice(0, 60),
            statusMessage: String(msg.statusMessage || 'Focusing').trim().slice(0, 80),
            joinedAtMs: Date.now(),
          });
          broadcastToRoom(room, {type: 'room:state', room: serializeRoom(room)});
          broadcastRoomsList();
          return;
        }

        if (!activeRoomId) return;
        const room = studyRooms.get(activeRoomId);
        if (!room) return;

        if (evType === 'room:status') {
          const p = room.participants.get(clientId);
          if (p) {
            p.statusMessage = String(msg.statusMessage || 'Focusing').trim().slice(0, 80);
            broadcastToRoom(room, {type: 'room:state', room: serializeRoom(room)});
          }
          return;
        }

        if (evType === 'room:timer') {
          const action = String(msg.action || '');
          if (action === 'start') {
            room.timerStatus = 'running';
          } else if (action === 'pause') {
            room.timerStatus = 'paused';
          } else if (action === 'reset') {
            const customMins = Number(msg.minutes);
            if (Number.isFinite(customMins) && customMins >= 5 && customMins <= 90) {
              room.durationSeconds = Math.round(customMins) * 60;
            }
            room.remainingSeconds = room.durationSeconds;
            room.timerStatus = 'idle';
          } else if (action === 'phase') {
            room.phase = msg.phase === 'break' ? 'break' : 'focus';
            room.durationSeconds = room.phase === 'focus' ? 25 * 60 : 5 * 60;
            room.remainingSeconds = room.durationSeconds;
            room.timerStatus = 'idle';
          }
          broadcastToRoom(room, {type: 'room:state', room: serializeRoom(room)});
          broadcastRoomsList();
          return;
        }

        if (evType === 'room:chat') {
          const text = String(msg.text || '').trim().slice(0, 500);
          if (!text) return;
          const p = room.participants.get(clientId);
          const chatMsg: StudyRoomMessage = {
            id: String(msg.id || `m-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
            uid: p?.uid || clientId,
            name: p?.name || 'Learner',
            text,
            timestampMs: Date.now(),
          };
          // Idempotent guard against duplicate reconnect messages
          if (!room.messages.some((m) => m.id === chatMsg.id)) {
            room.messages.push(chatMsg);
            if (room.messages.length > 80) room.messages.shift();
            broadcastToRoom(room, {type: 'room:chat', roomId: room.id, message: chatMsg});
          }
        }
      } catch {
        // ignore malformed frame
      }
    });
  });

  httpServer.on('upgrade', (request, socket, head) => {
    const reqUrl = request.url || '/';
    const pathname = reqUrl.split('?')[0];
    if (pathname === '/ws/voice-interview') {
      voiceWss.handleUpgrade(request, socket, head, (ws) => {
        voiceWss.emit('connection', ws, request);
      });
    } else if (pathname === '/ws/study-rooms') {
      roomsWss.handleUpgrade(request, socket, head, (ws) => {
        roomsWss.emit('connection', ws, request);
      });
    }
    // Note: Do NOT destroy other upgrade paths (e.g. Vite HMR '/') so Vite dev middleware handles them.
  });

  if (!isProduction) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: {server: httpServer},
        hmr: process.env.DISABLE_HMR === 'true' ? false : {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
