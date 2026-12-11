import React, {useState} from 'react';
import {ErrorBoundary} from '@/components/ErrorBoundary';
import {AppShell, NavRoute} from '@/components/layout/AppShell';
import {Skeleton} from '@/components/ui/primitives';
import {AuthProvider, useApp} from '@/context/AuthContext';
import {AchievementsPage} from '@/pages/AchievementsPage';
import {AnalyticsPage} from '@/pages/AnalyticsPage';
import {AuthPage} from '@/pages/AuthPage';
import {CodeSandboxPage} from '@/pages/CodeSandboxPage';
import {CommunityPage} from '@/pages/CommunityPage';
import {DashboardPage} from '@/pages/DashboardPage';
import {FlashcardsPage} from '@/pages/FlashcardsPage';
import {FocusPage} from '@/pages/FocusPage';
import {MentorPage, SandboxSnippetPayload} from '@/pages/MentorPage';
import {NotesPage} from '@/pages/NotesPage';
import {ProjectsCareerPage} from '@/pages/ProjectsCareerPage';
import {PublicPortfolioPage} from '@/pages/PublicPortfolioPage';
import {ResourcesPage} from '@/pages/ResourcesPage';
import {SettingsPage} from '@/pages/SettingsPage';
import {TrackerPage} from '@/pages/TrackerPage';
import {TracksPage} from '@/pages/TracksPage';

function CommandCenterRouter({
  onPreviewPortfolio,
}: {
  onPreviewPortfolio: (uid: string) => void;
}) {
  const {firebaseUser, userDoc, loading, needsVerification} = useApp();
  const [route, setRoute] = useState<NavRoute>('dashboard');
  const [sandboxSnippet, setSandboxSnippet] = useState<SandboxSnippetPayload | null>(null);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 p-6 lg:p-10">
        <Skeleton className="h-40 w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-72 w-full" />
      </div>
    );
  }

  if (!firebaseUser || needsVerification || !userDoc) {
    return <AuthPage />;
  }

  return (
    <AppShell activeRoute={route} onNavigate={setRoute}>
      {route === 'dashboard' && <DashboardPage onNavigate={setRoute} />}
      {route === 'tracker' && <TrackerPage />}
      {route === 'tracks' && <TracksPage onNavigate={setRoute} />}
      {route === 'mentor' && (
        <MentorPage
          onOpenSandbox={(snippet) => {
            setSandboxSnippet(snippet);
            setRoute('sandbox');
          }}
        />
      )}
      {route === 'sandbox' && (
        <CodeSandboxPage
          initialSnippet={sandboxSnippet}
          onConsumeSnippet={() => setSandboxSnippet(null)}
        />
      )}
      {route === 'notes' && <NotesPage />}
      {route === 'focus' && <FocusPage />}
      {route === 'flashcards' && <FlashcardsPage />}
      {route === 'resources' && <ResourcesPage />}
      {route === 'projects' && <ProjectsCareerPage onPreviewPortfolio={onPreviewPortfolio} />}
      {route === 'community' && <CommunityPage />}
      {route === 'analytics' && <AnalyticsPage />}
      {route === 'achievements' && <AchievementsPage />}
      {route === 'settings' && <SettingsPage onNavigate={setRoute} />}
    </AppShell>
  );
}

export default function App() {
  const [publicPortfolioUid, setPublicPortfolioUid] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    const param = new URLSearchParams(window.location.search).get('portfolio');
    return param && /^[a-zA-Z0-9_-]{3,128}$/.test(param) ? param : null;
  });

  const openPublicPortfolio = (uid: string) => {
    const url = new URL(window.location.href);
    url.searchParams.set('portfolio', uid);
    window.history.replaceState({}, '', url.toString());
    setPublicPortfolioUid(uid);
  };

  const exitPublicPortfolio = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('portfolio');
    window.history.replaceState({}, '', url.toString());
    setPublicPortfolioUid(null);
  };

  return (
    <ErrorBoundary>
      {publicPortfolioUid ? (
        <PublicPortfolioPage uid={publicPortfolioUid} onExitPublicView={exitPublicPortfolio} />
      ) : (
        <AuthProvider>
          <CommandCenterRouter onPreviewPortfolio={openPublicPortfolio} />
        </AuthProvider>
      )}
    </ErrorBoundary>
  );
}
