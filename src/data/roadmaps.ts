import {RoadmapDay, TrackId} from '@/types';

interface WeekPlan {
  goal: string;
  assignment: string;
  project: string;
  days: [string, string, string, string, string];
}

export interface TrackDefinition {
  id: TrackId;
  name: string;
  tagline: string;
  capstone: string;
  weeks: WeekPlan[];
}

export const TRACKS: TrackDefinition[] = [
  {
    id: 'web-dev',
    name: 'Web Development',
    tagline: 'Full-stack TypeScript, React, APIs, Databases & Cloud Deployment',
    capstone: 'Full-Stack E-Commerce / SaaS Platform deployed with CI/CD',
    weeks: [
      {goal: 'Master Semantic HTML & Accessibility', assignment: 'Build an accessible personal resume page', project: 'Project: Personal Portfolio Skeleton', days: ['Web Architecture, HTTP & Git Setup', 'HTML5 Semantic Structure & SEO Tags', 'Forms, Inputs & Native Validation', 'Tables, Media & ARIA Accessibility', 'CSS Box Model & Modern Selectors']},
      {goal: 'Build Responsive Layouts with Modern CSS', assignment: 'Clone a SaaS landing page layout', project: 'Project: Responsive Agency Landing Page', days: ['Typography, Color Systems & Variables', 'Flexbox Mastery & Alignment', 'CSS Grid & Complex Layouts', 'Responsive Breakpoints & Mobile-First', 'Transitions, Keyframes & Tailwind CSS']},
      {goal: 'JavaScript Core & Functional Patterns', assignment: 'Solve 15 JS array & object drills', project: 'Project: Interactive Expense Calculator', days: ['Variables, Scope, Closures & Types', 'Functions, Callbacks & Higher-Order Fn', 'Arrays: map, filter, reduce', 'Objects, Destructuring & Spread', 'ES6 Modules & Error Handling']},
      {goal: 'DOM Manipulation & Browser Storage', assignment: 'Create dynamic form validation', project: 'Project: Persistent Task Manager', days: ['DOM Selection & Traversal', 'Event Delegation & Keyboard Shortcuts', 'Form State & Custom Validation', 'LocalStorage & JSON Serialization', 'Browser DevTools & Performance']},
      {goal: 'Asynchronous JS & REST APIs', assignment: 'Fetch & render paginated API data', project: 'Project: Live Weather & Forecast App', days: ['Event Loop & Callbacks', 'Promises & Promise.all', 'Async/Await & Try/Catch', 'Fetch API & HTTP Status Codes', 'Debouncing, Throttling & Caching']},
      {goal: 'React Fundamentals & State', assignment: 'Build reusable form & card components', project: 'Project: Interactive Quiz App in React', days: ['Vite Setup & JSX Mental Model', 'Props, Composition & Children', 'useState & Controlled Inputs', 'Lists, Keys & Conditional UI', 'Component Architecture & Lifting State']},
      {goal: 'React Hooks & Routing', assignment: 'Implement multi-page dashboard routing', project: 'Project: Movie Explorer with Search & Filters', days: ['useEffect & Cleanup Functions', 'Custom Hooks for Data Fetching', 'Context API & Global State', 'Client-Side Navigation & Layouts', 'React Hook Form & Zod Validation']},
      {goal: 'TypeScript & Full-Stack SSR Patterns', assignment: 'Type-safe API client & shared schemas', project: 'Project: Tech Blog with Markdown', days: ['TypeScript Interfaces, Generics & Unions', 'Type-Safe State & Reducers', 'Dynamic Routes & SEO Metadata', 'Optimistic UI & Caching', 'Loading Skeletons & Error Boundaries']},
      {goal: 'Backend APIs with Node & Express', assignment: 'Design REST endpoints with automated tests', project: 'Project: RESTful Notes & Bookmarks API', days: ['REST Principles & API Versioning', 'Middleware, Rate Limiting & CORS', 'Request Validation with Zod', 'Structured Logging & Error Handlers', 'Integration Testing API Endpoints']},
      {goal: 'Databases & Authentication', assignment: 'Implement protected routes & user sessions', project: 'Project: Auth-Protected SaaS Starter', days: ['SQL vs NoSQL Data Modeling', 'Firestore / Postgres Queries & Indexes', 'JWT, OAuth & Session Security', 'Role-Based Access Control', 'File Uploads & Cloud Storage']},
      {goal: 'Testing, Security & Optimization', assignment: 'Run Lighthouse & fix Core Web Vitals', project: 'Project: Full-Stack Habit Tracker', days: ['OWASP Top 10: XSS, CSRF & Injection', 'Unit Testing with Vitest', 'E2E Flows & Accessibility Audits', 'Core Web Vitals & Image Optimization', 'Caching & Revalidation Strategies']},
      {goal: 'DevOps, Docker & CI/CD', assignment: 'Containerize app & configure GitHub Actions', project: 'Project: Production CI/CD Pipeline', days: ['Dockerfiles & Multi-Stage Builds', 'Environment Management & Secrets', 'GitHub Actions Lint & Test Pipeline', 'Deploying to Cloud & Custom Domains', 'Monitoring & Error Analytics']},
      {goal: 'Capstone Launch & Interview Prep', assignment: 'Complete 2 mock frontend/backend interviews', project: 'Capstone: Full-Stack SaaS Product', days: ['Capstone Architecture & Core Build', 'Capstone Polish & End-to-End QA', 'Resume, GitHub README & Demo Video', 'Frontend & React Interview Prep', 'System Design & Final Launch']},
    ],
  },
  {
    id: 'data-analytics',
    name: 'Data Analytics',
    tagline: 'Excel, SQL, Python Pandas, Statistics, Power BI & Storytelling',
    capstone: 'End-to-End Business Intelligence & Revenue Analytics Case Study',
    weeks: [
      {goal: 'Master Spreadsheet Modeling & Cleaning', assignment: 'Clean 5,000-row messy sales CSV', project: 'Project: Sales Cleaning Workbook', days: ['Analytics Lifecycle & Business KPIs', 'Excel Formatting & Data Types', 'SUMIFS, COUNTIFS & Logical Formulas', 'XLOOKUP, VLOOKUP & INDEX-MATCH', 'Removing Duplicates & Text Functions']},
      {goal: 'Excel Dashboards & Power Query', assignment: 'Automate monthly report refresh', project: 'Project: Interactive Executive Excel Dashboard', days: ['Pivot Tables & Calculated Fields', 'Slicers, Timelines & Dynamic Charts', 'Power Query ETL Basics', 'Data Validation & Conditional Formatting', 'Dashboard Layout & Color Hierarchy']},
      {goal: 'Statistics & Hypothesis Testing', assignment: 'Run A/B test significance calculation', project: 'Project: Statistical Summary Report', days: ['Mean, Median, Variance & Outliers', 'Probability & Conditional Rules', 'Normal Distribution & Z-Scores', 'Confidence Intervals & p-Values', 'Correlation vs Causation & Regression']},
      {goal: 'SQL Foundations & Filtering', assignment: 'Complete 25 SELECT/JOIN challenges', project: 'Project: University Database Queries', days: ['Relational Schemas & Primary Keys', 'SELECT, WHERE, ORDER BY & LIMIT', 'GROUP BY, HAVING & Aggregations', 'INNER, LEFT & RIGHT JOINs', 'Subqueries & Derived Tables']},
      {goal: 'Advanced SQL for Business Analysis', assignment: 'Compute cohort retention in SQL', project: 'Project: E-Commerce Funnel & Cohort Analysis', days: ['CTEs (WITH Clauses) & Readability', 'Window Functions: ROW_NUMBER & RANK', 'Running Totals, LAG & LEAD', 'Date Math & String Cleaning in SQL', 'Query Optimization & Indexing']},
      {goal: 'Python Foundations for Analysts', assignment: 'Automate CSV summary script', project: 'Project: Automated Expense Parser', days: ['Python Syntax, Loops & Functions', 'Lists, Dictionaries & Comprehensions', 'NumPy Arrays & Vectorized Math', 'Working with CSV & JSON Files', 'Virtual Environments & Jupyter']},
      {goal: 'Data Wrangling with Pandas', assignment: 'Handle missing values & merge 3 datasets', project: 'Project: Catalog Cleaning & Prep', days: ['Pandas Series & DataFrames', 'Handling Missing Data & Type Casting', 'Filtering, Sorting & GroupBy', 'Merging, Joining & Concatenating', 'Datetime Indexing & Apply/Lambda']},
      {goal: 'Exploratory Data Analysis & Visualization', assignment: 'Create 6 insight-driven charts', project: 'Project: Visual EDA Report on Retail Data', days: ['EDA Framework & Hypothesis Framing', 'Matplotlib Customization & Subplots', 'Seaborn Statistical Plots', 'Plotly Interactive Charts', 'Data Storytelling & Annotation']},
      {goal: 'Power BI Modeling & DAX', assignment: 'Write 10 DAX time-intelligence measures', project: 'Project: Power BI Sales & Profit Dashboard', days: ['Star Schema & Fact/Dimension Tables', 'Power Query Transformations', 'DAX Basics: CALCULATE & FILTER', 'YTD, MoM & Rolling Measures', 'Interactive Tooltips & Publishing']},
      {goal: 'Tableau & Product Metrics', assignment: 'Build cohort & churn storyboards', project: 'Project: Tableau HR Attrition Dashboard', days: ['Tableau Workspace & Marks Card', 'Calculated Fields & Parameters', 'LOD Expressions Overview', 'SaaS Metrics: CAC, LTV & Churn', 'A/B Testing & Funnel Metrics']},
      {goal: 'Web Scraping, APIs & GA4', assignment: 'Extract public API data into Pandas', project: 'Project: Customer Churn Deep-Dive', days: ['Fetching JSON APIs with Requests', 'Web Scraping Tables Safely', 'Google Analytics 4 Events & Funnels', 'Time-Series Decomposition Basics', 'Predictive Analytics Intro for Analysts']},
      {goal: 'Portfolio Case Studies & GitHub', assignment: 'Publish 2 structured GitHub case studies', project: 'Project: GitHub Analytics Portfolio', days: ['Framing Business Problems Clearly', 'Writing Executive Summaries', 'Documenting SQL + Python Notebooks', 'Kaggle Dataset Walkthrough', 'Analyst Resume & LinkedIn Polish']},
      {goal: 'Capstone & Analyst Interviews', assignment: 'Complete SQL + Case Study mock interviews', project: 'Capstone: End-to-End BI Case Study', days: ['Capstone Dataset Selection & ETL', 'Capstone Modeling & Insights', 'Capstone Dashboard & Deck', 'SQL & Case Interview Practice', 'Final Presentation & Publish']},
    ],
  },
  {
    id: 'machine-learning',
    name: 'Machine Learning',
    tagline: 'Math, Scikit-Learn, Feature Engineering, Deep Learning & MLOps',
    capstone: 'Deployed End-to-End ML / RAG Prediction Service with FastAPI',
    weeks: [
      {goal: 'ML Workflow & Numerical Python', assignment: 'Vectorize matrix ops in NumPy', project: 'Project: Vectorized Data Pipeline Notebook', days: ['Supervised vs Unsupervised ML', 'Python & Google Colab Workflow', 'NumPy Broadcasting & Linear Algebra', 'Pandas Preprocessing Pipelines', 'Git & Reproducible Notebooks']},
      {goal: 'Math Foundations & EDA', assignment: 'Implement gradient descent from scratch', project: 'Project: Housing Dataset EDA', days: ['Derivatives & Gradient Descent', 'Probability, Bayes & Distributions', 'Outlier Detection & Visualization', 'Handling Missing Values & Imputation', 'Encoding & Feature Scaling']},
      {goal: 'Regression & Regularization', assignment: 'Compare OLS, Ridge & Lasso models', project: 'Project: House Price Predictor', days: ['Train-Test Split & Data Leakage', 'Linear Regression & Assumptions', 'MAE, RMSE & R-Squared Metrics', 'Polynomial Features & Ridge/Lasso', 'Cross-Validation & Bias-Variance']},
      {goal: 'Classification Algorithms', assignment: 'Plot ROC-AUC & tune decision thresholds', project: 'Project: Spam & Fraud Classifier', days: ['Logistic Regression & Sigmoid', 'K-Nearest Neighbors & Distance', 'Naive Bayes Classifiers', 'Support Vector Machines & Kernels', 'Precision, Recall, F1 & ROC-AUC']},
      {goal: 'Tree Ensembles & Tuning', assignment: 'Run RandomizedSearchCV on XGBoost', project: 'Project: Loan Default Risk Predictor', days: ['Decision Trees & Gini/Entropy', 'Bagging & Random Forests', 'Gradient Boosting & XGBoost/LightGBM', 'Hyperparameter Tuning Strategies', 'SMOTE & Class Imbalance Handling']},
      {goal: 'Unsupervised Learning & Recommenders', assignment: 'Determine optimal K with Elbow & Silhouette', project: 'Project: Customer Segmentation Engine', days: ['K-Means Clustering', 'DBSCAN & Hierarchical Clustering', 'PCA & Dimensionality Reduction', 'Anomaly Detection Techniques', 'Collaborative Filtering Basics']},
      {goal: 'Production Scikit-Learn & Streamlit', assignment: 'Wrap preprocessing + model in Pipeline', project: 'Project: Live Streamlit Prediction App', days: ['ColumnTransformer & Sklearn Pipelines', 'Custom Transformers & Serialization', 'Feature Selection & SHAP Explainability', 'Building UI with Streamlit', 'Kaggle Workflow & Experiment Logs']},
      {goal: 'Neural Networks & PyTorch/Keras', assignment: 'Build & train a multi-layer perceptron', project: 'Project: Tabular & Digit Classifier ANN', days: ['Perceptrons, Activations & Loss', 'Backpropagation & Optimizers (Adam)', 'PyTorch / Keras Sequential API', 'Regularization: Dropout & BatchNorm', 'Early Stopping & LR Scheduling']},
      {goal: 'Computer Vision & CNNs', assignment: 'Apply transfer learning on custom images', project: 'Project: Image Classifier with Transfer Learning', days: ['Convolutions, Stride & Pooling', 'CNN Architectures (ResNet, EfficientNet)', 'Data Augmentation Pipelines', 'Fine-Tuning Pretrained Models', 'Evaluating Confusion Matrices']},
      {goal: 'Natural Language Processing', assignment: 'Compare TF-IDF vs Embeddings baseline', project: 'Project: Product Review Sentiment Engine', days: ['Tokenization, Lemmatization & Cleaning', 'Bag-of-Words & TF-IDF', 'Word Embeddings (Word2Vec/GloVe)', 'Sequence Modeling & RNN/LSTM', 'Hugging Face Datasets & Tokenizers']},
      {goal: 'Transformers, LLMs & RAG', assignment: 'Build a vector-indexed Q&A prototype', project: 'Project: Domain Document RAG Assistant', days: ['Self-Attention & Transformer Blocks', 'Using Hugging Face Pipelines', 'Prompt Engineering & Structured Output', 'Embeddings, Vector Stores & RAG', 'Evaluating LLM Hallucinations']},
      {goal: 'MLOps, FastAPI & Cloud Serving', assignment: 'Containerize model inference API', project: 'Project: Dockerized FastAPI Model Service', days: ['Experiment Tracking (MLflow / W&B)', 'Serving Models with FastAPI', 'Dockerizing ML Workloads', 'Model Drift, Monitoring & Ethics', 'Cloud Deployment']},
      {goal: 'Capstone & ML Interview Prep', assignment: 'Complete 2 ML system design mock rounds', project: 'Capstone: Deployed End-to-End ML System', days: ['Capstone Problem & Data Curation', 'Capstone Modeling & Error Analysis', 'Capstone API & Frontend Deployment', 'ML Theory & Coding Interview Prep', 'Final Demo & Portfolio Publish']},
    ],
  },
  {
    id: 'python',
    name: 'Python Programming',
    tagline: 'Core Python, OOP, Automation, Web Backends, Testing & Data Apps',
    capstone: 'Production Inventory / Task Platform with FastAPI + Tests',
    weeks: [
      {goal: 'Python Core Syntax & Strings', assignment: 'Build CLI unit converter & text parser', project: 'Project: Interactive CLI Calculator & Games', days: ['Python Setup, REPL & PEP8', 'Variables, Types & Type Casting', 'Operators & String Slicing/Methods', 'Control Flow: if/elif/else', 'Input Validation & Formatted Output']},
      {goal: 'Loops & Built-in Data Structures', assignment: 'Solve 20 dictionary & list challenges', project: 'Project: Persistent Contact Book', days: ['For/While Loops & Enumerate/Zip', 'Lists & List Comprehensions', 'Tuples & Immutability', 'Sets & Set Operations', 'Dictionaries & Nested Lookups']},
      {goal: 'Functions, Scope & Modules', assignment: 'Structure a multi-file Python package', project: 'Project: Modular Utility CLI', days: ['Defining Functions & Type Hints', '*args, **kwargs & Default Args', 'Lambda, Map, Filter & Closures', 'LEGB Scope & Recursion', 'Modules, Packages, pip & venv']},
      {goal: 'Files, JSON & Error Handling', assignment: 'Parse & aggregate 1,000 CSV records', project: 'Project: CSV Expense Tracker', days: ['Reading & Writing Text/CSV Files', 'Context Managers (with statement)', 'Working with JSON & Configs', 'Try/Except/Finally & Custom Exceptions', 'Logging Module Best Practices']},
      {goal: 'Object-Oriented Programming', assignment: 'Design bank & library class hierarchies', project: 'Project: OOP Quiz & Inventory Engine', days: ['Classes, Instances & __init__', 'Encapsulation & Properties', 'Inheritance & Composition', 'Polymorphism & Abstract Base Classes', 'Dunder Methods & Dataclasses']},
      {goal: 'Advanced Pythonic Patterns', assignment: 'Write timing & retry decorators', project: 'Project: Log File Stream Analyzer', days: ['Iterators & Generators (yield)', 'Decorators & functools.wraps', 'Regular Expressions (re)', 'datetime, pathlib & os Automation', 'itertools & collections']},
      {goal: 'Databases, APIs & Automation', assignment: 'Automate report generation from API', project: 'Project: Job & Price Monitor Script', days: ['SQLite3 & Parameterized Queries', 'SQLAlchemy ORM Basics', 'Consuming REST APIs with httpx/requests', 'Web Scraping with BeautifulSoup', 'Automating Excel & Emails']},
      {goal: 'Web Backends with Flask & FastAPI', assignment: 'Build validated CRUD endpoints', project: 'Project: FastAPI Bookmark Manager', days: ['WSGI vs ASGI Architecture', 'Flask Routing & Jinja Templates', 'FastAPI Path, Query & Pydantic Models', 'CRUD Endpoints & Status Codes', 'Dependency Injection & CORS']},
      {goal: 'Full-Featured Backend with Django', assignment: 'Create admin-managed portal models', project: 'Project: Django Student Portal', days: ['Django Project & App Structure', 'Django Models & Migrations', 'Admin Panel & ORM Queries', 'Forms, Views & Authentication', 'Django REST Framework Intro']},
      {goal: 'Testing, Quality & Concurrency', assignment: 'Achieve 85%+ pytest coverage on API', project: 'Project: Tested Async Scraper API', days: ['Unit Testing with pytest & Fixtures', 'Mocking External API Calls', 'Linting, Ruff, Black & mypy', 'Threading vs Multiprocessing', 'asyncio & Concurrent Fetching']},
      {goal: 'DSA & Problem Solving in Python', assignment: 'Solve 25 LeetCode-style Python problems', project: 'Project: 30 Solved Python DSA Suite', days: ['Time Complexity & Big-O', 'Stacks, Queues & Deques', 'Hash Maps & Two Pointers', 'Trees, Recursion & BFS/DFS', 'Sorting, Searching & Heapq']},
      {goal: 'Data Apps & Cloud Deployment', assignment: 'Deploy live Python web app with Docker', project: 'Project: Streamlit Data Explorer', days: ['NumPy & Pandas Essentials', 'Interactive Data Apps with Streamlit', 'Containerizing Python with Docker', 'Deploying to Cloud PaaS', 'Packaging & pyproject.toml']},
      {goal: 'Capstone & Python Interview Prep', assignment: 'Complete 2 Python technical mock interviews', project: 'Capstone: Full Python API + Dashboard', days: ['Capstone Architecture & Schema', 'Capstone Core Endpoints & Logic', 'Capstone Tests & Documentation', 'Python Internals & Interview Q&A', 'Final Launch & Walkthrough']},
    ],
  },
  {
    id: 'cybersecurity',
    name: 'Cybersecurity',
    tagline: 'Linux, Networking, Web AppSec, Blue Team SOC & Ethical Lab Testing',
    capstone: 'Comprehensive Lab Penetration Test & SOC Remediation Report',
    weeks: [
      {goal: 'Security Mindset & Linux Administration', assignment: 'Configure hardened Linux VM lab', project: 'Project: Hardened Lab Environment Report', days: ['CIA Triad, Threat Actors & Ethics', 'VirtualBox / UTM & Kali Linux Lab', 'Linux Filesystem & Essential CLI', 'Users, Groups, Sudo & Permissions', 'Process Management & System Logs']},
      {goal: 'Networking & Traffic Inspection', assignment: 'Inspect HTTP/DNS handshakes in Wireshark', project: 'Project: Wireshark Packet Analysis Report', days: ['OSI & TCP/IP Models', 'IPv4, Subnets, Ports & Protocols', 'DNS, DHCP, ARP & HTTP/HTTPS', 'Wireshark Filters & Stream Analysis', 'Firewalls, NAT & VPN Fundamentals']},
      {goal: 'Applied Cryptography & IAM', assignment: 'Build file integrity & hash checker', project: 'Project: Python Encryption & Hash Utility', days: ['Symmetric vs Asymmetric Encryption', 'Hashing, Salting & Password Storage', 'Digital Signatures & Integrity', 'PKI, Certificates & TLS Handshake', 'SSO, MFA & Zero Trust Basics']},
      {goal: 'Reconnaissance & Lab Scanning', assignment: 'Map open services on own lab target', project: 'Project: Lab Asset & Service Inventory', days: ['Passive OSINT & Footprinting', 'Nmap Host Discovery & Port Scans', 'Service Enumeration & Banners', 'Vulnerability Scanning Concepts', 'Scope, Rules of Engagement & Cyber Law']},
      {goal: 'Web Application Security (OWASP)', assignment: 'Identify & fix 5 flaws in OWASP Juice Shop', project: 'Project: Web Vulnerability Assessment', days: ['OWASP Top 10 Overview', 'SQL Injection & Parameterized Fixes', 'XSS, CSRF & Content Security Policy', 'Broken Auth & Session Management', 'Intercepting Proxies (Burp Suite)']},
      {goal: 'System & Endpoint Hardening', assignment: 'Audit baseline configuration on Linux host', project: 'Project: Endpoint Hardening Checklist', days: ['Windows & Linux Attack Surfaces', 'Malware Categories & Static Basics', 'Password Policy & Brute-Force Defense', 'Privilege Escalation Mechanics', 'Patch Management & CIS Benchmarks']},
      {goal: 'Network Defense & Wireless Security', assignment: 'Configure UFW/iptables firewall rules', project: 'Project: Network Segmentation Lab', days: ['ARP Spoofing & Sniffing Defenses', 'Wireless Security: WPA2/WPA3', 'DDoS Mitigation & Rate Limiting', 'Phishing Analysis & SPF/DKIM/DMARC', 'IDS/IPS Signatures (Snort/Suricata)']},
      {goal: 'Security Scripting with Bash & Python', assignment: 'Write automated log anomaly parser', project: 'Project: Python Port & Banner Scanner', days: ['Bash Scripting for Sysadmins', 'Automating Log Triage with awk/grep', 'Python Sockets & Concurrency', 'Interacting with Threat Intel APIs', 'Automating Compliance Checks']},
      {goal: 'SOC Operations, SIEM & Incident Response', assignment: 'Investigate simulated brute-force incident', project: 'Project: Mini SOC Incident Timeline', days: ['SOC Tier 1/2 Workflows & SIEM', 'Splunk / Elastic Log Queries', 'Incident Response Lifecycle (NIST)', 'Digital Forensics & Chain of Custody', 'MITRE ATT&CK Mapping']},
      {goal: 'Cloud Security & Governance', assignment: 'Audit sample IAM policy for least privilege', project: 'Project: Cloud Security & DPDP Policy', days: ['Cloud Shared Responsibility Model', 'IAM Least Privilege & Key Rotation', 'Container & API Security Basics', 'ISO 27001, SOC 2 & DPDP Act', 'Risk Assessment & Threat Modeling']},
      {goal: 'Defensive & Offensive CTFs', assignment: 'Document 5 lab CTF challenges', project: 'Project: 5 Detailed CTF Write-Ups', days: ['OverTheWire Bandit Linux Mastery', 'TryHackMe Pre-Security Labs', 'PicoCTF Web & Crypto Challenges', 'Log Investigation Challenges', 'Writing Reproducible Write-Ups']},
      {goal: 'Reporting, Bug Bounty & Career Prep', assignment: 'Draft executive + technical vuln report', project: 'Project: Professional Security Report', days: ['Responsible Disclosure & Bug Bounty', 'Writing CVSS Scores & Remediation', 'Security+ / Blue Team Roadmap', 'GitHub Security Portfolio Setup', 'Security Resume & LinkedIn']},
      {goal: 'Capstone Assessment & Interviews', assignment: 'Complete 2 Blue/AppSec mock interviews', project: 'Capstone: Full Lab Audit & Defense Plan', days: ['Capstone Lab Scope & Recon', 'Capstone Vulnerability & Log Review', 'Capstone Executive Report', 'AppSec & SOC Interview Q&A', 'Final Walkthrough & Publish']},
    ],
  },
  {
    id: 'ui-ux',
    name: 'UI/UX Design',
    tagline: 'Design Thinking, Figma Systems, Prototyping, Usability & Case Studies',
    capstone: 'End-to-End Shipped Product Case Study & Portfolio Website',
    weeks: [
      {goal: 'Visual Foundations & Figma Setup', assignment: 'Create a brand typography & color scale', project: 'Project: Brand Style Guide in Figma', days: ['UX vs UI & Design Thinking', 'Figma Canvas, Frames & Shortcuts', 'Color Theory, Contrast & Palettes', 'Typography Hierarchy & Pairing', '8pt Grid, Spacing & Alignment']},
      {goal: 'User Research & Information Architecture', assignment: 'Interview 3 users & synthesize insights', project: 'Project: User Personas & Journey Map', days: ['Qualitative User Interviews', 'Surveys & Competitive UX Audits', 'Personas & Empathy Maps', 'User Flows & Journey Mapping', 'Information Architecture & Sitemaps']},
      {goal: 'Wireframing & Auto Layout', assignment: 'Build responsive multi-screen wireframes', project: 'Project: Low-to-Mid Fidelity App Wireframes', days: ['Sketching & Crazy 8s Ideation', 'Low-Fidelity Wireframes', 'Figma Auto Layout Mastery', 'Constraints & Responsive Resizing', 'Mid-Fidelity Flow Refinement']},
      {goal: 'Design Systems & Accessibility', assignment: 'Build accessible button & form component set', project: 'Project: Reusable Figma UI Kit', days: ['Design Tokens & Color Variables', 'Components, Variants & Properties', 'Iconography & Visual Consistency', 'Form UX, Inputs & Error States', 'WCAG Accessibility & Contrast']},
      {goal: 'Mobile UI & Platform Guidelines', assignment: 'Adapt a desktop flow to iOS & Android', project: 'Project: Accessible Mobile Onboarding Flow', days: ['Mobile Ergonomics & Touch Targets', 'Material Design 3 Guidelines', 'Apple Human Interface Guidelines', 'Navigation Patterns & Bottom Bars', 'Empty, Loading & Error States']},
      {goal: 'Prototyping & Usability Testing', assignment: 'Run moderated usability test on 3 peers', project: 'Project: Interactive Clickable Prototype', days: ['Interactive Connections & Overlays', 'Smart Animate & Micro-interactions', 'Writing a Usability Test Script', 'Moderating & Observing Users', 'Synthesizing Findings into Fixes']},
      {goal: 'Web & SaaS Dashboard Design', assignment: 'Design a responsive analytics dashboard', project: 'Project: SaaS Analytics Dashboard UI', days: ['SaaS Landing Page Hero & Social Proof', 'Pricing Tables & Conversion UX', 'Data Table & Chart Visual Design', 'Dark Mode Palette Engineering', 'Design Critique Frameworks']},
      {goal: 'Developer Handoff & Web Basics', assignment: 'Annotate specs & tokens for developers', project: 'Project: Dev-Ready Handoff File', days: ['HTML & CSS Box Model for Designers', 'Figma Dev Mode & Redlines', 'Exporting SVG/WebP Assets Cleanly', 'Motion & Lottie Handoff', 'UX Copywriting & Microcopy']},
      {goal: 'Case Study 1: End-to-End Product', assignment: 'Write problem statement & research narrative', project: 'Project: Published UX Case Study #1', days: ['Structuring Impactful Case Studies', 'Research & Problem Framing', 'Ideation & Wireframe Decisions', 'High-Fidelity Visual Polish', 'Testing Metrics & Storytelling']},
      {goal: 'Case Study 2: App Redesign', assignment: 'Audit & redesign a real everyday app', project: 'Project: App Redesign Case Study #2', days: ['Heuristic Evaluation of Existing App', 'Identifying Friction & Drop-offs', 'Redesign Architecture & UI', 'Interactive Redesign Prototype', 'Before/After Comparison Write-Up']},
      {goal: 'Portfolio Site & Whiteboard Challenges', assignment: 'Publish portfolio live online', project: 'Project: Live UX Portfolio Website', days: ['Curating Work for Behance/Dribbble', 'Building Portfolio Website', 'Product Thinking & Metrics', '30-Minute Whiteboard Design Drills', 'Presenting Work Confidently']},
      {goal: 'AI Workflows & Career Readiness', assignment: 'Complete mock portfolio walkthrough', project: 'Project: Mock Design Challenge Deck', days: ['AI Tools for Research & Copy', 'Freelance Proposals & Scoping', 'UX Resume & LinkedIn Optimization', 'Design System Interview Questions', 'Critique & Feedback Simulation']},
      {goal: 'Capstone Product & Launch', assignment: 'Present capstone to peers or mentor', project: 'Capstone: End-to-End Product Design', days: ['Capstone Problem & Research', 'Capstone Flows & Design System', 'Capstone Prototype & Usability Test', 'Portfolio Integration & Polish', 'Final Presentation & Launch']},
    ],
  },
  {
    id: 'android',
    name: 'Android Development',
    tagline: 'Kotlin, Jetpack Compose, MVVM, Room, Retrofit & Play Store Readiness',
    capstone: 'Offline-First Kotlin + Jetpack Compose App with Sync & Tests',
    weeks: [
      {goal: 'Kotlin Fundamentals', assignment: 'Solve 15 Kotlin collections & null-safety drills', project: 'Project: Kotlin CLI Habit Tracker', days: ['Android Studio Setup & Kotlin Basics', 'Null Safety (?, !!, let) & Types', 'Functions, Lambdas & Higher-Order Fn', 'Classes, Data Classes & Sealed Classes', 'Collections, Scope Functions & Extensions']},
      {goal: 'Android Architecture & Compose Basics', assignment: 'Build 3 reusable Material 3 cards', project: 'Project: Business Card & Profile App', days: ['Android Project Structure & Gradle', 'Jetpack Compose Mental Model', 'Row, Column, Box & Modifiers', 'Material 3 Theme, Typography & Colors', 'State, remember & Recomposition']},
      {goal: 'Lists, Inputs & Interactive UI', assignment: 'Build filterable LazyColumn list', project: 'Project: Interactive Notes & Todo App', days: ['State Hoisting & Unidirectional Flow', 'TextFields, Buttons & Validation', 'LazyColumn, LazyRow & Keys', 'TopAppBar, BottomBar & FAB', 'Dark Mode & Adaptive Layouts']},
      {goal: 'Navigation & Multi-Screen Flows', assignment: 'Implement typed navigation with backstack', project: 'Project: Multi-Screen Recipe Browser', days: ['Activity & Compose Lifecycle', 'Navigation Compose & Routes', 'Passing Arguments & Deep Links', 'Dialogs, BottomSheets & Snackbars', 'Animations & Transitions in Compose']},
      {goal: 'MVVM & State Management', assignment: 'Refactor app UI into ViewModel + UiState', project: 'Project: Quiz App with ViewModel', days: ['Clean Architecture Overview', 'ViewModel & Configuration Changes', 'StateFlow & SharedFlow', 'Immutable UiState & Event Handling', 'Coroutines Basics & Dispatchers']},
      {goal: 'Local Persistence with Room & DataStore', assignment: 'Persist user preferences & relational items', project: 'Project: Offline Expense Tracker (Room)', days: ['Preferences DataStore', 'Room Entities, DAOs & Database', 'Room + Flow Reactive Queries', 'Database Migrations & Relations', 'Repository Pattern Implementation']},
      {goal: 'Networking with Retrofit & Coil', assignment: 'Fetch paginated JSON & cache images', project: 'Project: Movie / GitHub Explorer App', days: ['REST APIs & JSON Serialization', 'Retrofit + OkHttp Setup', 'Error Handling & Network States', 'Image Loading with Coil', 'Offline-First Caching Pattern']},
      {goal: 'Dependency Injection with Hilt', assignment: 'Wire ViewModels & Repositories via Hilt', project: 'Project: Hilt-Powered News Reader', days: ['Why Dependency Injection Matters', 'Hilt Setup, @HiltAndroidApp & Modules', 'Constructor Injection & Scopes', 'Injecting Retrofit & Room', 'Testing with Fake Dependencies']},
      {goal: 'Background Work & Notifications', assignment: 'Schedule periodic sync with WorkManager', project: 'Project: Study Reminder & Sync App', days: ['WorkManager Constraints & Workers', 'Android Permissions & Runtime Flows', 'Local Notifications & Channels', 'Foreground Services Overview', 'Firebase Cloud Messaging Intro']},
      {goal: 'Firebase Auth & Firestore on Android', assignment: 'Add Google Sign-In & live sync', project: 'Project: Cloud-Synced Flashcards App', days: ['Firebase Android SDK Setup', 'Email & Google Sign-In', 'Firestore Real-Time Snapshot Listeners', 'Offline Persistence & Security Rules', 'Uploading Media Safely']},
      {goal: 'Testing, Profiling & Performance', assignment: 'Write ViewModel unit tests & Compose UI tests', project: 'Project: Tested Weather Forecast App', days: ['JUnit & Coroutine Testing', 'Mocking Repositories with Turbine', 'Compose UI Testing', 'Memory Profiler & Jank Inspection', 'R8 Shrinking & APK Optimization']},
      {goal: 'Play Store Publishing & Portfolio', assignment: 'Generate signed App Bundle (AAB)', project: 'Project: Release-Ready App Bundle', days: ['App Icons, Splash Screen & Branding', 'Proguard/R8 & Signing Configs', 'Play Console Assets & Privacy Policy', 'GitHub READMEs with GIF Demos', 'Android Resume & LinkedIn Polish']},
      {goal: 'Capstone Build & Android Interviews', assignment: 'Complete 2 Android technical interviews', project: 'Capstone: Full-Featured Offline-First App', days: ['Capstone Architecture & UI', 'Capstone Data Sync & WorkManager', 'Capstone Tests & Release Build', 'Kotlin, Coroutines & Compose Q&A', 'Final Demo & Publish']},
    ],
  },
  {
    id: 'dsa',
    name: 'Data Structures and Algorithms',
    tagline: 'Complexity, Arrays, Trees, Graphs, Dynamic Programming & Mock Coding',
    capstone: '150+ Curated Problems Mastered & Mock Interview Ready',
    weeks: [
      {goal: 'Asymptotic Analysis & Recursion Basics', assignment: 'Analyze complexity of 15 snippets', project: 'Project: Complexity & Recursion Drill Sheet', days: ['Time & Space Complexity (Big-O)', 'Math for DSA: GCD, Primes & Modular', 'Bit Manipulation Essentials', 'Recursion Thinking & Call Stack', 'Backtracking Fundamentals']},
      {goal: 'Arrays & Two Pointers', assignment: 'Solve 12 array & two-pointer problems', project: 'Project: Array Pattern Playbook', days: ['Prefix Sums & Difference Arrays', 'Two Pointers (Sorted & Opposite)', "Kadane's Algorithm & Subarrays", 'Cyclic Sort & Missing Numbers', 'Matrix Traversal & Rotation']},
      {goal: 'Sliding Window & Hashing', assignment: 'Solve 12 window & hash map problems', project: 'Project: Hashing & Window Problem Set', days: ['Fixed-Size Sliding Window', 'Variable-Size Sliding Window', 'Frequency Maps & Anagrams', 'Subarray Sum Equals K Pattern', 'String Manipulation & Rolling Hash']},
      {goal: 'Binary Search & Sorting', assignment: 'Solve 10 binary-search-on-answer problems', project: 'Project: Search & Sort Visualizer Notes', days: ['Merge Sort & Quick Sort Mechanics', 'Binary Search & Lower/Upper Bound', 'Rotated Sorted Arrays', 'Binary Search on Answer Space', '2D Matrix Search & Counting']},
      {goal: 'Linked Lists', assignment: 'Solve 10 pointer-manipulation problems', project: 'Project: LRU Cache Implementation', days: ['Singly & Doubly Linked Lists', 'Fast & Slow Pointers (Cycle Detection)', 'Reversing Lists & K-Groups', 'Merging Sorted Lists', 'LRU Cache Design (HashMap + DLL)']},
      {goal: 'Stacks, Queues & Monotonic Patterns', assignment: 'Solve 10 monotonic stack problems', project: 'Project: Expression Evaluator & Stack Set', days: ['Stack & Queue Implementations', 'Valid Parentheses & Min Stack', 'Next Greater Element (Monotonic)', 'Histogram & Rainwater Patterns', 'Deque & Sliding Window Maximum']},
      {goal: 'Binary Trees & Traversals', assignment: 'Solve 12 tree recursion & BFS problems', project: 'Project: Tree Traversal & Serialization', days: ['Preorder, Inorder & Postorder', 'Level-Order Traversal (BFS)', 'Height, Diameter & Balanced Trees', 'Lowest Common Ancestor & Paths', 'Views, Symmetry & Serialization']},
      {goal: 'BSTs, Heaps & Tries', assignment: 'Solve 10 heap & trie problems', project: 'Project: Autocomplete Trie & Top-K Engine', days: ['BST Search, Insert, Delete & Validate', 'Kth Smallest & Iterator in BST', 'Min/Max Heaps & Priority Queues', 'Top-K & Two-Heaps Median Pattern', 'Trie Implementation & Word Search']},
      {goal: 'Graph Traversals & Topological Sort', assignment: 'Solve 12 grid & graph traversal problems', project: 'Project: Course Scheduler & Island Solver', days: ['Adjacency Lists & Grid Graphs', 'BFS Shortest Path in Unweighted Graph', 'DFS & Connected Components', 'Cycle Detection (Directed/Undirected)', "Topological Sort (Kahn's & DFS)"]},
      {goal: 'Shortest Paths & Disjoint Set Union', assignment: 'Solve 10 Dijkstra & Union-Find problems', project: 'Project: Network Delay & MST Solver', days: ['Disjoint Set Union (Path Compression)', "Kruskal's & Prim's MST", "Dijkstra's Algorithm", 'Bellman-Ford & Floyd-Warshall', 'Bipartite & Bridges/Articulation']},
      {goal: 'Dynamic Programming: 1D & Grids', assignment: 'Convert 10 memoized solutions to tabulation', project: 'Project: 1D & Grid DP Pattern Guide', days: ['Memoization vs Tabulation', 'Fibonacci, Climbing Stairs & Robber', 'Grid Unique Paths & Min Path Sum', '0/1 Knapsack & Subset Sum', 'Unbounded Knapsack & Coin Change']},
      {goal: 'Dynamic Programming: Strings & Intervals', assignment: 'Solve 10 LCS, LIS & Stock DP problems', project: 'Project: Advanced DP & Greedy Suite', days: ['Longest Common Subsequence & Edit Dist', 'Longest Increasing Subsequence', 'Buy & Sell Stock State Machines', 'Partition & Interval DP', 'Greedy Intervals & Scheduling']},
      {goal: 'Timed Contests & Mock Coding Rounds', assignment: 'Complete 4 timed 45-min mock rounds', project: 'Capstone: 150-Problem Tracker + Mock Review', days: ['Timed Medium Set #1 (Arrays/Graphs)', 'Timed Medium Set #2 (Trees/DP)', 'Clean Coding & Edge Case Communication', 'Company-Specific Pattern Review', 'Final Assessment & Readiness Plan']},
    ],
  },
  {
    id: 'cloud-devops',
    name: 'Cloud and DevOps',
    tagline: 'Linux, Docker, AWS/GCP, Terraform IaC, GitHub Actions, Kubernetes & SRE',
    capstone: 'Automated Terraform + CI/CD + Kubernetes Monitoring Pipeline',
    weeks: [
      {goal: 'Linux, Networking & Shell Automation', assignment: 'Write server health check Bash script', project: 'Project: Automated Linux Setup Script', days: ['Cloud Models: IaaS, PaaS, SaaS', 'Linux Users, SSH Keys & Permissions', 'Process, Systemd & Log Management', 'TCP/IP, DNS, Ports & Curl/Dig', 'Bash Scripting & Cron Jobs']},
      {goal: 'Git Workflows & Reverse Proxies', assignment: 'Configure Nginx reverse proxy with SSL', project: 'Project: Multi-Service Nginx Gateway', days: ['Git Branching, Rebasing & Cherry-Pick', 'PR Reviews & Semantic Versioning', 'Nginx Static & Reverse Proxy Config', 'Load Balancing & Rate Limiting', 'TLS Certificates & Certbot']},
      {goal: 'Docker & Containerization', assignment: 'Reduce image size with multi-stage build', project: 'Project: Containerized Full-Stack Stack', days: ['Containers vs VMs & Namespaces', 'Writing Optimized Dockerfiles', 'Docker Volumes, Networks & Secrets', 'Docker Compose Multi-Container Apps', 'Container Image Security Scanning']},
      {goal: 'AWS Core Infrastructure', assignment: 'Deploy secured 2-tier app on AWS', project: 'Project: AWS VPC + EC2 + RDS Architecture', days: ['IAM Users, Roles & Least Privilege', 'VPC, Subnets, Gateways & Security Groups', 'EC2 Instances & User Data', 'S3 Buckets, Lifecycle & CloudFront', 'RDS Managed Databases & Backups']},
      {goal: 'Elastic Load Balancing & Serverless', assignment: 'Deploy serverless API on Lambda/Cloud Run', project: 'Project: Auto-Scaled Serverless API', days: ['Application Load Balancer & Health Checks', 'Auto Scaling Groups & Policies', 'AWS Lambda / Cloud Functions', 'API Gateway & Event Triggers', 'Cloud Cost Optimization & Budgets']},
      {goal: 'Infrastructure as Code with Terraform', assignment: 'Provision VPC + EC2 cleanly via Terraform', project: 'Project: Modular Terraform AWS Infra', days: ['IaC Concepts & Terraform Workflow', 'Providers, Resources & Variables', 'Remote State Locking (S3/DynamoDB)', 'Reusable Terraform Modules', 'Configuration Management (Ansible Intro)']},
      {goal: 'CI/CD Pipelines', assignment: 'Build test-build-push-deploy workflow', project: 'Project: Automated GitHub Actions Pipeline', days: ['CI/CD Stages & Artifacts', 'GitHub Actions Workflows & Matrix', 'Automated Linting & Unit Tests', 'Building & Pushing to GHCR/ECR', 'Zero-Downtime Deployment Strategies']},
      {goal: 'Kubernetes Architecture', assignment: 'Deploy stateless & stateful workloads', project: 'Project: Kubernetes App + Ingress Lab', days: ['K8s Control Plane & Worker Nodes', 'Pods, ReplicaSets & Deployments', 'Services: ClusterIP, NodePort, LB', 'Ingress Controllers & TLS', 'ConfigMaps, Secrets & Probes']},
      {goal: 'Helm, StatefulSets & GitOps', assignment: 'Package microservice app as Helm chart', project: 'Project: GitOps Deployment with ArgoCD', days: ['PersistentVolumes & StatefulSets', 'Horizontal Pod Autoscaler (HPA)', 'Helm Charts & Value Overrides', 'GitOps Principles & ArgoCD', 'RBAC & NetworkPolicies in K8s']},
      {goal: 'Observability, Metrics & Logging', assignment: 'Build Prometheus + Grafana dashboard', project: 'Project: Full Observability Stack', days: ['Three Pillars: Logs, Metrics, Traces', 'Prometheus Scraping & PromQL', 'Grafana Dashboards & Alert Rules', 'Centralized Logging (Loki / ELK)', 'SLIs, SLOs & Error Budgets']},
      {goal: 'DevSecOps & Multi-Cloud', assignment: 'Integrate Trivy & secret scan into CI', project: 'Project: Hardened DevSecOps Pipeline', days: ['DevSecOps Shift-Left Culture', 'Secret Managers (Vault / AWS Secrets)', 'Container & Dependency Scanning (Trivy)', 'GCP / Azure Core Mapping', 'Disaster Recovery & Chaos Basics']},
      {goal: 'Cloud Certifications & Automation', assignment: 'Write Python boto3 cleanup automation', project: 'Project: Cloud Cost & Audit Automator', days: ['Python & boto3 Cloud Scripting', 'AWS Cloud Practitioner / SAA Prep', 'Architecture Diagramming', 'Troubleshooting Production Outages', 'DevOps Resume & LinkedIn Polish']},
      {goal: 'Capstone Pipeline & SRE Interviews', assignment: 'Complete 2 DevOps system design mocks', project: 'Capstone: Documented Production Pipeline', days: ['Capstone Architecture & Terraform', 'Capstone CI/CD & K8s Deployment', 'Capstone Grafana Alerts & Runbook', 'Linux, K8s & AWS Interview Q&A', 'Final Demo & Portfolio Launch']},
    ],
  },
];

export function getTrackDefinition(trackId: TrackId): TrackDefinition {
  return TRACKS.find((t) => t.id === trackId) ?? TRACKS[0];
}

export function getTrackRoadmap(trackId: TrackId): RoadmapDay[] {
  const track = getTrackDefinition(trackId);
  const roadmap: RoadmapDay[] = [];

  for (let w = 0; w < 13; w++) {
    const weekPlan = track.weeks[w];
    for (let d = 0; d < 7; d++) {
      const dayNumber = w * 7 + d + 1;
      if (dayNumber > 90) break;

      if (dayNumber === 90) {
        roadmap.push({
          dayNumber: 90,
          week: 13,
          type: 'project',
          topic: `Capstone Launch: ${track.capstone}`,
          weeklyGoal: weekPlan.goal,
          assignment: weekPlan.assignment,
          tasks: [
            'Complete final deployment and documentation',
            'Record 3-minute walkthrough demo',
            'Review 90-day achievements and certificate',
          ],
        });
      } else if (d === 5) {
        roadmap.push({
          dayNumber,
          week: w + 1,
          type: 'project',
          topic: weekPlan.project,
          weeklyGoal: weekPlan.goal,
          assignment: weekPlan.assignment,
          tasks: [
            `Build ${weekPlan.project}`,
            'Push clean deliverable and document architecture',
            'Log key lessons learned today',
          ],
        });
      } else if (d === 6) {
        roadmap.push({
          dayNumber,
          week: w + 1,
          type: 'revision',
          topic: `Week ${w + 1} Revision, Quiz & Mock Review`,
          weeklyGoal: weekPlan.goal,
          assignment: weekPlan.assignment,
          tasks: [
            'Review due spaced-repetition flashcards',
            'Complete 10-question weekly self-quiz',
            'Write weekly review reflection',
          ],
        });
      } else {
        const topic = weekPlan.days[d];
        roadmap.push({
          dayNumber,
          week: w + 1,
          type: 'learn',
          topic,
          weeklyGoal: weekPlan.goal,
          assignment: weekPlan.assignment,
          tasks: [
            `Study core concepts: ${topic}`,
            'Complete hands-on practice exercises',
            'Summarize 3 key takeaways in Notes',
          ],
        });
      }
    }
  }
  return roadmap;
}
