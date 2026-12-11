export type SandboxLanguage = 'html-css' | 'javascript' | 'python';

export interface SandboxTestCase {
  name: string;
  code: string;
}

export interface SandboxChallenge {
  id: string;
  language: SandboxLanguage;
  title: string;
  description: string;
  html?: string;
  css?: string;
  code?: string;
  tests: SandboxTestCase[];
}

export const SANDBOX_CHALLENGES: SandboxChallenge[] = [
  // ---- HTML / CSS ----
  {
    id: 'html-card',
    language: 'html-css',
    title: 'Semantic Profile Card (Flexbox)',
    description:
      'Build an accessible <article class="profile-card"> using Flexbox with an avatar badge, heading, role bio, and an interactive <button> action.',
    html: `<article class="profile-card">
  <div class="header">
    <div class="avatar">AS</div>
    <div>
      <h2>Aarav Sharma</h2>
      <p class="subtitle">Full-Stack Learner · Day 42 of 90</p>
    </div>
  </div>
  <p class="bio">
    Building TypeScript APIs, React dashboards, and mastering data structures daily.
  </p>
  <div class="actions">
    <button type="button" onclick="console.log('Profile connected!')">Connect</button>
    <a href="#portfolio">View Portfolio</a>
  </div>
</article>`,
    css: `body {
  font-family: system-ui, -apple-system, sans-serif;
  background: #f1f5f9;
  padding: 24px;
  display: flex;
  justify-content: center;
}

.profile-card {
  max-width: 380px;
  width: 100%;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 20px;
  box-shadow: 0 8px 24px -10px rgba(15, 23, 42, 0.12);
}

.header {
  display: flex;
  align-items: center;
  gap: 14px;
}

.avatar {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: #0b6bff;
  color: #ffffff;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

h2 {
  margin: 0;
  font-size: 18px;
  color: #0f172a;
}

.subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: #64748b;
}

.bio {
  margin: 16px 0;
  font-size: 14px;
  line-height: 1.5;
  color: #334155;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

button {
  min-height: 40px;
  padding: 8px 18px;
  border: none;
  border-radius: 10px;
  background: #0b6bff;
  color: #ffffff;
  font-weight: 600;
  cursor: pointer;
}

a {
  font-size: 13px;
  font-weight: 600;
  color: #0b6bff;
  text-decoration: none;
}`,
    tests: [
      {
        name: 'Uses semantic <article class="profile-card">',
        code: `assert(Boolean(document.querySelector('article.profile-card')), 'Expected <article class="profile-card">');`,
      },
      {
        name: 'Contains an <h2> heading with non-empty text',
        code: `const h = document.querySelector('h2'); assert(Boolean(h && h.textContent.trim().length > 0), 'Expected non-empty <h2>');`,
      },
      {
        name: 'Header uses display: flex layout',
        code: `const hdr = document.querySelector('.header'); assert(hdr && getComputedStyle(hdr).display === 'flex', 'Expected .header to use display: flex');`,
      },
      {
        name: 'Action button meets >= 40px touch height',
        code: `const btn = document.querySelector('button'); assert(btn && btn.getBoundingClientRect().height >= 40, 'Expected button height >= 40px');`,
      },
    ],
  },
  {
    id: 'html-grid',
    language: 'html-css',
    title: 'CSS Grid KPI Dashboard Strip',
    description:
      'Create a responsive 3-column CSS Grid (.kpi-grid) containing at least 3 .kpi-card elements with crisp spacing.',
    html: `<section class="kpi-grid">
  <div class="kpi-card">
    <span class="label">Current Streak</span>
    <strong class="value">14 Days</strong>
  </div>
  <div class="kpi-card">
    <span class="label">Focus Hours</span>
    <strong class="value">28.5 hrs</strong>
  </div>
  <div class="kpi-card">
    <span class="label">Quiz Accuracy</span>
    <strong class="value">92%</strong>
  </div>
</section>`,
    css: `body {
  font-family: system-ui, sans-serif;
  background: #f8fafc;
  padding: 20px;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.kpi-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 16px;
}

.label {
  display: block;
  font-size: 12px;
  color: #64748b;
}

.value {
  display: block;
  margin-top: 6px;
  font-size: 22px;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}`,
    tests: [
      {
        name: 'Container uses CSS Grid',
        code: `const g = document.querySelector('.kpi-grid'); assert(g && getComputedStyle(g).display === 'grid', 'Expected .kpi-grid display: grid');`,
      },
      {
        name: 'Renders at least 3 .kpi-card items',
        code: `const cards = document.querySelectorAll('.kpi-card'); assert(cards.length >= 3, 'Expected >= 3 .kpi-card elements, got ' + cards.length);`,
      },
    ],
  },
  {
    id: 'html-blank',
    language: 'html-css',
    title: 'Blank HTML/CSS Scratchpad',
    description: 'Experiment freely with HTML markup, CSS layouts, and interactive DOM scripts.',
    html: `<main class="box">
  <h1>Hello Sandbox</h1>
  <p>Edit HTML and CSS on the left to preview live changes.</p>
</main>`,
    css: `body {
  font-family: system-ui, sans-serif;
  padding: 24px;
}
.box {
  padding: 20px;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
}`,
    tests: [
      {
        name: 'Document body renders content',
        code: `assert(document.body.textContent.trim().length > 0, 'Body should not be empty');`,
      },
    ],
  },

  // ---- JavaScript ----
  {
    id: 'js-twosum',
    language: 'javascript',
    title: 'Two-Sum Hash Map Solver',
    description:
      'Implement twoSum(nums, target) returning the [i, j] indices of two numbers that add up to target in O(n) time.',
    code: `function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (seen.has(complement)) {
      return [seen.get(complement), i];
    }
    seen.set(nums[i], i);
  }
  return [];
}

console.log('Sample output:', twoSum([2, 7, 11, 15], 9));`,
    tests: [
      {
        name: 'Finds [0, 1] for [2, 7, 11, 15], target 9',
        code: `assertEqual(twoSum([2, 7, 11, 15], 9), [0, 1]);`,
      },
      {
        name: 'Handles middle indices [3, 2, 4], target 6',
        code: `assertEqual(twoSum([3, 2, 4], 6), [1, 2]);`,
      },
      {
        name: 'Handles duplicate elements [3, 3], target 6',
        code: `assertEqual(twoSum([3, 3], 6), [0, 1]);`,
      },
      {
        name: 'Handles negative numbers [-3, 4, 3, 90], target 0',
        code: `assertEqual(twoSum([-3, 4, 3, 90], 0), [0, 2]);`,
      },
    ],
  },
  {
    id: 'js-groupby',
    language: 'javascript',
    title: 'Array Pipeline: Group & Aggregate',
    description:
      'Implement summarizeSpend(orders) that sums paid order totals per category (ignoring status !== "paid").',
    code: `function summarizeSpend(orders) {
  return orders
    .filter((o) => o.status === 'paid')
    .reduce((acc, o) => {
      acc[o.category] = (acc[o.category] || 0) + o.amount;
      return acc;
    }, {});
}

const sample = [
  { category: 'books', amount: 25, status: 'paid' },
  { category: 'tools', amount: 40, status: 'refunded' },
  { category: 'books', amount: 15, status: 'paid' },
];
console.log(summarizeSpend(sample));`,
    tests: [
      {
        name: 'Sums paid items and skips refunded items',
        code: `assertEqual(summarizeSpend([
  { category: 'books', amount: 25, status: 'paid' },
  { category: 'tools', amount: 40, status: 'refunded' },
  { category: 'books', amount: 15, status: 'paid' }
]), { books: 40 });`,
      },
      {
        name: 'Handles multiple categories cleanly',
        code: `assertEqual(summarizeSpend([
  { category: 'cloud', amount: 100, status: 'paid' },
  { category: 'course', amount: 50, status: 'paid' }
]), { cloud: 100, course: 50 });`,
      },
      {
        name: 'Returns empty object for empty list',
        code: `assertEqual(summarizeSpend([]), {});`,
      },
    ],
  },
  {
    id: 'js-blank',
    language: 'javascript',
    title: 'Blank JavaScript Scratchpad',
    description: 'Write and execute JavaScript with console output and custom test assertions.',
    code: `function greet(name) {
  return \`Hello, \${name}!\`;
}

console.log(greet('Command Center'));`,
    tests: [
      {
        name: 'greet() returns greeting string',
        code: `assertEqual(greet('World'), 'Hello, World!');`,
      },
    ],
  },

  // ---- Python ----
  {
    id: 'py-topk',
    language: 'python',
    title: 'Word Frequency & Top-K Counter',
    description:
      'Implement top_k_words(text, k) returning the top k lowercase words sorted by frequency descending (ties alphabetically).',
    code: `from collections import Counter
import re

def top_k_words(text, k):
    words = re.findall(r"[a-z0-9]+", text.lower())
    counts = Counter(words)
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return [word for word, _ in ranked[:k]]

sample = "React and TypeScript power modern web apps. TypeScript makes React safer!"
print("Top 2 words:", top_k_words(sample, 2))`,
    tests: [
      {
        name: 'Finds top 2 most frequent words',
        code: `assert top_k_words("React TypeScript React web TypeScript React", 2) == ["react", "typescript"]`,
      },
      {
        name: 'Breaks frequency ties alphabetically',
        code: `assert top_k_words("beta alpha gamma", 2) == ["alpha", "beta"]`,
      },
      {
        name: 'Handles punctuation and mixed case',
        code: `assert top_k_words("Code, code! CODE.", 1) == ["code"]`,
      },
    ],
  },
  {
    id: 'py-anagram',
    language: 'python',
    title: 'Palindrome & Anagram Validator',
    description:
      'Implement is_anagram(a, b) ignoring spaces and letter case, returning True if both strings share identical character counts.',
    code: `from collections import Counter

def is_anagram(a, b):
    clean_a = a.replace(" ", "").lower()
    clean_b = b.replace(" ", "").lower()
    return Counter(clean_a) == Counter(clean_b)

print("listen vs silent ->", is_anagram("listen", "silent"))`,
    tests: [
      {
        name: 'Validates standard anagram pair',
        code: `assert is_anagram("listen", "silent") is True`,
      },
      {
        name: 'Ignores spaces and uppercase letters',
        code: `assert is_anagram("Dormitory", "Dirty room") is True`,
      },
      {
        name: 'Rejects non-anagrams',
        code: `assert is_anagram("python", "typhoon") is False`,
      },
    ],
  },
  {
    id: 'py-blank',
    language: 'python',
    title: 'Blank Python 3 Scratchpad',
    description: 'Run Python 3 standard library code directly in your browser via WebAssembly.',
    code: `def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print("5! =", factorial(5))`,
    tests: [
      {
        name: 'Computes factorial(5) == 120',
        code: `assert factorial(5) == 120`,
      },
    ],
  },
];
