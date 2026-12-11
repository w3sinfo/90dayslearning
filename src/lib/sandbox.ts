import {SandboxTestCase} from '@/data/sandboxChallenges';

export interface ConsoleEntry {
  level: 'log' | 'info' | 'warn' | 'error';
  text: string;
}

export interface TestResult {
  name: string;
  passed: boolean;
  detail: string;
}

export interface ExecutionResult {
  logs: ConsoleEntry[];
  tests: TestResult[];
  durationMs: number;
  error?: string;
}

function escapeScriptClose(str: string): string {
  return str.replace(/<\/script/gi, '<\\/script');
}

export function buildHtmlPreviewDocument(
  html: string,
  css: string,
  tests: SandboxTestCase[],
  runId: string,
): string {
  const serializedTests = escapeScriptClose(JSON.stringify(tests));
  const serializedRunId = JSON.stringify(runId);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      *, *::before, *::after { box-sizing: border-box; }
      body { margin: 0; }
      ${css}
    </style>
  </head>
  <body>
    ${html}
    <script>
      (function() {
        const RUN_ID = ${serializedRunId};
        const TESTS = ${serializedTests};
        const post = (payload) => {
          try {
            window.parent.postMessage(Object.assign({ source: 'sandbox-html', runId: RUN_ID }, payload), '*');
          } catch (e) {}
        };
        const formatArgs = (args) => args.map((a) => {
          if (typeof a === 'string') return a;
          try { return JSON.stringify(a); } catch { return String(a); }
        }).join(' ');

        ['log', 'info', 'warn', 'error'].forEach((lvl) => {
          const orig = console[lvl].bind(console);
          console[lvl] = function(...args) {
            post({ type: 'console', level: lvl, text: formatArgs(args) });
            orig(...args);
          };
        });

        window.addEventListener('error', function(ev) {
          post({ type: 'console', level: 'error', text: ev.message || 'Runtime error' });
        });

        function assert(cond, msg) {
          if (!cond) throw new Error(msg || 'Assertion failed');
        }

        window.addEventListener('DOMContentLoaded', function() {
          const started = performance.now();
          const results = TESTS.map((t) => {
            try {
              const fn = new Function('assert', t.code);
              fn(assert);
              return { name: t.name, passed: true, detail: 'Passed' };
            } catch (err) {
              return { name: t.name, passed: false, detail: err && err.message ? err.message : String(err) };
            }
          });
          post({
            type: 'tests',
            results: results,
            durationMs: Math.max(1, Math.round(performance.now() - started))
          });
        });
      })();
    </script>
  </body>
</html>`;
}

export function runJavaScriptSandbox(
  code: string,
  tests: SandboxTestCase[],
  timeoutMs = 3000,
): Promise<ExecutionResult> {
  return new Promise((resolve) => {
    const workerSource = `
      self.onmessage = function(ev) {
        const { code, tests } = ev.data;
        const logs = [];
        const started = performance.now();
        const formatArgs = (args) => args.map((a) => {
          if (typeof a === 'string') return a;
          try { return JSON.stringify(a); } catch { return String(a); }
        }).join(' ');

        console.log = (...a) => logs.push({ level: 'log', text: formatArgs(a) });
        console.info = (...a) => logs.push({ level: 'info', text: formatArgs(a) });
        console.warn = (...a) => logs.push({ level: 'warn', text: formatArgs(a) });
        console.error = (...a) => logs.push({ level: 'error', text: formatArgs(a) });

        function deepEqual(a, b) {
          if (Object.is(a, b)) return true;
          if (typeof a !== typeof b || a === null || b === null) return false;
          if (Array.isArray(a) !== Array.isArray(b)) return false;
          if (Array.isArray(a)) {
            if (a.length !== b.length) return false;
            return a.every((v, i) => deepEqual(v, b[i]));
          }
          if (typeof a === 'object') {
            const ka = Object.keys(a);
            const kb = Object.keys(b);
            if (ka.length !== kb.length) return false;
            return ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && deepEqual(a[k], b[k]));
          }
          return false;
        }

        function assert(cond, msg) {
          if (!cond) throw new Error(msg || 'Assertion failed');
        }

        function assertEqual(actual, expected, msg) {
          if (!deepEqual(actual, expected)) {
            throw new Error((msg ? msg + ': ' : '') + 'Expected ' + JSON.stringify(expected) + ', got ' + JSON.stringify(actual));
          }
        }

        const testResults = [];
        let runtimeError;

        try {
          const runnerCode = code + '\\n;return (tests || []).map(function(t) { try { eval(t.code); return { name: t.name, passed: true, detail: "Passed" }; } catch (e) { return { name: t.name, passed: false, detail: e && e.message ? e.message : String(e) }; } });';
          const fn = new Function('tests', 'assert', 'assertEqual', runnerCode);
          const res = fn(tests, assert, assertEqual);
          if (Array.isArray(res)) {
            testResults.push(...res);
          }
        } catch (err) {
          runtimeError = err && err.message ? err.message : String(err);
          logs.push({ level: 'error', text: runtimeError });
        }

        self.postMessage({
          logs,
          tests: testResults,
          durationMs: Math.max(1, Math.round(performance.now() - started)),
          error: runtimeError
        });
      };
    `;

    const blob = new Blob([workerSource], {type: 'application/javascript'});
    const url = URL.createObjectURL(blob);
    const worker = new Worker(url);

    const timer = setTimeout(() => {
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        logs: [{level: 'error', text: `Execution timed out after ${timeoutMs}ms (possible infinite loop).`}],
        tests: tests.map((t) => ({name: t.name, passed: false, detail: 'Timed out'})),
        durationMs: timeoutMs,
        error: `Execution timed out after ${timeoutMs}ms`,
      });
    }, timeoutMs);

    worker.onmessage = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve(ev.data as ExecutionResult);
    };

    worker.onerror = (ev) => {
      clearTimeout(timer);
      worker.terminate();
      URL.revokeObjectURL(url);
      resolve({
        logs: [{level: 'error', text: ev.message || 'Worker execution failed.'}],
        tests: [],
        durationMs: 0,
        error: ev.message || 'Worker execution failed.',
      });
    };

    worker.postMessage({code, tests});
  });
}

let pyodideWorker: Worker | null = null;
let pyodideWorkerUrl: string | null = null;

function ensurePythonWorker(): Worker {
  if (pyodideWorker) return pyodideWorker;

  const workerSource = `
    let pyodidePromise = null;

    async function getPyodide() {
      if (!pyodidePromise) {
        pyodidePromise = (async () => {
          importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.5/full/pyodide.js');
          return await loadPyodide({
            indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.27.5/full/'
          });
        })();
      }
      return pyodidePromise;
    }

    self.onmessage = async function(ev) {
      const { id, code, tests } = ev.data;
      const started = performance.now();
      const logs = [];
      try {
        const pyodide = await getPyodide();
        pyodide.setStdout({
          batched: (msg) => logs.push({ level: 'log', text: msg })
        });
        pyodide.setStderr({
          batched: (msg) => logs.push({ level: 'error', text: msg })
        });

        const ns = pyodide.globals.get('dict')();
        await pyodide.runPythonAsync(code, { globals: ns });

        const testResults = [];
        for (const t of (tests || [])) {
          try {
            await pyodide.runPythonAsync(t.code, { globals: ns });
            testResults.push({ name: t.name, passed: true, detail: 'Passed' });
          } catch (err) {
            const detail = err && err.message ? err.message.split('\\n').filter(Boolean).slice(-1)[0] : String(err);
            testResults.push({ name: t.name, passed: false, detail });
          }
        }
        ns.destroy();

        self.postMessage({
          id,
          result: {
            logs,
            tests: testResults,
            durationMs: Math.max(1, Math.round(performance.now() - started))
          }
        });
      } catch (err) {
        const message = err && err.message ? err.message : String(err);
        logs.push({ level: 'error', text: message });
        self.postMessage({
          id,
          result: {
            logs,
            tests: [],
            durationMs: Math.max(1, Math.round(performance.now() - started)),
            error: message
          }
        });
      }
    };
  `;

  const blob = new Blob([workerSource], {type: 'application/javascript'});
  pyodideWorkerUrl = URL.createObjectURL(blob);
  pyodideWorker = new Worker(pyodideWorkerUrl);
  return pyodideWorker;
}

export function resetPythonSandboxWorker() {
  if (pyodideWorker) {
    pyodideWorker.terminate();
    pyodideWorker = null;
  }
  if (pyodideWorkerUrl) {
    URL.revokeObjectURL(pyodideWorkerUrl);
    pyodideWorkerUrl = null;
  }
}

export function runPythonSandbox(
  code: string,
  tests: SandboxTestCase[],
  timeoutMs = 20000,
): Promise<ExecutionResult> {
  return new Promise((resolve) => {
    const reqId = `py-${Date.now()}-${Math.random()}`;
    const worker = ensurePythonWorker();

    const timer = setTimeout(() => {
      resetPythonSandboxWorker();
      resolve({
        logs: [
          {
            level: 'error',
            text: 'Python execution timed out (possible infinite loop or Python runtime network block).',
          },
        ],
        tests: [],
        durationMs: timeoutMs,
        error: 'Python execution timed out.',
      });
    }, timeoutMs);

    const onMessage = (ev: MessageEvent) => {
      if (ev.data?.id !== reqId) return;
      clearTimeout(timer);
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      resolve(ev.data.result as ExecutionResult);
    };

    const onError = (ev: ErrorEvent) => {
      clearTimeout(timer);
      worker.removeEventListener('message', onMessage);
      worker.removeEventListener('error', onError);
      resetPythonSandboxWorker();
      resolve({
        logs: [{level: 'error', text: ev.message || 'Python runtime worker error.'}],
        tests: [],
        durationMs: 0,
        error: ev.message || 'Python runtime worker error.',
      });
    };

    worker.addEventListener('message', onMessage);
    worker.addEventListener('error', onError);
    worker.postMessage({id: reqId, code, tests});
  });
}
