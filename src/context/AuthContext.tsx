import React, {createContext, useContext, useEffect, useMemo, useState} from 'react';
import {User as FirebaseUser, onAuthStateChanged, reload, sendEmailVerification, signOut} from 'firebase/auth';
import {doc, onSnapshot} from 'firebase/firestore';
import {getTrackRoadmap} from '@/data/roadmaps';
import {computeDashboardStats, ComputedStats} from '@/lib/calculations';
import {auth, db, handleFirestoreError, OperationType} from '@/lib/firebase/client';
import {ensureUserDocument, subscribeUserCollection} from '@/lib/firebase/firestore';
import {
  DailyProgress,
  Flashcard,
  FocusSession,
  InternshipApplication,
  MentorThread,
  NoteItem,
  ProjectItem,
  ResourceItem,
  SavedStudyGuide,
  UserProfile,
  WeeklyReview,
} from '@/types';

interface AppContextValue {
  firebaseUser: FirebaseUser | null;
  userDoc: UserProfile | null;
  loading: boolean;
  needsVerification: boolean;
  authError: string;
  progressMap: Record<number, DailyProgress>;
  notes: NoteItem[];
  flashcards: Flashcard[];
  resources: ResourceItem[];
  projects: ProjectItem[];
  focusSessions: FocusSession[];
  internships: InternshipApplication[];
  weeklyReviews: WeeklyReview[];
  mentorThreads: MentorThread[];
  studyGuides: SavedStudyGuide[];
  stats: ComputedStats | null;
  logout: () => Promise<void>;
  refreshVerification: () => Promise<void>;
  resendVerification: () => Promise<void>;
}

const AuthContext = createContext<AppContextValue | undefined>(undefined);

export function AuthProvider({children}: {children: React.ReactNode}) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userDoc, setUserDoc] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [authError, setAuthError] = useState('');
  const [readyUid, setReadyUid] = useState<string | null>(null);

  const [progressList, setProgressList] = useState<DailyProgress[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [resources, setResources] = useState<ResourceItem[]>([]);
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  const [internships, setInternships] = useState<InternshipApplication[]>([]);
  const [weeklyReviews, setWeeklyReviews] = useState<WeeklyReview[]>([]);
  const [mentorThreads, setMentorThreads] = useState<MentorThread[]>([]);
  const [studyGuides, setStudyGuides] = useState<SavedStudyGuide[]>([]);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (fbUser) => {
      setAuthError('');
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setUserDoc(null);
        setReadyUid(null);
        setNeedsVerification(false);
        setProgressList([]);
        setNotes([]);
        setFlashcards([]);
        setResources([]);
        setProjects([]);
        setFocusSessions([]);
        setInternships([]);
        setWeeklyReviews([]);
        setMentorThreads([]);
        setStudyGuides([]);
        setLoading(false);
        return;
      }

      if (!fbUser.emailVerified) {
        setNeedsVerification(true);
        setReadyUid(null);
        setLoading(false);
        return;
      }

      setNeedsVerification(false);
      try {
        await ensureUserDocument(fbUser);
        setReadyUid(fbUser.uid);
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Unable to initialize your profile.');
      } finally {
        setLoading(false);
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!readyUid) return;
    const uid = readyUid;
    const unsubs = [
      onSnapshot(
        doc(db, 'users', uid),
        (s) => {
          if (s.exists()) setUserDoc(s.data() as UserProfile);
        },
        (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`),
      ),
      subscribeUserCollection<DailyProgress & Record<string, unknown>>(uid, 'dailyProgress', setProgressList),
      subscribeUserCollection<NoteItem & Record<string, unknown>>(uid, 'notes', setNotes, 'updatedAt'),
      subscribeUserCollection<Flashcard & Record<string, unknown>>(uid, 'flashcards', setFlashcards, 'updatedAt'),
      subscribeUserCollection<ResourceItem & Record<string, unknown>>(uid, 'resources', setResources, 'createdAt'),
      subscribeUserCollection<ProjectItem & Record<string, unknown>>(uid, 'projects', (items) =>
        setProjects([...items].sort((a, b) => a.week - b.week)),
      ),
      subscribeUserCollection<FocusSession & Record<string, unknown>>(uid, 'focusSessions', setFocusSessions, 'completedAt'),
      subscribeUserCollection<InternshipApplication & Record<string, unknown>>(uid, 'internships', setInternships, 'updatedAt'),
      subscribeUserCollection<WeeklyReview & Record<string, unknown>>(uid, 'weeklyReviews', setWeeklyReviews),
      subscribeUserCollection<MentorThread & Record<string, unknown>>(uid, 'mentorThreads', setMentorThreads, 'updatedAt', 60),
      subscribeUserCollection<SavedStudyGuide & Record<string, unknown>>(uid, 'studyGuides', setStudyGuides, 'updatedAt', 60),
    ];
    return () => unsubs.forEach((u) => u());
  }, [readyUid]);

  const progressMap = useMemo(() => {
    const map: Record<number, DailyProgress> = {};
    for (const item of progressList) map[item.dayNumber] = item;
    return map;
  }, [progressList]);

  const stats = useMemo(() => {
    if (!userDoc) return null;
    return computeDashboardStats(userDoc, progressMap, focusSessions, projects);
  }, [userDoc, progressMap, focusSessions, projects]);

  useEffect(() => {
    const root = document.documentElement;
    if (!userDoc) {
      root.classList.remove('dark');
      return;
    }
    const prefDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark =
      userDoc.theme === 'dark' || (userDoc.theme === 'system' && prefDark);
    root.classList.toggle('dark', isDark);
  }, [userDoc?.theme]);

  const logout = async () => {
    await signOut(auth);
  };

  const refreshVerification = async () => {
    if (!auth.currentUser) return;
    await reload(auth.currentUser);
    if (auth.currentUser.emailVerified) {
      setNeedsVerification(false);
      setLoading(true);
      try {
        await ensureUserDocument(auth.currentUser);
        setReadyUid(auth.currentUser.uid);
      } finally {
        setLoading(false);
      }
    }
  };

  const resendVerification = async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  };

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        userDoc,
        loading,
        needsVerification,
        authError,
        progressMap,
        notes,
        flashcards,
        resources,
        projects,
        focusSessions,
        internships,
        weeklyReviews,
        mentorThreads,
        studyGuides,
        stats,
        logout,
        refreshVerification,
        resendVerification,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useApp must be used inside AuthProvider');
  return ctx;
}

export function useTrackRoadmap() {
  const {userDoc} = useApp();
  return useMemo(
    () => getTrackRoadmap(userDoc?.learningTrack ?? 'web-dev'),
    [userDoc?.learningTrack],
  );
}
