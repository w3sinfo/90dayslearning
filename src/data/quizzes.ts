import {QuizQuestion, TrackId} from '@/types';

interface TaggedQuestion extends QuizQuestion {
  weeks: number[];
  keywords: string[];
}

const TRACK_QUIZ_BANK: Record<TrackId, TaggedQuestion[]> = {
  'web-dev': [
    {
      id: 'wd-1',
      weeks: [1, 2],
      keywords: ['html', 'semantic', 'seo', 'aria', 'accessibility', 'forms', 'http'],
      question: 'Which HTML5 element best represents self-contained content such as a blog post or news card that could be syndicated independently?',
      options: ['<section>', '<article>', '<aside>', '<div role="main">'],
      correctIndex: 1,
      explanation: '<article> represents an independent, self-contained composition, whereas <section> groups related thematic content inside a document.',
    },
    {
      id: 'wd-2',
      weeks: [1, 2],
      keywords: ['css', 'box', 'flexbox', 'grid', 'responsive', 'layout', 'tailwind'],
      question: 'In CSS, what does setting `box-sizing: border-box` change compared to the default `content-box`?',
      options: [
        'Margins are included inside the declared width and height',
        'Padding and border are included within the element’s declared width and height',
        'Flex children stop shrinking below their min-content size',
        'Grid tracks automatically wrap onto new rows',
      ],
      correctIndex: 1,
      explanation: 'With border-box, padding and border sit inside the specified width and height rather than expanding the element’s total box size.',
    },
    {
      id: 'wd-3',
      weeks: [1, 2],
      keywords: ['flexbox', 'grid', 'layout', 'alignment', 'responsive'],
      question: 'When should you prefer CSS Grid over Flexbox for a layout section?',
      options: [
        'When aligning a single row of navigation links with variable gaps',
        'When you need simultaneous two-dimensional control over both rows and columns',
        'When centering a single icon inside a button',
        'Whenever using media queries for mobile breakpoints',
      ],
      correctIndex: 1,
      explanation: 'Flexbox excels along one axis (row or column), whereas CSS Grid is designed for coordinated two-dimensional row-and-column placement.',
    },
    {
      id: 'wd-4',
      weeks: [3, 4],
      keywords: ['javascript', 'closures', 'scope', 'arrays', 'map', 'filter', 'reduce', 'dom'],
      question: 'What does a JavaScript closure capture when an inner function is returned from an outer function?',
      options: [
        'Only primitive values copied at the moment of return',
        'A reference to its outer lexical environment variables',
        'Only properties attached to `window` or `globalThis`',
        'A frozen snapshot of the DOM tree',
      ],
      correctIndex: 1,
      explanation: 'A closure retains live references to variables in its outer lexical scope even after the outer function has finished executing.',
    },
    {
      id: 'wd-5',
      weeks: [3, 4],
      keywords: ['dom', 'event', 'delegation', 'localstorage', 'validation', 'browser'],
      question: 'Why is event delegation on a parent container often preferred over attaching click listeners to 100 individual list items?',
      options: [
        'It disables event bubbling automatically',
        'It uses a single listener via event bubbling and works for dynamically added children',
        'It runs event callbacks on a background Web Worker thread',
        'It prevents default form submissions globally',
      ],
      correctIndex: 1,
      explanation: 'Event delegation leverages bubbling so one parent handler inspects `event.target`, reducing memory overhead and handling future items.',
    },
    {
      id: 'wd-6',
      weeks: [4, 5],
      keywords: ['async', 'promise', 'event loop', 'fetch', 'http', 'debounce', 'throttle', 'api'],
      question: 'In the JavaScript event loop, which queue executes first after the current call stack clears?',
      options: [
        'The macrotask queue (e.g., `setTimeout`)',
        'The microtask queue (e.g., resolved `Promise.then` callbacks)',
        'The animation frame callback queue before all promises',
        'Network socket callbacks queued by `setInterval`',
      ],
      correctIndex: 1,
      explanation: 'All pending microtasks (Promise reactions, `queueMicrotask`) drain completely before the browser picks up the next macrotask.',
    },
    {
      id: 'wd-7',
      weeks: [5, 9],
      keywords: ['fetch', 'http', 'rest', 'api', 'status', 'cors', 'promises'],
      question: 'How does `fetch()` behave when the server responds with HTTP status `404 Not Found` or `500 Internal Server Error`?',
      options: [
        'It automatically rejects the returned Promise',
        'It resolves normally with `response.ok === false`',
        'It retries the request three times before throwing',
        'It returns `null` unless `mode: "cors"` is set',
      ],
      correctIndex: 1,
      explanation: '`fetch()` only rejects on network failures or aborted requests; HTTP error statuses resolve with `response.ok` set to `false`.',
    },
    {
      id: 'wd-8',
      weeks: [6, 7],
      keywords: ['react', 'jsx', 'props', 'usestate', 'keys', 'lists', 'state', 'component'],
      question: 'Why should React list items use a stable unique ID as `key` instead of the array index when items can be reordered or deleted?',
      options: [
        'Array indexes cause a syntax error in TypeScript strict mode',
        'Stable keys let React match existing DOM/component state to the right item across renders',
        'Keys automatically memoize child props without `React.memo`',
        'Using IDs disables the Virtual DOM diffing pass',
      ],
      correctIndex: 1,
      explanation: 'Index keys shift when items are inserted or removed, causing React to associate old local component state with the wrong element.',
    },
    {
      id: 'wd-9',
      weeks: [7, 8],
      keywords: ['useeffect', 'hooks', 'context', 'zod', 'typescript', 'generics', 'routing'],
      question: 'What is the purpose of returning a cleanup function from React’s `useEffect` hook?',
      options: [
        'To reset all `useState` variables back to initial defaults on every render',
        'To cancel subscriptions, timers, or listeners before the next effect run or unmount',
        'To force synchronous layout painting before commit',
        'To serialize component state into `localStorage`',
      ],
      correctIndex: 1,
      explanation: 'Cleanup functions prevent memory leaks and stale callbacks by tearing down listeners, timers, or AbortControllers.',
    },
    {
      id: 'wd-10',
      weeks: [8, 9, 10],
      keywords: ['typescript', 'express', 'rest', 'middleware', 'zod', 'validation', 'node'],
      question: 'Why do production Express APIs validate `req.body` at runtime with Zod even when the project uses TypeScript?',
      options: [
        'TypeScript interfaces are erased at compile time and cannot check untrusted incoming JSON',
        'Zod converts Express routes into GraphQL resolvers automatically',
        'TypeScript types only run in the browser, not in Node.js',
        'Zod bypasses CORS preflight checks safely',
      ],
      correctIndex: 0,
      explanation: 'TypeScript provides static compile-time safety, while runtime schemas like Zod validate untrusted external payloads at execution time.',
    },
    {
      id: 'wd-11',
      weeks: [10, 11],
      keywords: ['auth', 'jwt', 'oauth', 'rbac', 'owasp', 'xss', 'csrf', 'firestore', 'sql'],
      question: 'Which vulnerability allows an attacker to execute arbitrary JavaScript inside another user’s browser session via unsanitized input?',
      options: [
        'Cross-Site Scripting (XSS)',
        'Server-Side Request Forgery (SSRF)',
        'Insecure Direct Object Reference (IDOR)',
        'DNS Cache Poisoning',
      ],
      correctIndex: 0,
      explanation: 'XSS occurs when untrusted input is rendered into the DOM without proper escaping or sanitization, letting attacker scripts execute.',
    },
    {
      id: 'wd-12',
      weeks: [11, 12, 13],
      keywords: ['testing', 'vitest', 'core web vitals', 'docker', 'ci/cd', 'caching', 'capstone', 'system design'],
      question: 'Which Core Web Vital specifically measures visual stability and unexpected layout jumps while a page loads?',
      options: [
        'Largest Contentful Paint (LCP)',
        'Interaction to Next Paint (INP)',
        'Cumulative Layout Shift (CLS)',
        'Time to First Byte (TTFB)',
      ],
      correctIndex: 2,
      explanation: 'CLS quantifies unexpected layout movement of visible elements during page load; reserving space for images/fonts keeps CLS low.',
    },
    {
      id: 'wd-13',
      weeks: [9, 10, 12, 13],
      keywords: ['docker', 'deployment', 'database', 'indexes', 'interview', 'capstone', 'ci/cd'],
      question: 'What is the primary benefit of a multi-stage `Dockerfile` in a Node/TypeScript web application?',
      options: [
        'It automatically provisions a cloud SQL database during build',
        'It separates build tools from the final runtime image to shrink image size and attack surface',
        'It eliminates the need for environment variables in production',
        'It runs end-to-end Playwright tests on every HTTP request',
      ],
      correctIndex: 1,
      explanation: 'Multi-stage builds compile assets in a builder stage and copy only production artifacts into a slim final image.',
    },
  ],

  'data-analytics': [
    {
      id: 'da-1',
      weeks: [1, 2],
      keywords: ['excel', 'kpi', 'sumifs', 'xlookup', 'vlookup', 'pivot', 'power query'],
      question: 'Why is `XLOOKUP` generally preferred over classic `VLOOKUP` in modern spreadsheet modeling?',
      options: [
        'XLOOKUP works only on sorted numerical columns',
        'XLOOKUP can search both left and right, defaults to exact match, and handles missing values cleanly',
        'XLOOKUP bypasses recalculation when source sheets change',
        'XLOOKUP converts CSV files directly into SQL tables',
      ],
      correctIndex: 1,
      explanation: 'Unlike VLOOKUP, XLOOKUP isn’t constrained to the leftmost column, defaults to exact matching, and supports built-in `if_not_found`.',
    },
    {
      id: 'da-2',
      weeks: [1, 2],
      keywords: ['pivot', 'power query', 'etl', 'slicers', 'dashboard', 'excel'],
      question: 'Which Excel tool records repeatable cleaning steps (splitting columns, unpivoting, type casting) so new monthly files refresh in one click?',
      options: ['Goal Seek', 'Power Query', 'Conditional Formatting', 'Data Validation'],
      correctIndex: 1,
      explanation: 'Power Query creates an M-language transformation pipeline that reapplies repeatable ETL steps whenever source data updates.',
    },
    {
      id: 'da-3',
      weeks: [3],
      keywords: ['statistics', 'mean', 'median', 'outliers', 'p-value', 'a/b test', 'distribution'],
      question: 'When analyzing skewed salary or order-value data with extreme outliers, which metric best represents the "typical" observation?',
      options: ['Arithmetic Mean', 'Median', 'Range', 'Variance'],
      correctIndex: 1,
      explanation: 'The median is robust against extreme high or low outliers, whereas the mean is pulled sharply toward the skewed tail.',
    },
    {
      id: 'da-4',
      weeks: [3, 10],
      keywords: ['p-value', 'hypothesis', 'confidence', 'a/b', 'significance', 'statistics'],
      question: 'In an A/B test with significance level α = 0.05, what does a p-value of 0.012 indicate?',
      options: [
        'There is a 98.8% chance the null hypothesis is permanently true',
        'If there were truly no difference, observing a result this extreme would happen only 1.2% of the time—statistically significant',
        'The conversion rate increased by exactly 1.2 percentage points',
        'Sample size is too small to continue the test',
      ],
      correctIndex: 1,
      explanation: 'Since p = 0.012 < 0.05, we reject the null hypothesis under the chosen threshold (though practical effect size still matters).',
    },
    {
      id: 'da-5',
      weeks: [4, 5],
      keywords: ['sql', 'join', 'group by', 'having', 'where', 'subqueries'],
      question: 'What is the key difference between `WHERE` and `HAVING` in a SQL `SELECT` query?',
      options: [
        '`WHERE` filters individual rows before grouping; `HAVING` filters grouped rows after `GROUP BY`',
        '`HAVING` runs before `FROM` and `JOIN`',
        '`WHERE` can filter aggregate functions like `SUM(sales) > 1000` directly',
        'They are identical aliases in PostgreSQL and MySQL',
      ],
      correctIndex: 0,
      explanation: '`WHERE` filters raw rows before aggregation, while `HAVING` evaluates conditions on aggregated groups created by `GROUP BY`.',
    },
    {
      id: 'da-6',
      weeks: [5, 13],
      keywords: ['sql', 'window', 'cte', 'row_number', 'rank', 'lag', 'lead', 'cohort'],
      question: 'How does `ROW_NUMBER()` differ from `DENSE_RANK()` when two rows tie on the ordering column?',
      options: [
        '`ROW_NUMBER()` assigns unique sequential integers anyway; `DENSE_RANK()` assigns the same rank without skipping the next number',
        '`DENSE_RANK()` skips rank numbers after ties while `ROW_NUMBER()` repeats them',
        '`ROW_NUMBER()` requires a `GROUP BY` clause',
        'Both produce identical output whenever `PARTITION BY` is omitted',
      ],
      correctIndex: 0,
      explanation: 'For tied values `[100, 100, 90]`, `ROW_NUMBER()` produces `1, 2, 3`, `RANK()` gives `1, 1, 3`, and `DENSE_RANK()` gives `1, 1, 2`.',
    },
    {
      id: 'da-7',
      weeks: [6, 7],
      keywords: ['python', 'pandas', 'dataframe', 'numpy', 'missing', 'merge', 'groupby'],
      question: 'In Pandas, what is the difference between `df.loc[]` and `df.iloc[]`?',
      options: [
        '`loc` is label-based indexing; `iloc` is integer-position-based indexing',
        '`iloc` modifies the DataFrame in place while `loc` always copies',
        '`loc` only selects columns and `iloc` only selects rows',
        '`iloc` supports boolean masks whereas `loc` does not',
      ],
      correctIndex: 0,
      explanation: '`loc` selects using row/column labels (and includes end slice labels), while `iloc` uses zero-based integer positions.',
    },
    {
      id: 'da-8',
      weeks: [8, 9],
      keywords: ['eda', 'matplotlib', 'seaborn', 'plotly', 'power bi', 'dax', 'star schema'],
      question: 'Why does Power BI perform best with a Star Schema (Fact + Dimension tables) instead of one giant flat table?',
      options: [
        'Star schemas reduce cardinality duplication, clarify filter direction, and make DAX measures faster and predictable',
        'Power BI refuses to load CSV files without at least 4 tables',
        'Flat tables cannot display bar charts or slicers',
        'Star schemas automatically encrypt PII columns',
      ],
      correctIndex: 0,
      explanation: 'Separating numeric events (Fact) from descriptive attributes (Dimensions) avoids ambiguous relationships and improves compression.',
    },
    {
      id: 'da-9',
      weeks: [9, 10],
      keywords: ['dax', 'calculate', 'tableau', 'churn', 'cac', 'ltv', 'saas', 'metrics'],
      question: 'In SaaS product analytics, what does `LTV : CAC` measure?',
      options: [
        'Average daily active users divided by monthly active users',
        'Lifetime gross profit earned from a customer compared to the cost of acquiring that customer',
        'The percentage of queries cached in a BI dashboard',
        'Monthly server infrastructure spend per API call',
      ],
      correctIndex: 1,
      explanation: 'Lifetime Value to Customer Acquisition Cost evaluates unit economics; healthy SaaS businesses typically aim for LTV:CAC >= 3:1.',
    },
    {
      id: 'da-10',
      weeks: [11, 12, 13],
      keywords: ['api', 'ga4', 'funnel', 'time-series', 'case study', 'capstone', 'interview'],
      question: 'When analyzing time-series retail revenue across multiple years, why is decomposition into trend, seasonality, and residual helpful?',
      options: [
        'It removes all null rows automatically',
        'It separates recurring holiday spikes from underlying long-term growth so decisions aren’t misled by seasonal swings',
        'It converts categorical text columns into one-hot vectors',
        'It guarantees 100% forecast accuracy for future quarters',
      ],
      correctIndex: 1,
      explanation: 'Separating seasonal patterns from the baseline trend prevents mistaking predictable seasonal dips or peaks for structural growth changes.',
    },
  ],

  'machine-learning': [
    {
      id: 'ml-1',
      weeks: [1, 2, 3],
      keywords: ['supervised', 'leakage', 'train-test', 'scaling', 'imputation', 'gradient descent'],
      question: 'Why must feature scaling (`StandardScaler`) and imputation parameters be fit ONLY on the training set before transforming validation/test sets?',
      options: [
        'Test sets typically have different column names',
        'Fitting on the full dataset leaks test distribution statistics into training, causing overly optimistic evaluation',
        'Scikit-learn throws a runtime exception if `fit_transform` is called twice',
        'Scaling test data is mathematically undefined without training labels',
      ],
      correctIndex: 1,
      explanation: 'Using statistics from test rows during preprocessing causes data leakage and inflates validation metrics unrealistically.',
    },
    {
      id: 'ml-2',
      weeks: [3],
      keywords: ['regression', 'ridge', 'lasso', 'regularization', 'bias-variance', 'rmse'],
      question: 'How does L1 regularization (Lasso) behave differently from L2 regularization (Ridge) when features are redundant?',
      options: [
        'Lasso can shrink irrelevant feature coefficients all the way to exactly zero, performing feature selection',
        'Ridge always forces every weight to zero',
        'Lasso increases model variance compared to unregularized OLS',
        'Ridge cannot be used with continuous target variables',
      ],
      correctIndex: 0,
      explanation: 'The L1 penalty geometry encourages sparse solutions where uninformative coefficients become exact zeros, unlike L2 which shrinks weights smoothly.',
    },
    {
      id: 'ml-3',
      weeks: [4],
      keywords: ['classification', 'precision', 'recall', 'f1', 'roc-auc', 'imbalance', 'logistic'],
      question: 'In medical screening or fraud detection where missing a positive case is very costly and positives are rare (1%), which metric is most informative?',
      options: ['Raw Accuracy', 'Precision-Recall curve & Recall/F1-score', 'R-Squared', 'Mean Squared Error'],
      correctIndex: 1,
      explanation: 'A trivial model predicting all negatives achieves 99% accuracy on 1% positives; Recall, Precision, and PR-AUC expose true detection quality.',
    },
    {
      id: 'ml-4',
      weeks: [5],
      keywords: ['tree', 'random forest', 'xgboost', 'gradient boosting', 'smote', 'tuning'],
      question: 'What is the core difference between Bagging (Random Forest) and Boosting (XGBoost/LightGBM)?',
      options: [
        'Random Forest trains independent trees in parallel to reduce variance; Boosting trains trees sequentially to correct prior residual errors',
        'Boosting requires normalized inputs while Random Forest does not',
        'Random Forest only works for regression while Boosting is classification-only',
        'Boosting never overfits even with thousands of deep trees',
      ],
      correctIndex: 0,
      explanation: 'Bagging averages parallel bootstrapped trees to cut variance, whereas boosting builds additive trees sequentially focusing on remaining errors.',
    },
    {
      id: 'ml-5',
      weeks: [6, 7],
      keywords: ['k-means', 'pca', 'clustering', 'pipeline', 'shap', 'streamlit'],
      question: 'Before applying Principal Component Analysis (PCA) to features measured on vastly different scales (e.g., age vs annual income), what step is essential?',
      options: [
        'One-hot encode the target column',
        'Standardize features so high-magnitude units do not dominate principal components',
        'Apply SMOTE oversampling to unlabeled rows',
        'Sort rows chronologically',
      ],
      correctIndex: 1,
      explanation: 'PCA maximizes variance; without scaling, features with larger raw numerical units artificially dominate the first principal components.',
    },
    {
      id: 'ml-6',
      weeks: [8, 9],
      keywords: ['neural', 'backpropagation', 'adam', 'dropout', 'cnn', 'transfer learning', 'resnet'],
      question: 'What problem do residual skip connections (`x + F(x)`) in ResNet architectures solve in deep neural networks?',
      options: [
        'They eliminate the need for activation functions',
        'They ease vanishing gradients so very deep networks train reliably',
        'They replace convolutional kernels with k-means centroids',
        'They guarantee zero training loss in a single epoch',
      ],
      correctIndex: 1,
      explanation: 'Identity skip pathways let gradients flow directly backward across layers without decaying exponentially.',
    },
    {
      id: 'ml-7',
      weeks: [10, 11],
      keywords: ['nlp', 'tf-idf', 'embeddings', 'transformers', 'attention', 'rag', 'llm'],
      question: 'In a Retrieval-Augmented Generation (RAG) system, what is the primary purpose of retrieving top-k vector chunks before prompting an LLM?',
      options: [
        'To reduce tokenizer vocabulary size at inference time',
        'To ground the model’s answer in up-to-date or private domain evidence and reduce hallucinations',
        'To fine-tune all transformer attention weights on every user query',
        'To compress images into base64 strings',
      ],
      correctIndex: 1,
      explanation: 'RAG injects relevant external context into the prompt so the LLM answers from grounded source passages rather than relying solely on parametric memory.',
    },
    {
      id: 'ml-8',
      weeks: [12, 13],
      keywords: ['mlops', 'fastapi', 'docker', 'drift', 'monitoring', 'capstone', 'interview'],
      question: 'What does "data drift" (covariate shift) refer to after deploying an ML model into production?',
      options: [
        'The Docker container restarts due to out-of-memory errors',
        'The statistical distribution of live incoming features diverges from the distribution seen during training',
        'Model weights accidentally reset to random initialization',
        'Users switch from JSON to XML payloads',
      ],
      correctIndex: 1,
      explanation: 'Even before ground-truth labels arrive, shifting input feature distributions signal that model accuracy may degrade and retraining should be evaluated.',
    },
  ],

  python: [
    {
      id: 'py-1',
      weeks: [1, 2],
      keywords: ['list', 'tuple', 'set', 'dict', 'comprehension', 'immutability', 'pep8'],
      question: 'Why are Python `tuple` objects valid dictionary keys (when containing hashable items) whereas `list` objects raise `TypeError: unhashable type`?',
      options: [
        'Tuples are immutable so their hash value remains constant over their lifetime',
        'Lists can only store integers and floats',
        'Tuples are stored in CPU L1 cache automatically',
        'Lists do not support indexing with square brackets',
      ],
      correctIndex: 0,
      explanation: 'Hash table keys must never mutate their hash after insertion; because lists are mutable, Python marks them unhashable.',
    },
    {
      id: 'py-2',
      weeks: [3],
      keywords: ['function', 'args', 'kwargs', 'lambda', 'scope', 'closure', 'recursion'],
      question: 'What is a well-known Python pitfall when writing `def add_item(item, bucket=[]):`?',
      options: [
        'Default arguments cannot be lists in Python 3',
        'The mutable default list `[]` is created once at function definition time and shared across calls',
        'It creates a new thread for every invocation',
        'Returning `bucket` causes a recursion limit error',
      ],
      correctIndex: 1,
      explanation: 'Default argument values evaluate once when `def` runs; using `bucket=None` and initializing inside the body avoids shared-state bugs.',
    },
    {
      id: 'py-3',
      weeks: [4, 5],
      keywords: ['file', 'with', 'context manager', 'json', 'exception', 'oop', 'class', 'dataclass'],
      question: 'What advantage does opening a file with `with open(path) as f:` provide over manually calling `open()` and `f.close()`?',
      options: [
        'It reads files 10x faster using Cython',
        'The context manager guarantees `f.close()` runs automatically even if an exception occurs inside the block',
        'It automatically parses JSON into dictionaries',
        'It creates missing parent directories automatically',
      ],
      correctIndex: 1,
      explanation: '`__exit__` executes deterministically on normal exit or exception, preventing leaked file descriptors.',
    },
    {
      id: 'py-4',
      weeks: [6],
      keywords: ['generator', 'yield', 'decorator', 'regex', 'itertools', 'collections'],
      question: 'Why are generator functions using `yield` memory-efficient for streaming multi-gigabyte log files?',
      options: [
        'They compress strings with gzip automatically',
        'They produce one item lazily on demand instead of loading the entire list into RAM',
        'They bypass Python’s Global Interpreter Lock (GIL)',
        'They store lines directly on disk swap space',
      ],
      correctIndex: 1,
      explanation: 'Generators suspend execution at `yield` and resume on `next()`, keeping memory usage O(1) for stream processing.',
    },
    {
      id: 'py-5',
      weeks: [7, 8, 9],
      keywords: ['sqlite', 'sqlalchemy', 'fastapi', 'pydantic', 'flask', 'django', 'api'],
      question: 'Why must database queries always use parameterized placeholders (`cursor.execute("SELECT * FROM users WHERE id = ?", (uid,))`) instead of f-strings?',
      options: [
        'f-strings are deprecated in Python 3.12',
        'Parameterized queries separate SQL code from user-supplied data, preventing SQL injection',
        'Parameterized queries automatically create database indexes',
        'SQLite forbids string literals inside `SELECT` statements',
      ],
      correctIndex: 1,
      explanation: 'Treating parameters strictly as values ensures malicious input cannot alter the SQL command structure.',
    },
    {
      id: 'py-6',
      weeks: [10],
      keywords: ['pytest', 'testing', 'mocking', 'threading', 'multiprocessing', 'asyncio'],
      question: 'In Python, when should you choose `multiprocessing` over `threading` or `asyncio`?',
      options: [
        'When waiting on hundreds of concurrent HTTP network calls',
        'When running CPU-bound heavy numerical computations that would otherwise contend on the GIL',
        'When sharing mutable in-memory dictionaries without serialization',
        'When writing simple unit tests with `pytest`',
      ],
      correctIndex: 1,
      explanation: 'I/O-bound tasks benefit from `asyncio` or `threading`, while CPU-bound workloads bypass the single-process GIL using separate processes.',
    },
    {
      id: 'py-7',
      weeks: [11, 12, 13],
      keywords: ['big-o', 'dsa', 'pandas', 'docker', 'streamlit', 'capstone', 'interview'],
      question: 'What is the average time complexity of checking membership `x in collection` for a Python `set` vs a Python `list` of length `n`?',
      options: [
        'O(1) for `set`, O(n) for `list`',
        'O(log n) for `set`, O(1) for `list`',
        'O(n) for both `set` and `list`',
        'O(1) for both `set` and `list`',
      ],
      correctIndex: 0,
      explanation: 'Sets use hash tables for O(1) average membership lookup, whereas lists perform a linear O(n) scan.',
    },
  ],

  cybersecurity: [
    {
      id: 'cs-1',
      weeks: [1, 2],
      keywords: ['cia', 'linux', 'permissions', 'osi', 'tcp', 'wireshark', 'dns', 'http'],
      question: 'In the CIA security triad, which principle ensures that unauthorized parties cannot read sensitive data in transit or at rest?',
      options: ['Availability', 'Integrity', 'Confidentiality', 'Non-repudiation'],
      correctIndex: 2,
      explanation: 'Confidentiality protects secrecy from unauthorized access; Integrity guards against tampering; Availability ensures authorized access.',
    },
    {
      id: 'cs-2',
      weeks: [2, 4, 7],
      keywords: ['tcp', 'ports', 'wireshark', 'nmap', 'firewall', 'dns', 'arp', 'ids'],
      question: 'During a TCP connection establishment seen in Wireshark, what is the correct three-way handshake sequence?',
      options: ['ACK → SYN → FIN', 'SYN → SYN-ACK → ACK', 'SYN → RST → ACK', 'HELLO → TLS → OK'],
      correctIndex: 1,
      explanation: 'The client sends `SYN`, the server replies `SYN-ACK`, and the client confirms with `ACK` before application data flows.',
    },
    {
      id: 'cs-3',
      weeks: [3],
      keywords: ['cryptography', 'hashing', 'salting', 'tls', 'pki', 'mfa', 'zero trust'],
      question: 'Why should passwords be stored with a unique per-user cryptographic salt and a slow KDF like Argon2 or bcrypt rather than plain SHA-256?',
      options: [
        'Salts + slow KDFs defeat precomputed rainbow tables and slow down brute-force GPU cracking',
        'SHA-256 can be reversed mathematically back to plaintext',
        'Argon2 encrypts passwords so admins can email them back on request',
        'Salting eliminates the need for HTTPS/TLS on login forms',
      ],
      correctIndex: 0,
      explanation: 'Unique salts ensure identical passwords hash differently, and slow memory-hard KDFs make brute-force guessing prohibitively expensive.',
    },
    {
      id: 'cs-4',
      weeks: [5, 6],
      keywords: ['owasp', 'sql injection', 'xss', 'csrf', 'burp', 'hardening', 'privilege'],
      question: 'Which defense specifically mitigates Cross-Site Request Forgery (CSRF) on cookie-authenticated state-changing endpoints?',
      options: [
        'Minifying JavaScript bundles',
        'Anti-CSRF synchronizer tokens combined with `SameSite` cookie attributes',
        'Storing session IDs inside URL query parameters',
        'Disabling HTTP compression',
      ],
      correctIndex: 1,
      explanation: 'Unpredictable per-session CSRF tokens and `SameSite=Lax/Strict` prevent third-party sites from forging authorized state-changing requests.',
    },
    {
      id: 'cs-5',
      weeks: [7, 8, 9],
      keywords: ['phishing', 'spf', 'dkim', 'dmarc', 'soc', 'siem', 'mitre', 'incident'],
      question: 'In the NIST Incident Response lifecycle, what immediately follows "Detection & Analysis" once an active host compromise is confirmed?',
      options: [
        'Passive Footprinting',
        'Containment, Eradication, and Recovery',
        'Penetration Testing Contract Signing',
        'Generating SSL Wildcard Certificates',
      ],
      correctIndex: 1,
      explanation: 'NIST SP 800-61 defines Preparation → Detection & Analysis → Containment, Eradication & Recovery → Post-Incident Activity.',
    },
    {
      id: 'cs-6',
      weeks: [10, 11, 12, 13],
      keywords: ['iam', 'least privilege', 'cloud', 'ctf', 'cvss', 'bug bounty', 'capstone'],
      question: 'What does the Principle of Least Privilege require when designing cloud IAM roles?',
      options: [
        'Granting administrator `*` access temporarily during every deployment',
        'Granting each identity only the exact permissions and resource scope needed for its task',
        'Sharing one root API key across microservices for easier auditing',
        'Allowing public read access on all storage buckets by default',
      ],
      correctIndex: 1,
      explanation: 'Least privilege shrinks the blast radius if credentials or workloads are ever compromised.',
    },
  ],

  'ui-ux': [
    {
      id: 'ux-1',
      weeks: [1, 2, 3],
      keywords: ['ux', 'figma', 'color', 'contrast', 'typography', 'grid', 'personas', 'wireframes'],
      question: 'Under WCAG 2.1 AA accessibility guidelines, what is the minimum contrast ratio required for normal-sized body text against its background?',
      options: ['2.5 : 1', '3.0 : 1', '4.5 : 1', '7.0 : 1'],
      correctIndex: 2,
      explanation: 'WCAG AA mandates at least 4.5:1 contrast for normal text (and 3:1 for large text ≥18pt or bold ≥14pt).',
    },
    {
      id: 'ux-2',
      weeks: [3, 4],
      keywords: ['auto layout', 'figma', 'design system', 'tokens', 'variants', 'components', 'wcag'],
      question: 'What is the main benefit of using semantic design tokens (e.g., `surface-primary`, `text-muted`) instead of raw hex codes across components?',
      options: [
        'It reduces PNG export file sizes',
        'It allows systematic theming (like light/dark mode) and global updates from one source of truth',
        'It disables Figma Auto Layout constraints automatically',
        'It guarantees zero usability bugs during user testing',
      ],
      correctIndex: 1,
      explanation: 'Semantic tokens decouple intent from raw palette values, making dark mode and brand updates maintainable across engineering and design.',
    },
    {
      id: 'ux-3',
      weeks: [5, 6],
      keywords: ['mobile', 'touch', 'material', 'hig', 'prototyping', 'usability', 'testing'],
      question: 'When moderating a usability test with a user, what is the best way to ask follow-up questions?',
      options: [
        'Ask leading questions like "Don’t you agree this blue button is obvious?"',
        'Give realistic tasks and observe silently, asking neutral open prompts like "What did you expect to happen there?"',
        'Walk them step-by-step through every click before they try',
        'Only test with internal designers who built the prototype',
      ],
      correctIndex: 1,
      explanation: 'Non-leading task prompts uncover genuine mental-model mismatches and friction without biasing participant behavior.',
    },
    {
      id: 'ux-4',
      weeks: [7, 8],
      keywords: ['saas', 'dashboard', 'dark mode', 'handoff', 'dev mode', 'microcopy'],
      question: 'When designing dark mode interfaces, why is pure `#000000` background with pure `#FFFFFF` text often avoided for long-form dashboards?',
      options: [
        'Browsers cannot render `#000000` over CSS Grid',
        'Extreme contrast causes halation/eye fatigue and leaves no darker elevation surface below the base canvas',
        'Pure black disables SVG transparency',
        'WCAG prohibits dark mode on desktop web apps',
      ],
      correctIndex: 1,
      explanation: 'Deep slate/navy neutrals (e.g., `#0B1220` with `#E2E8F0` text) reduce eye strain and preserve clear elevation hierarchy.',
    },
    {
      id: 'ux-5',
      weeks: [9, 10, 11, 12, 13],
      keywords: ['case study', 'heuristic', 'redesign', 'portfolio', 'whiteboard', 'capstone'],
      question: 'What makes a UX portfolio case study stand out most to hiring managers?',
      options: [
        'Showing 40 high-res mockups with zero explanation of constraints or user outcomes',
        'Clearly articulating the problem, research evidence, key trade-offs, iterations, and measurable impact',
        'Listing every Figma keyboard shortcut used during the sprint',
        'Hiding failed early wireframe experiments completely',
      ],
      correctIndex: 1,
      explanation: 'Hiring teams evaluate product thinking—how research insights drove design decisions, trade-offs, and validated outcomes.',
    },
  ],

  android: [
    {
      id: 'an-1',
      weeks: [1, 2],
      keywords: ['kotlin', 'null safety', 'sealed', 'compose', 'modifier', 'recomposition', 'state'],
      question: 'In Kotlin, what does the safe-call + Elvis expression `val len = name?.length ?: 0` evaluate to when `name` is `null`?',
      options: ['Throws `NullPointerException`', 'Returns `0` safely without throwing', 'Returns `null`', 'Returns `-1`'],
      correctIndex: 1,
      explanation: '`?.` short-circuits to `null` when the receiver is null, and `?:` provides the fallback `0` on the right side.',
    },
    {
      id: 'an-2',
      weeks: [2, 3, 4],
      keywords: ['compose', 'remember', 'state hoisting', 'lazycolumn', 'navigation', 'lifecycle'],
      question: 'What is "State Hoisting" in Jetpack Compose?',
      options: [
        'Storing UI text inside `AndroidManifest.xml`',
        'Moving state up to a composable’s caller and passing state down + event lambdas up for stateless reusability',
        'Running `LazyColumn` scroll physics on the main thread',
        'Replacing `ViewModel` with static global companion objects',
      ],
      correctIndex: 1,
      explanation: 'State hoisting enforces unidirectional data flow, making child composables easier to test, preview, and reuse.',
    },
    {
      id: 'an-3',
      weeks: [5, 6],
      keywords: ['mvvm', 'viewmodel', 'stateflow', 'coroutines', 'room', 'datastore', 'repository'],
      question: 'Why does `ViewModel` survive configuration changes such as screen rotation on Android while an `Activity` is recreated?',
      options: [
        'ViewModel serializes itself automatically to Room SQLite on every click',
        'ViewModel is retained by the `ViewModelStore` across configuration-triggered Activity recreation until the scope finishes',
        'Compose prevents Activities from rotating',
        'ViewModel runs inside a separate OS background service',
      ],
      correctIndex: 1,
      explanation: '`ViewModelStoreOwner` keeps the ViewModel instance alive across config changes, preventing lost UI state and duplicate network calls.',
    },
    {
      id: 'an-4',
      weeks: [7, 8, 9],
      keywords: ['retrofit', 'coil', 'hilt', 'di', 'workmanager', 'notifications', 'offline'],
      question: 'When should Android apps schedule background sync tasks using `WorkManager` instead of a plain `CoroutineScope`?',
      options: [
        'For animating a button ripple for 200ms',
        'For deferrable, guaranteed background work (such as syncing data when network/battery constraints are met) even after app exit',
        'For rendering `LazyColumn` list items',
        'Only on Android versions below API 21',
      ],
      correctIndex: 1,
      explanation: 'WorkManager persists work across app restarts and device reboots while honoring OS battery/network constraints.',
    },
    {
      id: 'an-5',
      weeks: [10, 11, 12, 13],
      keywords: ['firebase', 'firestore', 'testing', 'r8', 'aab', 'play store', 'capstone', 'interview'],
      question: 'Why does Google Play require Android App Bundles (`.aab`) rather than universal `.apk` uploads for new apps?',
      options: [
        'AABs bypass code signing certificates completely',
        'Play generates device-optimized split APKs (density, ABI, language) so users download smaller binaries',
        'AABs convert Kotlin code automatically into Swift for iOS',
        'APKs cannot run Jetpack Compose UI',
      ],
      correctIndex: 1,
      explanation: 'Play App Signing + `.aab` serves only the resources and native libraries required by each user’s specific device configuration.',
    },
  ],

  dsa: [
    {
      id: 'dsa-1',
      weeks: [1, 2, 3],
      keywords: ['big-o', 'complexity', 'recursion', 'two pointers', 'kadane', 'sliding window', 'hashing'],
      question: 'What is the optimal time and auxiliary space complexity of Kadane’s Algorithm for Maximum Subarray Sum?',
      options: [
        'O(n log n) time, O(n) space',
        'O(n) time, O(1) space',
        'O(n^2) time, O(1) space',
        'O(n) time, O(n) space',
      ],
      correctIndex: 1,
      explanation: 'Kadane’s algorithm tracks the running best subarray ending at the current index in a single pass with constant extra variables.',
    },
    {
      id: 'dsa-2',
      weeks: [3, 4],
      keywords: ['sliding window', 'binary search', 'merge sort', 'quick sort', 'rotated', 'answer space'],
      question: 'When can you apply "Binary Search on Answer Space" (e.g., Koko Eating Bananas / Ship Packages Within D Days)?',
      options: [
        'Whenever the input array is unsorted and has negative numbers',
        'Whenever feasibility `canAchieve(x)` is monotonic across candidate answer values `x`',
        'Only when the array length is a power of 2',
        'Only on doubly linked lists',
      ],
      correctIndex: 1,
      explanation: 'If feasibility transitions monotonically (`false, false, ..., true, true`), binary search finds the minimum valid answer in O(log(range) * checkCost).',
    },
    {
      id: 'dsa-3',
      weeks: [5, 6],
      keywords: ['linked list', 'cycle', 'lru cache', 'stack', 'monotonic', 'queue', 'deque'],
      question: 'Which two data structures combine to implement an `LRU Cache` with O(1) `get` and O(1) `put`?',
      options: [
        'Binary Search Tree + Min-Heap',
        'Hash Map + Doubly Linked List',
        'Two Stacks + Circular Array',
        'Trie + Adjacency Matrix',
      ],
      correctIndex: 1,
      explanation: 'The Hash Map gives O(1) key lookup to nodes, while the Doubly Linked List moves accessed nodes to the front and evicts the tail in O(1).',
    },
    {
      id: 'dsa-4',
      weeks: [7, 8],
      keywords: ['tree', 'bfs', 'dfs', 'bst', 'heap', 'trie', 'lca', 'top-k'],
      question: 'Which traversal of a valid Binary Search Tree (BST) always visits node values in sorted ascending order?',
      options: ['Preorder', 'Inorder (Left → Root → Right)', 'Postorder', 'Level-order BFS'],
      correctIndex: 1,
      explanation: 'Because every left-subtree key is smaller and right-subtree key is larger, Left-Root-Right yields strictly sorted order.',
    },
    {
      id: 'dsa-5',
      weeks: [9, 10],
      keywords: ['graph', 'topological', 'dijkstra', 'union-find', 'mst', 'bfs', 'dfs'],
      question: 'Why does Dijkstra’s shortest-path algorithm fail when a graph contains negative edge weights?',
      options: [
        'It greedily locks in the earliest settled shortest distance assuming subsequent edges can only add non-negative cost',
        'Priority queues cannot store negative integers',
        'Topological sort requires cycles for negative edges',
        'Adjacency lists only allow positive weights',
      ],
      correctIndex: 0,
      explanation: 'Once a node is popped with minimum distance, Dijkstra assumes no future path through unvisited nodes can lower it—which negative weights break (use Bellman-Ford instead).',
    },
    {
      id: 'dsa-6',
      weeks: [11, 12, 13],
      keywords: ['dp', 'dynamic programming', 'knapsack', 'lcs', 'lis', 'greedy', 'intervals', 'mock'],
      question: 'In 0/1 Knapsack bottom-up 1D DP, why must the inner capacity loop iterate backwards (`w` from `W` down to `weight[i]`)?',
      options: [
        'Backwards loops execute faster in CPU branch predictors',
        'Iterating downwards prevents reusing the same item `i` multiple times within the current item transition',
        'Iterating upwards causes integer overflow',
        'It converts 0/1 Knapsack into Dijkstra’s algorithm',
      ],
      correctIndex: 1,
      explanation: 'Reverse capacity traversal reads values from the previous item row `i-1`, whereas forward traversal gives Unbounded Knapsack.',
    },
  ],

  'cloud-devops': [
    {
      id: 'cd-1',
      weeks: [1, 2],
      keywords: ['linux', 'ssh', 'systemd', 'nginx', 'reverse proxy', 'tls', 'dns', 'git'],
      question: 'When configuring SSH authentication on a production Linux server, which setting strengthens security most effectively?',
      options: [
        'Enabling `PermitRootLogin yes` for faster recovery',
        'Using SSH key pairs with `PasswordAuthentication no` and disabling root password login',
        'Changing HTTP port 80 to 8080',
        'Granting `chmod 777` on `~/.ssh/authorized_keys`',
      ],
      correctIndex: 1,
      explanation: 'Disabling password logins and using properly permissioned (`600`/`700`) Ed25519/RSA key pairs blocks credential brute-force attacks.',
    },
    {
      id: 'cd-2',
      weeks: [3, 4],
      keywords: ['docker', 'container', 'vpc', 'iam', 's3', 'ec2', 'rds', 'security groups'],
      question: 'In an AWS VPC architecture, what is the primary difference between a Security Group and a Network ACL (NACL)?',
      options: [
        'Security Groups are stateful at the instance/ENI level; NACLs are stateless at the subnet boundary',
        'NACLs inspect HTTP headers while Security Groups encrypt S3 buckets',
        'Security Groups only support outbound deny rules',
        'They are identical resources with different console tabs',
      ],
      correctIndex: 0,
      explanation: 'Stateful Security Groups automatically permit return traffic for allowed inbound connections, whereas stateless NACLs require explicit rules in both directions.',
    },
    {
      id: 'cd-3',
      weeks: [5, 6, 7],
      keywords: ['alb', 'lambda', 'terraform', 'iac', 'state', 'ci/cd', 'github actions'],
      question: 'Why do teams store Terraform state (`terraform.tfstate`) in a remote backend like S3 with DynamoDB/native locking instead of Git?',
      options: [
        'Git rejects `.json` files larger than 10 KB',
        'State files can contain sensitive resource attributes and require concurrency locking to avoid corrupted parallel applies',
        'Terraform cannot read HCL files if `.tfstate` is in the repository',
        'Local state deletes cloud infrastructure every 24 hours',
      ],
      correctIndex: 1,
      explanation: 'Remote state backends prevent race conditions via state locking, support team collaboration, and keep sensitive state out of source control.',
    },
    {
      id: 'cd-4',
      weeks: [8, 9],
      keywords: ['kubernetes', 'k8s', 'pod', 'deployment', 'ingress', 'helm', 'argocd', 'gitops'],
      question: 'In Kubernetes, how does a `readinessProbe` differ from a `livenessProbe`?',
      options: [
        '`readinessProbe` removes a Pod from Service endpoints until ready; `livenessProbe` restarts a stuck container',
        '`livenessProbe` scales Pod replicas horizontally based on CPU',
        '`readinessProbe` builds the container image before scheduling',
        'Both probes always terminate and delete the entire Deployment',
      ],
      correctIndex: 0,
      explanation: 'Readiness gates incoming Service traffic during warm-up/overload, whereas liveness restarts deadlocked containers.',
    },
    {
      id: 'cd-5',
      weeks: [10, 11, 12, 13],
      keywords: ['prometheus', 'grafana', 'sli', 'slo', 'devsecops', 'trivy', 'vault', 'sre', 'capstone'],
      question: 'In Site Reliability Engineering (SRE), how do SLIs, SLOs, and Error Budgets relate?',
      options: [
        'Error Budget = `100% - SLO target`, defining how much unreliability is acceptable before prioritizing stability over feature launches',
        'SLOs are legally binding contracts with financial refunds while SLIs are marketing slogans',
        'Error Budgets double whenever Prometheus alerts fire',
        'SLIs are only measured manually once per year',
      ],
      correctIndex: 0,
      explanation: 'An SLI measures a metric (e.g., 99.9% successful requests), the SLO sets the target, and the remaining 0.1% forms the error budget.',
    },
  ],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9+]+/)
    .filter((w) => w.length >= 2);
}

export function getDailyQuizQuestions(
  trackId: TrackId,
  dayNumber: number,
  week: number,
  topic: string,
): QuizQuestion[] {
  const pool = TRACK_QUIZ_BANK[trackId] ?? TRACK_QUIZ_BANK['web-dev'];
  const topicWords = tokenize(topic);

  const scored = pool.map((q, index) => {
    let score = 0;
    if (q.weeks.includes(week)) score += 6;
    const minDist = Math.min(...q.weeks.map((w) => Math.abs(w - week)));
    score += Math.max(0, 3 - minDist);

    const qTextLower = q.question.toLowerCase();
    for (const kw of q.keywords) {
      if (topic.toLowerCase().includes(kw)) score += 5;
      else if (topicWords.some((tw) => kw.includes(tw) || tw.includes(kw))) score += 3;
    }
    for (const tw of topicWords) {
      if (qTextLower.includes(tw)) score += 1;
    }

    // Deterministic day-based tie-breaker rotation so adjacent days vary nicely
    const rotationTie = ((index * 7 + dayNumber * 13) % pool.length) * 0.01;
    return {q, score: score + rotationTie};
  });

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, Math.min(5, scored.length)).map(({q}) => ({
    id: `${q.id}-d${dayNumber}`,
    question: q.question,
    options: q.options,
    correctIndex: q.correctIndex,
    explanation: q.explanation,
  }));
}

export function calculateQuizXp(scorePct: number): number {
  if (scorePct >= 80) return 40;
  if (scorePct >= 60) return 25;
  if (scorePct > 0) return 10;
  return 5;
}
