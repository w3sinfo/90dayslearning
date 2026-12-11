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
  Part,
  ThinkingLevel,
  Tool,
  Type,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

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

async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0],
) {
  const candidateModels = [params.model, 'gemini-3.5-flash-lite'];
  let lastErr: unknown;

  for (const modelName of candidateModels) {
    const isLite = modelName === 'gemini-3.5-flash-lite';
    const nextConfig = isLite && params.config
      ? {
          ...params.config,
          thinkingConfig: {thinkingLevel: ThinkingLevel.MINIMAL},
        }
      : params.config;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({
          ...params,
          model: modelName,
          config: nextConfig,
        });
      } catch (err: unknown) {
        lastErr = err;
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

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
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
      const message = err instanceof Error ? err.message : 'Failed to generate AI quiz.';
      res.status(500).json({error: message});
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

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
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
      const message = err instanceof Error ? err.message : 'Failed to generate AI flashcards.';
      res.status(500).json({error: message});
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
      learnerContext,
      realData,
      history,
      message,
    } = req.body || {};

    if (!message || typeof message !== 'string' || !message.trim()) {
      res.status(400).json({error: 'A message is required.'});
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
    const safeMessage = message.trim();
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

      let useSearchThisRequest = enableSearch;
      const conversationContents: Content[] = [
        ...formattedHistory,
        {role: 'user', parts: [{text: promptWithUrl}]},
      ];

      const collectedSources = new Map<string, {title: string; uri: string}>();
      const dataUsedSet = new Set<string>();

      const runStreamWithResilience = async (
        modelName: string,
        withSearch: boolean,
      ) => {
        const activeTools = buildTools(withSearch);
        const isLite = modelName === 'gemini-3.5-flash-lite';
        return ai.models.generateContentStream({
          model: modelName,
          contents: conversationContents,
          config: {
            systemInstruction,
            thinkingConfig: {thinkingLevel: isLite ? ThinkingLevel.MINIMAL : thinkingLevel},
            tools: activeTools,
            ...(withSearch || hasUrls ? {toolConfig: {includeServerSideToolInvocations: true}} : {}),
          },
        });
      };

      for (let round = 0; round < 10; round++) {
        let streamedAnyTextInRound = false;
        const attemptStream = async () => {
          const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
          let lastError: unknown;

          for (const modelName of modelsToTry) {
            for (let attempt = 0; attempt < 2; attempt++) {
              try {
                return await runStreamWithResilience(
                  modelName,
                  useSearchThisRequest,
                );
              } catch (err: unknown) {
                lastError = err;
                if (useSearchThisRequest && isQuotaOrRateLimitError(err) && !streamedAnyTextInRound) {
                  useSearchThisRequest = false;
                  res.write(
                    `data: ${JSON.stringify({
                      status: 'Web search quota reached — answering fast using your real study data...',
                    })}\n\n`,
                  );
                  return await runStreamWithResilience(
                    modelName,
                    false,
                  );
                }
                if ((isTransientServerError(err) || isQuotaOrRateLimitError(err)) && attempt === 0) {
                  await delay(400);
                  continue;
                }
                if (isTransientServerError(err) && modelName !== 'gemini-3.5-flash-lite') {
                  res.write(
                    `data: ${JSON.stringify({
                      status: 'Primary model busy — switching to fast fallback...',
                    })}\n\n`,
                  );
                  break;
                }
                throw err;
              }
            }
          }
          throw lastError;
        };

        let stream = await attemptStream();

        const modelParts: Part[] = [];
        const pendingCalls: Array<{id?: string; name?: string; args?: Record<string, unknown>}> = [];

        const consumeStream = async (activeStream: Awaited<ReturnType<typeof attemptStream>>) => {
          for await (const chunk of activeStream) {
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

        try {
          await consumeStream(stream);
        } catch (streamErr: unknown) {
          if (useSearchThisRequest && isQuotaOrRateLimitError(streamErr) && !streamedAnyTextInRound) {
            useSearchThisRequest = false;
            modelParts.length = 0;
            pendingCalls.length = 0;
            res.write(
              `data: ${JSON.stringify({
                status: 'Web search quota reached — answering fast using your real study data...',
              })}\n\n`,
            );
            stream = await attemptStream();
            await consumeStream(stream);
          } else if (isTransientServerError(streamErr) && !streamedAnyTextInRound) {
            modelParts.length = 0;
            pendingCalls.length = 0;
            await delay(350);
            stream = await runStreamWithResilience('gemini-3.5-flash-lite', false);
            await consumeStream(stream);
          } else {
            throw streamErr;
          }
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
