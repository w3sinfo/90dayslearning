export type TrackId =
  | 'web-dev'
  | 'data-analytics'
  | 'machine-learning'
  | 'python'
  | 'cybersecurity'
  | 'ui-ux'
  | 'android'
  | 'dsa'
  | 'cloud-devops';

export type DayStatus = 'pending' | 'done' | 'partial' | 'missed';
export type Language = 'en' | 'hi';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface SkillMetric {
  name: string;
  start: number;
  current: number;
  target: number;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  photoURL?: string;
  college?: string;
  program?: string;
  resumeProgress: number;
  portfolioUrl?: string;
  learningTrack: TrackId;
  language: Language;
  theme: ThemeMode;
  dailyReminders: boolean;
  revisionReminders: boolean;
  startDate: string; // YYYY-MM-DD
  dailyFocusMinutes: number;
  dailyPracticeQuestions: number;
  targetOutcome?: string;
  skills: SkillMetric[];
  streakFreezes?: number;
  xpSpent?: number;
  claimedFreezeMilestones?: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyProgress {
  id: string; // day-1 .. day-90
  ownerId: string;
  dayNumber: number;
  date: string; // YYYY-MM-DD
  status: DayStatus;
  completedTasks: string[];
  notes: string;
  focusMinutes: number;
  practiceCount: number;
  quizScore?: number;
  quizXpEarned?: number;
  quizCompletedAt?: string;
  streakFrozen?: boolean;
  mockInterviewDone?: boolean;
  customTopic?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface NoteItem {
  id: string;
  ownerId: string;
  title: string;
  content: string;
  topic: string;
  dayNumber?: number;
  date: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Flashcard {
  id: string;
  ownerId: string;
  question: string;
  answer: string;
  topic: string;
  interval: number;
  easeFactor: number;
  repetitions: number;
  nextReview: string; // YYYY-MM-DD
  lastReviewed?: string;
  lastRating?: 'again' | 'good' | 'easy' | 'none';
  reviewCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ResourceCategory = 'Documentation' | 'Video' | 'Article' | 'Course' | 'Tool';

export interface ResourceItem {
  id: string;
  ownerId: string;
  title: string;
  url: string;
  category: ResourceCategory;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ProjectStatus = 'Not Started' | 'In Progress' | 'Done';

export interface ProjectItem {
  id: string;
  ownerId: string;
  week: number;
  title: string;
  description?: string;
  status: ProjectStatus;
  deadline: string;
  repoUrl?: string;
  liveUrl?: string;
  learnings?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type FocusMode = 'focus' | 'short-break' | 'long-break';

export interface FocusSession {
  id: string;
  ownerId: string;
  mode: FocusMode;
  durationMinutes: number;
  date: string;
  topic: string;
  completedAt?: unknown;
}

export type InternshipStatus = 'Wishlist' | 'Applied' | 'Assignment' | 'Interview' | 'Offer' | 'Rejected';

export interface InternshipApplication {
  id: string;
  ownerId: string;
  company: string;
  role: string;
  status: InternshipStatus;
  appliedDate: string;
  followUpDate?: string;
  link?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyReview {
  id: string; // week-1 .. week-13
  ownerId: string;
  week: number;
  biggestWin: string;
  challenges: string;
  nextWeekGoal: string;
  confidence: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RoadmapDay {
  dayNumber: number;
  week: number;
  type: 'learn' | 'project' | 'revision';
  topic: string;
  weeklyGoal: string;
  assignment: string;
  tasks: string[];
}

export type MentorMode = 'tutor' | 'socratic' | 'interview' | 'debug';

export interface MentorSource {
  title: string;
  uri: string;
}

export interface MentorChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  imageLabel?: string;
  sources?: MentorSource[];
  dataUsed?: string[];
  createdAtMs?: number;
}

export interface MentorThread {
  id: string;
  ownerId: string;
  title: string;
  dayNumber: number;
  topic: string;
  mode: MentorMode;
  messages: MentorChatMessage[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyGuideData {
  title: string;
  summary: string;
  keyConcepts: Array<{name: string; explanation: string; example: string}>;
  timeboxedPlan: Array<{block: string; minutes: number; activity: string}>;
  practicePrompt: string;
  pitfalls: string[];
}

export interface SavedStudyGuide extends StudyGuideData {
  id: string;
  ownerId: string;
  dayNumber: number;
  topic: string;
  focusMinutes: number;
  learningStyle: 'balanced' | 'hands-on' | 'interview-prep';
  completedBlocks: number[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VoiceInterviewScorecard {
  technicalScore: number;
  communicationScore: number;
  problemSolvingScore: number;
  overallScore: number;
  strengths: string[];
  gapsToFix: string[];
  nextPracticeQuestion: string;
  summary: string;
}

export interface CatchUpDayPlan {
  dayNumber: number;
  originalTopic: string;
  updatedTopic: string;
  focusReason: string;
  priority: 'critical' | 'review' | 'standard';
}

export interface CatchUpPlan {
  strategySummary: string;
  assignments: CatchUpDayPlan[];
}

export interface ResumeGeneratorResult {
  headline: string;
  professionalSummary: string;
  projectBullets: Array<{
    projectTitle: string;
    bullets: string[];
    techStack: string[];
  }>;
  skillsHighlighted: string[];
  atsScore?: number;
  atsKeywordsMissing?: string[];
  atsRecommendations?: string[];
}

export interface PublicPortfolio {
  uid: string;
  displayName: string;
  photoURL?: string;
  college?: string;
  program?: string;
  trackName: string;
  learningTrack: TrackId;
  headline: string;
  summary: string;
  targetOutcome?: string;
  doneDays: number;
  currentStreak: number;
  totalXp: number;
  levelName: string;
  totalFocusHours: number;
  skills: SkillMetric[];
  completedProjects: Array<{
    title: string;
    week: number;
    repoUrl?: string;
    liveUrl?: string;
    bullets: string[];
    techStack: string[];
  }>;
  isPublic: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  photoURL?: string;
  learningTrack: TrackId;
  trackName: string;
  totalXp: number;
  currentStreak: number;
  doneDays: number;
  totalFocusHours: number;
  levelName: string;
  updatedAt?: unknown;
}
