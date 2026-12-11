import {User as FirebaseUser} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {getTrackRoadmap, TRACKS} from '@/data/roadmaps';
import {
  CatchUpDayPlan,
  DailyProgress,
  Flashcard,
  FocusSession,
  InternshipApplication,
  LeaderboardEntry,
  MentorChatMessage,
  MentorMode,
  MentorThread,
  NoteItem,
  ProjectItem,
  PublicPortfolio,
  ResourceItem,
  SavedStudyGuide,
  SkillMetric,
  StudyGuideData,
  TrackId,
  UserProfile,
  WeeklyReview,
} from '@/types';
import {addDaysISO, getTodayISO} from '../utils';
import {db, handleFirestoreError, OperationType} from './client';

export const DEFAULT_SKILLS: SkillMetric[] = [
  {name: 'Core Concepts', start: 2, current: 2, target: 5},
  {name: 'Problem Solving', start: 2, current: 2, target: 5},
  {name: 'System Design', start: 1, current: 2, target: 4},
  {name: 'Tools & Workflow', start: 2, current: 2, target: 5},
  {name: 'Project Shipping', start: 1, current: 2, target: 5},
  {name: 'Interview Prep', start: 1, current: 2, target: 4},
];

const PENDING_TRACK_STORAGE_KEY = 'cc_pending_learning_track';

export function setPendingLearningTrack(trackId: TrackId) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PENDING_TRACK_STORAGE_KEY, trackId);
  } catch {
    // ignore storage errors
  }
}

export function consumePendingLearningTrack(): TrackId {
  if (typeof window === 'undefined') return 'web-dev';
  try {
    const raw = window.localStorage.getItem(PENDING_TRACK_STORAGE_KEY);
    if (raw && TRACKS.some((t) => t.id === raw)) {
      window.localStorage.removeItem(PENDING_TRACK_STORAGE_KEY);
      return raw as TrackId;
    }
  } catch {
    // ignore storage errors
  }
  return 'web-dev';
}

export function buildInitialUserProfile(fbUser: FirebaseUser): UserProfile {
  return {
    uid: fbUser.uid,
    name: (fbUser.displayName || fbUser.email?.split('@')[0] || 'Learner').slice(0, 100),
    email: (fbUser.email || '').slice(0, 150),
    photoURL: (fbUser.photoURL || '').slice(0, 500),
    college: '',
    program: 'Self-Directed Cohort',
    resumeProgress: 20,
    portfolioUrl: '',
    learningTrack: consumePendingLearningTrack(),
    language: 'en',
    theme: 'light',
    dailyReminders: true,
    revisionReminders: true,
    startDate: getTodayISO(),
    dailyFocusMinutes: 60,
    dailyPracticeQuestions: 5,
    targetOutcome: 'Internship & Placement Readiness',
    skills: DEFAULT_SKILLS,
    streakFreezes: 1,
    xpSpent: 0,
    claimedFreezeMilestones: 0,
  };
}

export async function ensureUserDocument(fbUser: FirebaseUser): Promise<boolean> {
  const path = `users/${fbUser.uid}`;
  const ref = doc(db, 'users', fbUser.uid);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const initial = buildInitialUserProfile(fbUser);
      await setDoc(ref, {
        ...initial,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await seedWeeklyProjects(fbUser.uid, initial.learningTrack, initial.startDate);
      return true;
    }
    return false;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function seedWeeklyProjects(
  uid: string,
  track: TrackId,
  startDate: string,
): Promise<void> {
  const roadmap = getTrackRoadmap(track);
  const projectDays = roadmap.filter((r) => r.type === 'project');
  const existingSnap = await getDocs(
    query(collection(db, 'users', uid, 'projects'), where('ownerId', '==', uid), limit(20)),
  ).catch((error) => handleFirestoreError(error, OperationType.LIST, `users/${uid}/projects`));

  const existingIds = new Set(existingSnap.docs.map((d) => d.id));
  const batch = writeBatch(db);

  for (const pd of projectDays) {
    const id = `week-${pd.week}`;
    const ref = doc(db, 'users', uid, 'projects', id);
    const deadline = addDaysISO(startDate, pd.dayNumber - 1);
    const cleanTitle = pd.topic.replace(/^(Project|Capstone):\s*/i, '').slice(0, 160);
    if (existingIds.has(id)) {
      batch.update(ref, {
        title: cleanTitle,
        description: pd.assignment.slice(0, 1000),
        deadline,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
        id,
        ownerId: uid,
        week: pd.week,
        title: cleanTitle,
        description: pd.assignment.slice(0, 1000),
        status: 'Not Started',
        deadline,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/projects`);
  }
}

export async function updateUserProfile(
  uid: string,
  patch: Partial<Omit<UserProfile, 'uid' | 'email' | 'createdAt' | 'updatedAt'>>,
) {
  const path = `users/${uid}`;
  const clean: Record<string, unknown> = {...patch, updatedAt: serverTimestamp()};
  if (typeof clean.name === 'string') clean.name = clean.name.slice(0, 100);
  if (typeof clean.college === 'string') clean.college = clean.college.slice(0, 150);
  if (typeof clean.program === 'string') clean.program = clean.program.slice(0, 100);
  if (typeof clean.portfolioUrl === 'string') clean.portfolioUrl = clean.portfolioUrl.slice(0, 500);
  if (typeof clean.targetOutcome === 'string') clean.targetOutcome = clean.targetOutcome.slice(0, 200);
  if (typeof clean.streakFreezes === 'number') clean.streakFreezes = Math.max(0, Math.min(10, clean.streakFreezes));
  if (typeof clean.xpSpent === 'number') clean.xpSpent = Math.max(0, Math.min(100000, clean.xpSpent));
  if (typeof clean.claimedFreezeMilestones === 'number') {
    clean.claimedFreezeMilestones = Math.max(0, Math.min(20, clean.claimedFreezeMilestones));
  }
  try {
    await updateDoc(doc(db, 'users', uid), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function switchLearningTrack(
  uid: string,
  trackId: TrackId,
  startDate: string,
): Promise<void> {
  await updateUserProfile(uid, {learningTrack: trackId});
  await seedWeeklyProjects(uid, trackId, startDate);
}

export async function upsertDailyProgress(
  uid: string,
  dayNumber: number,
  defaultDate: string,
  patch: Partial<Omit<DailyProgress, 'id' | 'ownerId' | 'dayNumber' | 'createdAt' | 'updatedAt'>>,
  existing?: DailyProgress,
) {
  const dayId = `day-${dayNumber}`;
  const path = `users/${uid}/dailyProgress/${dayId}`;
  const ref = doc(db, 'users', uid, 'dailyProgress', dayId);

  const sanitizedPatch: Record<string, unknown> = {...patch, updatedAt: serverTimestamp()};
  if (typeof sanitizedPatch.notes === 'string') {
    sanitizedPatch.notes = sanitizedPatch.notes.slice(0, 5000);
  }
  if (typeof sanitizedPatch.customTopic === 'string') {
    sanitizedPatch.customTopic = sanitizedPatch.customTopic.slice(0, 200);
  }
  if (typeof sanitizedPatch.quizScore === 'number') {
    sanitizedPatch.quizScore = Math.max(0, Math.min(100, Math.round(sanitizedPatch.quizScore)));
  }
  if (typeof sanitizedPatch.quizXpEarned === 'number') {
    sanitizedPatch.quizXpEarned = Math.max(0, Math.min(200, Math.round(sanitizedPatch.quizXpEarned)));
  }
  if (typeof sanitizedPatch.quizCompletedAt === 'string') {
    sanitizedPatch.quizCompletedAt = sanitizedPatch.quizCompletedAt.slice(0, 10);
  }
  if (Array.isArray(sanitizedPatch.completedTasks)) {
    sanitizedPatch.completedTasks = sanitizedPatch.completedTasks
      .slice(0, 20)
      .map((t) => String(t).slice(0, 200));
  }

  try {
    if (existing) {
      await updateDoc(ref, sanitizedPatch);
    } else {
      await setDoc(ref, {
        id: dayId,
        ownerId: uid,
        dayNumber,
        date: defaultDate,
        status: 'pending',
        completedTasks: [],
        notes: '',
        focusMinutes: 0,
        practiceCount: 0,
        ...sanitizedPatch,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function activateStreakFreeze(
  uid: string,
  dayNumber: number,
  defaultDate: string,
  currentFreezes: number,
  existing?: DailyProgress,
) {
  if (currentFreezes <= 0) {
    throw new Error('No Streak Freezes left in your inventory.');
  }
  if (existing?.streakFrozen) {
    return;
  }

  const dayId = `day-${dayNumber}`;
  const path = `users/${uid}/dailyProgress/${dayId}`;
  const userRef = doc(db, 'users', uid);
  const dayRef = doc(db, 'users', uid, 'dailyProgress', dayId);
  const batch = writeBatch(db);

  batch.update(userRef, {
    streakFreezes: Math.max(0, Math.min(10, currentFreezes - 1)),
    updatedAt: serverTimestamp(),
  });

  if (existing) {
    batch.update(dayRef, {
      streakFrozen: true,
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.set(dayRef, {
      id: dayId,
      ownerId: uid,
      dayNumber,
      date: defaultDate,
      status: 'pending',
      completedTasks: [],
      notes: '',
      focusMinutes: 0,
      practiceCount: 0,
      streakFrozen: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function claimMilestoneFreeze(
  uid: string,
  currentFreezes: number,
  newClaimedCount: number,
) {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      streakFreezes: Math.min(10, currentFreezes + 1),
      claimedFreezeMilestones: Math.min(20, newClaimedCount),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function redeemFreezeWithXp(
  uid: string,
  currentFreezes: number,
  newXpSpent: number,
) {
  if (currentFreezes >= 10) {
    throw new Error('Streak Freeze inventory is already at maximum capacity (10).');
  }
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      streakFreezes: Math.min(10, currentFreezes + 1),
      xpSpent: Math.max(0, Math.min(100000, newXpSpent)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveNote(
  uid: string,
  note: {title: string; topic: string; content: string; date: string; dayNumber?: number},
  existingId?: string,
) {
  const id = existingId || `note-${Date.now()}`;
  const path = `users/${uid}/notes/${id}`;
  const ref = doc(db, 'users', uid, 'notes', id);
  const payload = {
    title: note.title.trim().slice(0, 160),
    topic: note.topic.trim().slice(0, 100),
    content: note.content.trim().slice(0, 15000),
    date: note.date,
    ...(typeof note.dayNumber === 'number' ? {dayNumber: note.dayNumber} : {}),
  };

  try {
    if (existingId) {
      await updateDoc(ref, {...payload, updatedAt: serverTimestamp()});
    } else {
      await setDoc(ref, {
        id,
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveFlashcard(
  uid: string,
  card: Partial<Flashcard>,
  existingId?: string,
) {
  const id = existingId || `card-${Date.now()}`;
  const path = `users/${uid}/flashcards/${id}`;
  const ref = doc(db, 'users', uid, 'flashcards', id);

  const payload: Record<string, unknown> = {...card};
  if (typeof payload.question === 'string') payload.question = payload.question.trim().slice(0, 1000);
  if (typeof payload.answer === 'string') payload.answer = payload.answer.trim().slice(0, 3000);
  if (typeof payload.topic === 'string') payload.topic = payload.topic.trim().slice(0, 100);

  try {
    if (existingId) {
      delete payload.id;
      delete payload.ownerId;
      delete payload.createdAt;
      await updateDoc(ref, {...payload, updatedAt: serverTimestamp()});
    } else {
      await setDoc(ref, {
        id,
        ownerId: uid,
        question: payload.question,
        answer: payload.answer,
        topic: payload.topic,
        interval: payload.interval ?? 1,
        easeFactor: payload.easeFactor ?? 2.5,
        repetitions: payload.repetitions ?? 0,
        nextReview: payload.nextReview ?? getTodayISO(),
        lastRating: 'none',
        reviewCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveResource(
  uid: string,
  resource: Pick<ResourceItem, 'title' | 'url' | 'category' | 'notes'>,
  existingId?: string,
) {
  const id = existingId || `res-${Date.now()}`;
  const path = `users/${uid}/resources/${id}`;
  const ref = doc(db, 'users', uid, 'resources', id);
  const payload = {
    title: resource.title.trim().slice(0, 160),
    url: resource.url.trim().slice(0, 1000),
    category: resource.category,
    notes: (resource.notes || '').trim().slice(0, 1000),
  };

  try {
    if (existingId) {
      await updateDoc(ref, {...payload, updatedAt: serverTimestamp()});
    } else {
      await setDoc(ref, {
        id,
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateProject(
  uid: string,
  projectId: string,
  patch: Partial<Omit<ProjectItem, 'id' | 'ownerId' | 'week' | 'createdAt' | 'updatedAt'>>,
) {
  const path = `users/${uid}/projects/${projectId}`;
  const clean: Record<string, unknown> = {...patch, updatedAt: serverTimestamp()};
  if (typeof clean.title === 'string') clean.title = clean.title.slice(0, 160);
  if (typeof clean.description === 'string') clean.description = clean.description.slice(0, 1000);
  if (typeof clean.repoUrl === 'string') clean.repoUrl = clean.repoUrl.slice(0, 500);
  if (typeof clean.liveUrl === 'string') clean.liveUrl = clean.liveUrl.slice(0, 500);
  if (typeof clean.learnings === 'string') clean.learnings = clean.learnings.slice(0, 2000);
  try {
    await updateDoc(doc(db, 'users', uid, 'projects', projectId), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addFocusSession(
  uid: string,
  session: Omit<FocusSession, 'id' | 'ownerId' | 'completedAt'>,
) {
  const id = `focus-${Date.now()}`;
  const path = `users/${uid}/focusSessions/${id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'focusSessions', id), {
      id,
      ownerId: uid,
      mode: session.mode,
      durationMinutes: Math.max(1, Math.min(240, session.durationMinutes)),
      date: session.date,
      topic: session.topic.trim().slice(0, 200) || 'Deep Focus',
      completedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveInternship(
  uid: string,
  item: Partial<InternshipApplication>,
  existingId?: string,
) {
  const id = existingId || `job-${Date.now()}`;
  const path = `users/${uid}/internships/${id}`;
  const ref = doc(db, 'users', uid, 'internships', id);
  const payload: Record<string, unknown> = {...item};
  if (typeof payload.company === 'string') payload.company = payload.company.trim().slice(0, 120);
  if (typeof payload.role === 'string') payload.role = payload.role.trim().slice(0, 120);
  if (typeof payload.link === 'string') payload.link = payload.link.trim().slice(0, 500);
  if (typeof payload.notes === 'string') payload.notes = payload.notes.trim().slice(0, 1000);

  try {
    if (existingId) {
      delete payload.id;
      delete payload.ownerId;
      delete payload.createdAt;
      await updateDoc(ref, {...payload, updatedAt: serverTimestamp()});
    } else {
      await setDoc(ref, {
        id,
        ownerId: uid,
        company: payload.company,
        role: payload.role,
        status: payload.status ?? 'Applied',
        appliedDate: payload.appliedDate ?? getTodayISO(),
        link: payload.link ?? '',
        notes: payload.notes ?? '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveWeeklyReview(
  uid: string,
  week: number,
  patch: Partial<Pick<WeeklyReview, 'biggestWin' | 'challenges' | 'nextWeekGoal' | 'confidence'>>,
  existing?: WeeklyReview,
) {
  const id = `week-${week}`;
  const path = `users/${uid}/weeklyReviews/${id}`;
  const ref = doc(db, 'users', uid, 'weeklyReviews', id);
  const clean: Record<string, unknown> = {...patch, updatedAt: serverTimestamp()};
  if (typeof clean.biggestWin === 'string') clean.biggestWin = clean.biggestWin.slice(0, 2000);
  if (typeof clean.challenges === 'string') clean.challenges = clean.challenges.slice(0, 2000);
  if (typeof clean.nextWeekGoal === 'string') clean.nextWeekGoal = clean.nextWeekGoal.slice(0, 2000);

  try {
    if (existing) {
      await updateDoc(ref, clean);
    } else {
      await setDoc(ref, {
        id,
        ownerId: uid,
        week,
        biggestWin: '',
        challenges: '',
        nextWeekGoal: '',
        confidence: 7,
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveMentorThread(
  uid: string,
  thread: {
    id?: string;
    title: string;
    dayNumber: number;
    topic: string;
    mode: MentorMode;
    messages: MentorChatMessage[];
  },
  isExisting = false,
): Promise<string> {
  const id = thread.id || `mentor-${Date.now()}`;
  const path = `users/${uid}/mentorThreads/${id}`;
  const ref = doc(db, 'users', uid, 'mentorThreads', id);

  const sanitizedMessages = thread.messages.slice(-500).map((m) => ({
    id: String(m.id).slice(0, 64),
    role: m.role === 'model' ? ('model' as const) : ('user' as const),
    text: String(m.text).slice(0, 100000),
    ...(m.imageLabel ? {imageLabel: String(m.imageLabel).slice(0, 140)} : {}),
    ...(Array.isArray(m.sources) && m.sources.length > 0
      ? {
          sources: m.sources.slice(0, 50).map((s) => ({
            title: String(s.title || s.uri).slice(0, 300),
            uri: String(s.uri).slice(0, 1000),
          })),
        }
      : {}),
    ...(Array.isArray(m.dataUsed) && m.dataUsed.length > 0
      ? {
          dataUsed: m.dataUsed.slice(0, 20).map((d) => String(d).slice(0, 120)),
        }
      : {}),
    ...(typeof m.createdAtMs === 'number' ? {createdAtMs: m.createdAtMs} : {}),
  }));

  const payload = {
    title: thread.title.trim().slice(0, 300) || 'Mentor Conversation',
    dayNumber: Math.max(1, Math.min(90, Math.round(thread.dayNumber || 1))),
    topic: thread.topic.trim().slice(0, 300) || 'Daily Learning',
    mode: thread.mode,
    messages: sanitizedMessages,
  };

  try {
    if (isExisting) {
      await updateDoc(ref, {...payload, updatedAt: serverTimestamp()});
    } else {
      await setDoc(ref, {
        id,
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveStudyGuide(
  uid: string,
  guideInput: {
    dayNumber: number;
    topic: string;
    focusMinutes: number;
    learningStyle: 'balanced' | 'hands-on' | 'interview-prep';
    guide: StudyGuideData;
    completedBlocks?: number[];
  },
  existingId?: string,
): Promise<string> {
  const id = existingId || `guide-${Date.now()}`;
  const path = `users/${uid}/studyGuides/${id}`;
  const ref = doc(db, 'users', uid, 'studyGuides', id);

  const payload = {
    dayNumber: Math.max(1, Math.min(90, Math.round(guideInput.dayNumber || 1))),
    topic: guideInput.topic.trim().slice(0, 300),
    focusMinutes: Math.max(15, Math.min(720, Math.round(guideInput.focusMinutes || 60))),
    learningStyle: guideInput.learningStyle,
    title: guideInput.guide.title.trim().slice(0, 300),
    summary: guideInput.guide.summary.trim().slice(0, 15000),
    keyConcepts: guideInput.guide.keyConcepts.slice(0, 25).map((c) => ({
      name: String(c.name).slice(0, 300),
      explanation: String(c.explanation).slice(0, 5000),
      example: String(c.example).slice(0, 8000),
    })),
    timeboxedPlan: guideInput.guide.timeboxedPlan.slice(0, 24).map((b) => ({
      block: String(b.block).slice(0, 200),
      minutes: Math.max(1, Math.min(720, Math.round(Number(b.minutes) || 10))),
      activity: String(b.activity).slice(0, 2000),
    })),
    practicePrompt: guideInput.guide.practicePrompt.trim().slice(0, 15000),
    pitfalls: guideInput.guide.pitfalls.slice(0, 25).map((p) => String(p).slice(0, 1000)),
    completedBlocks: (guideInput.completedBlocks ?? []).slice(0, 24),
  };

  try {
    if (existingId) {
      await updateDoc(ref, {
        completedBlocks: payload.completedBlocks,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        id,
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateStudyGuideBlocks(
  uid: string,
  guideId: string,
  completedBlocks: number[],
) {
  const path = `users/${uid}/studyGuides/${guideId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'studyGuides', guideId), {
      completedBlocks: completedBlocks.slice(0, 12),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeDocItem(uid: string, subcollection: string, id: string) {
  const path = `users/${uid}/${subcollection}/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, subcollection, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetUserPlan(uid: string) {
  const subcollections = ['dailyProgress', 'focusSessions', 'weeklyReviews'];
  for (const sub of subcollections) {
    const path = `users/${uid}/${sub}`;
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(200)),
      );
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
  await updateUserProfile(uid, {
    startDate: getTodayISO(),
    streakFreezes: 1,
    xpSpent: 0,
    claimedFreezeMilestones: 0,
  });
}

function getTimestampMillis(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'number') return val;
  if (typeof val === 'object' && val !== null && 'toMillis' in val && typeof (val as {toMillis: () => number}).toMillis === 'function') {
    return (val as {toMillis: () => number}).toMillis();
  }
  return 0;
}

export function subscribeUserCollection<T extends Record<string, unknown>>(
  uid: string,
  subcollection: string,
  cb: (items: T[]) => void,
  orderField?: string,
  maxItems = 150,
) {
  const path = `users/${uid}/${subcollection}`;
  const base = collection(db, 'users', uid, subcollection);
  const q = query(base, where('ownerId', '==', uid), limit(maxItems));

  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => d.data() as T);
      if (orderField) {
        items.sort((a, b) => getTimestampMillis(b[orderField]) - getTimestampMillis(a[orderField]));
      }
      cb(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function applyCatchUpReschedule(
  uid: string,
  startDate: string,
  assignments: CatchUpDayPlan[],
  progressMap: Record<number, DailyProgress>,
): Promise<void> {
  if (assignments.length === 0) return;
  const batch = writeBatch(db);
  for (const item of assignments) {
    const dayNumber = Math.max(1, Math.min(90, Math.round(item.dayNumber)));
    const dayId = `day-${dayNumber}`;
    const ref = doc(db, 'users', uid, 'dailyProgress', dayId);
    const existing = progressMap[dayNumber];
    const cleanTopic = String(item.updatedTopic).trim().slice(0, 200);
    if (existing) {
      batch.update(ref, {
        customTopic: cleanTopic,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(ref, {
        id: dayId,
        ownerId: uid,
        dayNumber,
        date: addDaysISO(startDate, dayNumber - 1),
        status: 'pending',
        completedTasks: [],
        notes: '',
        focusMinutes: 0,
        practiceCount: 0,
        customTopic: cleanTopic,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/dailyProgress`);
  }
}

export async function publishPublicPortfolio(
  uid: string,
  portfolio: Omit<PublicPortfolio, 'uid' | 'createdAt' | 'updatedAt'>,
): Promise<void> {
  const path = `publicPortfolios/${uid}`;
  const ref = doc(db, 'publicPortfolios', uid);
  const existingSnap = await getDoc(ref).catch(() => null);
  const cleanPayload: Record<string, unknown> = {
    uid,
    displayName: portfolio.displayName.trim().slice(0, 100) || 'Learner',
    trackName: portfolio.trackName.trim().slice(0, 120),
    learningTrack: portfolio.learningTrack,
    headline: portfolio.headline.trim().slice(0, 240),
    summary: portfolio.summary.trim().slice(0, 3000),
    doneDays: Math.max(0, Math.min(90, Math.round(portfolio.doneDays))),
    currentStreak: Math.max(0, Math.min(90, Math.round(portfolio.currentStreak))),
    totalXp: Math.max(0, Math.min(1000000, Math.round(portfolio.totalXp))),
    levelName: portfolio.levelName.trim().slice(0, 80),
    totalFocusHours: Math.max(0, Math.min(10000, Number(portfolio.totalFocusHours) || 0)),
    skills: portfolio.skills.slice(0, 10).map((s) => ({
      name: String(s.name).slice(0, 80),
      start: Number(s.start) || 1,
      current: Number(s.current) || 1,
      target: Number(s.target) || 5,
    })),
    completedProjects: portfolio.completedProjects.slice(0, 20).map((p) => ({
      title: String(p.title).slice(0, 160),
      week: Number(p.week) || 1,
      ...(p.repoUrl ? {repoUrl: String(p.repoUrl).slice(0, 500)} : {}),
      ...(p.liveUrl ? {liveUrl: String(p.liveUrl).slice(0, 500)} : {}),
      bullets: (p.bullets || []).slice(0, 6).map((b) => String(b).slice(0, 400)),
      techStack: (p.techStack || []).slice(0, 12).map((t) => String(t).slice(0, 40)),
    })),
    isPublic: Boolean(portfolio.isPublic),
    updatedAt: serverTimestamp(),
  };
  if (portfolio.photoURL) cleanPayload.photoURL = portfolio.photoURL.slice(0, 500);
  if (portfolio.college) cleanPayload.college = portfolio.college.slice(0, 150);
  if (portfolio.program) cleanPayload.program = portfolio.program.slice(0, 100);
  if (portfolio.targetOutcome) cleanPayload.targetOutcome = portfolio.targetOutcome.slice(0, 200);

  try {
    if (existingSnap?.exists()) {
      await updateDoc(ref, cleanPayload);
    } else {
      await setDoc(ref, {
        ...cleanPayload,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchPublicPortfolio(uid: string): Promise<PublicPortfolio | null> {
  const path = `publicPortfolios/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'publicPortfolios', uid));
    if (!snap.exists()) return null;
    return snap.data() as PublicPortfolio;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncLeaderboardEntry(
  uid: string,
  entry: Omit<LeaderboardEntry, 'uid' | 'updatedAt'>,
): Promise<void> {
  const path = `publicLeaderboard/${uid}`;
  const ref = doc(db, 'publicLeaderboard', uid);
  const payload: Record<string, unknown> = {
    uid,
    displayName: entry.displayName.trim().slice(0, 100) || 'Learner',
    learningTrack: entry.learningTrack,
    trackName: entry.trackName.trim().slice(0, 120),
    totalXp: Math.max(0, Math.min(1000000, Math.round(entry.totalXp))),
    currentStreak: Math.max(0, Math.min(90, Math.round(entry.currentStreak))),
    doneDays: Math.max(0, Math.min(90, Math.round(entry.doneDays))),
    totalFocusHours: Math.max(0, Math.min(10000, Number(entry.totalFocusHours) || 0)),
    levelName: entry.levelName.trim().slice(0, 80),
    updatedAt: serverTimestamp(),
  };
  if (entry.photoURL) payload.photoURL = entry.photoURL.slice(0, 500);
  try {
    await setDoc(ref, payload, {merge: false});
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeLeaderboard(
  cb: (entries: LeaderboardEntry[]) => void,
  maxItems = 50,
) {
  const path = 'publicLeaderboard';
  const q = query(collection(db, 'publicLeaderboard'), orderBy('totalXp', 'desc'), limit(maxItems));
  return onSnapshot(
    q,
    (snap) => {
      cb(snap.docs.map((d) => d.data() as LeaderboardEntry));
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

