import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Check,
  CheckCircle2,
  Code2,
  Copy,
  FlaskConical,
  Play,
  Plus,
  RotateCcw,
  Square,
  Terminal,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  SANDBOX_CHALLENGES,
  SandboxChallenge,
  SandboxLanguage,
  SandboxTestCase,
} from '@/data/sandboxChallenges';
import {
  buildHtmlPreviewDocument,
  ConsoleEntry,
  resetPythonSandboxWorker,
  runJavaScriptSandbox,
  runPythonSandbox,
  TestResult,
} from '@/lib/sandbox';
import {cn} from '@/lib/utils';
import {SandboxSnippetPayload} from '@/pages/MentorPage';
import {Button, Card, Input, Select} from '@/components/ui/primitives';

type EditorTab = 'html' | 'css' | 'code' | 'tests';
type OutputTab = 'preview' | 'tests' | 'console';

const LANGUAGE_OPTIONS: {id: SandboxLanguage; label: string}[] = [
  {id: 'html-css', label: 'HTML / CSS'},
  {id: 'javascript', label: 'JavaScript'},
  {id: 'python', label: 'Python'},
];

export function CodeSandboxPage({
  initialSnippet,
  onConsumeSnippet,
}: {
  initialSnippet?: SandboxSnippetPayload | null;
  onConsumeSnippet?: () => void;
}) {
  const [language, setLanguage] = useState<SandboxLanguage>('javascript');
  const languageChallenges = useMemo(
    () => SANDBOX_CHALLENGES.filter((c) => c.language === language),
    [language],
  );

  const initialChallenge = useMemo(
    () => SANDBOX_CHALLENGES.find((c) => c.language === 'javascript') ?? SANDBOX_CHALLENGES[0],
    [],
  );

  const [challengeId, setChallengeId] = useState<string>(initialChallenge.id);
  const [htmlCode, setHtmlCode] = useState<string>(initialChallenge.html ?? '');
  const [cssCode, setCssCode] = useState<string>(initialChallenge.css ?? '');
  const [mainCode, setMainCode] = useState<string>(initialChallenge.code ?? '');
  const [tests, setTests] = useState<SandboxTestCase[]>(initialChallenge.tests);

  const [editorTab, setEditorTab] = useState<EditorTab>('code');
  const [outputTab, setOutputTab] = useState<OutputTab>('tests');

  const [running, setRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [logs, setLogs] = useState<ConsoleEntry[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);

  const [previewDoc, setPreviewDoc] = useState<string>('');
  const [activeRunId, setActiveRunId] = useState<string>('');
  const activeRunIdRef = useRef<string>('');
  const isMountedRef = useRef(true);

  const activeChallenge = useMemo<SandboxChallenge>(
    () =>
      languageChallenges.find((c) => c.id === challengeId) ??
      languageChallenges[0] ??
      SANDBOX_CHALLENGES[0],
    [languageChallenges, challengeId],
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Listen strictly for sandboxed HTML/CSS iframe console & test events
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const data = event.data;
      if (!data || data.source !== 'sandbox-html' || data.runId !== activeRunIdRef.current) {
        return;
      }
      if (data.type === 'console') {
        setLogs((prev) => [
          ...prev,
          {
            level: (['log', 'info', 'warn', 'error'].includes(data.level)
              ? data.level
              : 'log') as ConsoleEntry['level'],
            text: String(data.text ?? ''),
          },
        ]);
      } else if (data.type === 'tests') {
        setTestResults(Array.isArray(data.results) ? data.results : []);
        setDurationMs(typeof data.durationMs === 'number' ? data.durationMs : 1);
        setRunning(false);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const executeCode = useCallback(
    async (
      targetLang: SandboxLanguage,
      nextHtml: string,
      nextCss: string,
      nextMain: string,
      nextTests: SandboxTestCase[],
    ) => {
      setRunning(true);
      setRuntimeError(null);
      setLogs([]);

      if (targetLang === 'html-css') {
        const runId = `html-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        activeRunIdRef.current = runId;
        setActiveRunId(runId);
        setTestResults([]);
        setDurationMs(null);
        setPreviewDoc(buildHtmlPreviewDocument(nextHtml, nextCss, nextTests, runId));
        return;
      }

      if (targetLang === 'javascript') {
        const result = await runJavaScriptSandbox(nextMain, nextTests);
        if (!isMountedRef.current) return;
        setLogs(result.logs);
        setTestResults(result.tests);
        setDurationMs(result.durationMs);
        setRuntimeError(result.error ?? null);
        setRunning(false);
        return;
      }

      const result = await runPythonSandbox(nextMain, nextTests);
      if (!isMountedRef.current) return;
      setLogs(result.logs);
      setTestResults(result.tests);
      setDurationMs(result.durationMs);
      setRuntimeError(result.error ?? null);
      setRunning(false);
    },
    [],
  );

  const loadChallenge = useCallback(
    (challenge: SandboxChallenge, autoRun = true) => {
      setChallengeId(challenge.id);
      setHtmlCode(challenge.html ?? '');
      setCssCode(challenge.css ?? '');
      setMainCode(challenge.code ?? '');
      setTests(challenge.tests.map((t) => ({...t})));
      setLogs([]);
      setTestResults([]);
      setDurationMs(null);
      setRuntimeError(null);

      if (challenge.language === 'html-css') {
        setEditorTab('html');
        setOutputTab('preview');
      } else {
        setEditorTab('code');
        setOutputTab('tests');
      }

      if (autoRun && challenge.language !== 'python') {
        void executeCode(
          challenge.language,
          challenge.html ?? '',
          challenge.css ?? '',
          challenge.code ?? '',
          challenge.tests,
        );
      }
    },
    [executeCode],
  );

  // Load Mentor snippet if provided, otherwise run initial JS challenge once on mount
  const didInitRef = useRef(false);
  useEffect(() => {
    if (initialSnippet) {
      didInitRef.current = true;
      const blankId =
        initialSnippet.language === 'html-css'
          ? 'html-blank'
          : initialSnippet.language === 'python'
            ? 'py-blank'
            : 'js-blank';
      const blankTemplate =
        SANDBOX_CHALLENGES.find((c) => c.id === blankId) ?? SANDBOX_CHALLENGES[0];
      const nextHtml = initialSnippet.html ?? blankTemplate.html ?? '';
      const nextCss = initialSnippet.css ?? blankTemplate.css ?? '';
      const nextCode = initialSnippet.code ?? blankTemplate.code ?? '';
      const smokeTests: SandboxTestCase[] =
        initialSnippet.language === 'python'
          ? []
          : initialSnippet.language === 'html-css'
            ? [
                {
                  name: 'Document body renders content',
                  code: `assert(document.body.textContent.trim().length > 0 || document.body.children.length > 0, 'Body rendered');`,
                },
              ]
            : [];

      setLanguage(initialSnippet.language);
      setChallengeId(blankTemplate.id);
      setHtmlCode(nextHtml);
      setCssCode(nextCss);
      setMainCode(nextCode);
      setTests(smokeTests);
      setLogs([]);
      setTestResults([]);
      setDurationMs(null);
      setRuntimeError(null);
      setEditorTab(initialSnippet.language === 'html-css' ? 'html' : 'code');
      setOutputTab(initialSnippet.language === 'html-css' ? 'preview' : 'console');

      if (initialSnippet.language !== 'python') {
        void executeCode(initialSnippet.language, nextHtml, nextCss, nextCode, smokeTests);
      }
      onConsumeSnippet?.();
      return;
    }

    if (!didInitRef.current) {
      didInitRef.current = true;
      void executeCode(
        initialChallenge.language,
        initialChallenge.html ?? '',
        initialChallenge.css ?? '',
        initialChallenge.code ?? '',
        initialChallenge.tests,
      );
    }
  }, [initialSnippet, onConsumeSnippet, executeCode, initialChallenge]);

  const handleLanguageChange = (nextLang: SandboxLanguage) => {
    if (nextLang === language) return;
    setLanguage(nextLang);
    const first = SANDBOX_CHALLENGES.find((c) => c.language === nextLang);
    if (first) {
      loadChallenge(first, true);
    }
  };

  const handleRun = useCallback(() => {
    void executeCode(language, htmlCode, cssCode, mainCode, tests);
  }, [executeCode, language, htmlCode, cssCode, mainCode, tests]);

  const handleStopPython = () => {
    resetPythonSandboxWorker();
    setRunning(false);
    setLogs((prev) => [
      ...prev,
      {level: 'warn', text: 'Python execution stopped and worker reset.'},
    ]);
  };

  const handleReset = () => {
    loadChallenge(activeChallenge, language !== 'python');
  };

  const handleCopy = async () => {
    const content =
      language === 'html-css'
        ? editorTab === 'css'
          ? cssCode
          : htmlCode
        : mainCode;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in restricted iframe contexts
    }
  };

  const handleEditorKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    value: string,
    onChange: (next: string) => void,
  ) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = value.slice(0, start) + '  ' + value.slice(end);
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  };

  const passedCount = testResults.filter((t) => t.passed).length;
  const totalCount = testResults.length || tests.length;
  const allPassed = testResults.length > 0 && passedCount === testResults.length;

  const activeSourceLines = useMemo(() => {
    if (language === 'html-css') {
      return (editorTab === 'css' ? cssCode : htmlCode).split('\n').length;
    }
    return mainCode.split('\n').length;
  }, [language, editorTab, htmlCode, cssCode, mainCode]);

  const updateTestField = (idx: number, field: keyof SandboxTestCase, val: string) => {
    setTests((prev) => prev.map((t, i) => (i === idx ? {...t, [field]: val} : t)));
  };

  const addCustomTest = () => {
    const defaultSnippet =
      language === 'python'
        ? 'assert True'
        : language === 'html-css'
          ? `assert(document.body !== null, 'Body exists');`
          : `assert(true, 'Passes');`;
    setTests((prev) => [
      ...prev,
      {name: `Custom test ${prev.length + 1}`, code: defaultSnippet},
    ]);
  };

  const removeTest = (idx: number) => {
    setTests((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Controls */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold">
            <span className="text-gradient-futuristic">Live Code Sandbox</span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
            Write and test HTML/CSS, JavaScript, or Python with an instant assertion runner and console.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="tablist"
            aria-label="Sandbox language"
            className="inline-flex rounded-xl border border-slate-200/90 bg-slate-100/80 p-1 dark:border-[#26344D] dark:bg-[#0B1530]"
          >
            {LANGUAGE_OPTIONS.map((opt) => {
              const active = language === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleLanguageChange(opt.id)}
                  className={cn(
                    'min-h-[36px] cursor-pointer rounded-lg px-3 text-xs font-semibold transition-all whitespace-nowrap',
                    active
                      ? 'bg-gradient-to-r from-[#2563EB] to-[#0EA5E9] text-white shadow-sm shadow-blue-500/25'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white',
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="w-full sm:w-64">
            <Select
              aria-label="Select coding challenge"
              value={activeChallenge.id}
              onChange={(e) => {
                const found = languageChallenges.find((c) => c.id === e.target.value);
                if (found) loadChallenge(found, true);
              }}
            >
              {languageChallenges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.title}
                </option>
              ))}
            </Select>
          </div>
        </div>
      </div>

      {/* Challenge Context & Action Strip */}
      <Card className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {activeChallenge.title}
            </h2>
            <span className="text-xs text-slate-400">·</span>
            <span
              className={cn(
                'font-mono text-xs font-semibold tabular-nums',
                allPassed
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : testResults.length > 0
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-500',
              )}
            >
              {testResults.length > 0
                ? `${passedCount}/${totalCount} Tests Passed`
                : `${totalCount} Test${totalCount === 1 ? '' : 's'} Ready`}
              {durationMs !== null ? ` · ${durationMs} ms` : ''}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {activeChallenge.description}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={handleReset} title="Reset to starter code">
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
          <Button size="sm" variant="outline" onClick={handleCopy} title="Copy current editor">
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" /> Copy
              </>
            )}
          </Button>
          {running && language === 'python' && (
            <Button size="sm" variant="danger" onClick={handleStopPython}>
              <Square className="h-3.5 w-3.5" /> Stop
            </Button>
          )}
          <Button size="sm" onClick={handleRun} disabled={running}>
            <Play className="h-3.5 w-3.5" />
            <span>{running ? 'Running...' : 'Run & Test'}</span>
          </Button>
        </div>
      </Card>

      {/* Main Split Editor & Output Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Editor Pane */}
        <Card className="flex flex-col overflow-hidden p-0 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-2.5 dark:border-slate-800">
            <div className="flex items-center gap-1">
              {language === 'html-css' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setEditorTab('html')}
                    className={cn(
                      'min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors',
                      editorTab === 'html'
                        ? 'bg-electric-500/12 text-electric-600 dark:text-sky-400'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                    )}
                  >
                    index.html
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorTab('css')}
                    className={cn(
                      'min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors',
                      editorTab === 'css'
                        ? 'bg-electric-500/12 text-electric-600 dark:text-sky-400'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                    )}
                  >
                    styles.css
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditorTab('code')}
                  className={cn(
                    'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors',
                    editorTab === 'code'
                      ? 'bg-electric-500/12 text-electric-600 dark:text-sky-400'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                  )}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  {language === 'python' ? 'main.py' : 'main.js'}
                </button>
              )}

              <button
                type="button"
                onClick={() => setEditorTab('tests')}
                className={cn(
                  'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors tabular-nums',
                  editorTab === 'tests'
                    ? 'bg-electric-500/12 text-electric-600 dark:text-sky-400'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                )}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Tests ({tests.length})
              </button>
            </div>

            <span className="hidden font-mono text-[11px] text-slate-400 tabular-nums sm:inline">
              {editorTab === 'tests' ? 'Editable assertions' : `${activeSourceLines} lines · Ctrl+Enter`}
            </span>
          </div>

          {editorTab === 'tests' ? (
            <div className="h-[460px] space-y-3 overflow-y-auto p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-slate-500">
                  {language === 'python'
                    ? 'Use Python assert statements (e.g. assert fn(2) == 4).'
                    : language === 'javascript'
                      ? 'Use assert(cond, msg) or assertEqual(actual, expected).'
                      : 'Use assert(cond, msg) with document.querySelector / getComputedStyle.'}
                </p>
                <Button size="sm" variant="outline" onClick={addCustomTest}>
                  <Plus className="h-3.5 w-3.5" /> Add Test
                </Button>
              </div>

              {tests.map((testCase, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-900/60"
                >
                  <div className="flex items-center gap-2">
                    <Input
                      value={testCase.name}
                      onChange={(e) => updateTestField(idx, 'name', e.target.value)}
                      placeholder="Test description"
                      aria-label={`Test ${idx + 1} name`}
                    />
                    <button
                      type="button"
                      onClick={() => removeTest(idx)}
                      aria-label={`Delete test ${idx + 1}`}
                      className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-500/10 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <textarea
                    value={testCase.code}
                    onChange={(e) => updateTestField(idx, 'code', e.target.value)}
                    spellCheck={false}
                    rows={2}
                    aria-label={`Test ${idx + 1} assertion`}
                    className="w-full rounded-lg border border-slate-200/80 bg-slate-950 p-2.5 font-mono text-xs text-slate-100 focus:border-electric-500 focus:outline-none dark:border-slate-800"
                  />
                </div>
              ))}
            </div>
          ) : (
            <textarea
              value={
                language === 'html-css'
                  ? editorTab === 'css'
                    ? cssCode
                    : htmlCode
                  : mainCode
              }
              onChange={(e) => {
                const v = e.target.value;
                if (language === 'html-css') {
                  if (editorTab === 'css') setCssCode(v);
                  else setHtmlCode(v);
                } else {
                  setMainCode(v);
                }
              }}
              onKeyDown={(e) => {
                const current =
                  language === 'html-css'
                    ? editorTab === 'css'
                      ? cssCode
                      : htmlCode
                    : mainCode;
                const setter =
                  language === 'html-css'
                    ? editorTab === 'css'
                      ? setCssCode
                      : setHtmlCode
                    : setMainCode;
                handleEditorKeyDown(e, current, setter);
              }}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-label="Code editor"
              className="h-[460px] w-full resize-none bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100 focus:outline-none"
            />
          )}
        </Card>

        {/* Output / Preview / Test Runner Pane */}
        <Card className="flex flex-col overflow-hidden p-0 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-200/80 px-4 py-2.5 dark:border-slate-800">
            <div className="flex items-center gap-1">
              {language === 'html-css' && (
                <button
                  type="button"
                  onClick={() => setOutputTab('preview')}
                  className={cn(
                    'min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors',
                    outputTab === 'preview'
                      ? 'bg-electric-500/12 text-electric-600 dark:text-sky-400'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                  )}
                >
                  Live Preview
                </button>
              )}
              <button
                type="button"
                onClick={() => setOutputTab('tests')}
                className={cn(
                  'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors tabular-nums',
                  outputTab === 'tests'
                    ? 'bg-electric-500/12 text-electric-600 dark:text-sky-400'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                )}
              >
                <FlaskConical className="h-3.5 w-3.5" />
                Test Runner ({passedCount}/{totalCount})
              </button>
              <button
                type="button"
                onClick={() => setOutputTab('console')}
                className={cn(
                  'inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors tabular-nums',
                  outputTab === 'console'
                    ? 'bg-electric-500/12 text-electric-600 dark:text-sky-400'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200',
                )}
              >
                <Terminal className="h-3.5 w-3.5" />
                Console ({logs.length})
              </button>
            </div>

            {outputTab === 'console' && logs.length > 0 && (
              <button
                type="button"
                onClick={() => setLogs([])}
                className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 text-[11px] font-medium text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-3 w-3" /> Clear
              </button>
            )}
          </div>

          {outputTab === 'preview' && language === 'html-css' ? (
            <div className="h-[460px] w-full bg-white">
              {previewDoc ? (
                <iframe
                  key={activeRunId}
                  title="HTML CSS Live Preview"
                  sandbox="allow-scripts"
                  srcDoc={previewDoc}
                  className="h-full w-full border-0 bg-white"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-500">
                  Click Run &amp; Test to render HTML/CSS preview.
                </div>
              )}
            </div>
          ) : outputTab === 'tests' ? (
            <div className="h-[460px] space-y-3 overflow-y-auto p-4">
              {running && language === 'python' && (
                <div className="rounded-xl border border-electric-500/30 bg-electric-500/5 px-3.5 py-2.5 text-xs text-electric-600 dark:text-sky-400">
                  Executing Python code (first run downloads the WebAssembly Python runtime)...
                </div>
              )}

              {runtimeError && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 font-mono text-xs text-rose-600 dark:text-rose-400">
                  {runtimeError}
                </div>
              )}

              {testResults.length === 0 ? (
                <div className="space-y-2 py-8 text-center">
                  <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                    {running
                      ? 'Running test assertions...'
                      : 'Click Run & Test to execute assertions.'}
                  </p>
                  <p className="text-xs text-slate-400 tabular-nums">
                    {tests.length} test case{tests.length === 1 ? '' : 's'} configured.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {testResults.map((res, i) => (
                    <div
                      key={i}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border p-3 text-xs',
                        res.passed
                          ? 'border-emerald-500/25 bg-emerald-500/5'
                          : 'border-rose-500/30 bg-rose-500/5',
                      )}
                    >
                      {res.passed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                      )}
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-slate-900 dark:text-white">{res.name}</p>
                        <p
                          className={cn(
                            'font-mono text-[11px] break-words',
                            res.passed
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400',
                          )}
                        >
                          {res.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="h-[460px] overflow-y-auto bg-slate-950 p-4 font-mono text-xs text-slate-100">
              {running && language === 'python' && (
                <p className="mb-2 text-sky-400">
                  Initializing Python 3 WebAssembly runtime...
                </p>
              )}
              {logs.length === 0 ? (
                <p className="text-slate-500">
                  No console output yet. Use console.log() in JS or print() in Python and click Run &amp; Test.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {logs.map((entry, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'flex items-start gap-2 rounded-lg px-2 py-1',
                        entry.level === 'error'
                          ? 'bg-rose-500/15 text-rose-300'
                          : entry.level === 'warn'
                            ? 'bg-amber-500/15 text-amber-300'
                            : entry.level === 'info'
                              ? 'text-sky-300'
                              : 'text-slate-100',
                      )}
                    >
                      <span className="shrink-0 select-none text-slate-500">
                        {entry.level === 'error'
                          ? '[err]'
                          : entry.level === 'warn'
                            ? '[warn]'
                            : '>'}
                      </span>
                      <pre className="whitespace-pre-wrap break-words font-mono">{entry.text}</pre>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
