import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { WorkspaceProvider, useWorkspace } from './context/WorkspaceContext';
import { AuthGate } from './components/AuthGate';
import { Sidebar } from './components/Sidebar';
import { SignatureLogo } from './components/SignatureLogo';
import { DashboardView } from './views/DashboardView';
import { WorksheetView } from './views/WorksheetView';
import { DailyTrackerView } from './views/DailyTrackerView';
import { ProjectsView } from './views/ProjectsView';
import { SharingTrackerView } from './views/SharingTrackerView';
import { FocusModeView } from './views/FocusModeView';
import { AnalyticsView } from './views/AnalyticsView';
import { AchievementsView } from './views/AchievementsView';
import { WeeklyReviewView } from './views/WeeklyReviewView';
import { SettingsView } from './views/SettingsView';

const PAGE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  ws1: 'Worksheet 1 · Discover the Real World',
  ws2: 'Worksheet 2 · Find Your Gaps',
  ws3: 'Worksheet 3 · The 90-Day Proof Plan',
  ws4: 'Worksheet 4 · Your Unfair Combination',
  ws5: 'Worksheet 5 · 12 Months of Building',
  ws6: 'Worksheet 6 · Design Your Week',
  daily: 'Daily Tracker',
  projects: 'Project Shipping',
  sharing: 'Sharing Tracker',
  focus: 'Focus Mode',
  analytics: 'Progress & Analytics',
  achievements: 'Achievements',
  'weekly-review': 'Weekly Review',
  settings: 'Settings',
};

const WorkspaceShell: React.FC = () => {
  const { user, authReady, dataLoading, activePage, savingState, toasts, dismissToast } = useWorkspace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#0B0B0B] flex flex-col items-center justify-center gap-4">
        <SignatureLogo size={64} animate />
        <span className="text-xs text-[#767676]">Loading workspace...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardView />;
      case 'ws1':
      case 'ws2':
      case 'ws3':
      case 'ws4':
      case 'ws5':
      case 'ws6':
        return <WorksheetView wsId={activePage} />;
      case 'daily':
        return <DailyTrackerView />;
      case 'projects':
        return <ProjectsView />;
      case 'sharing':
        return <SharingTrackerView />;
      case 'focus':
        return <FocusModeView />;
      case 'analytics':
        return <AnalyticsView />;
      case 'achievements':
        return <AchievementsView />;
      case 'weekly-review':
        return <WeeklyReviewView />;
      case 'settings':
        return <SettingsView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F3ED] flex">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean Minimal Top Bar */}
        <header className="sticky top-0 z-30 h-14 bg-[#0B0B0B]/95 backdrop-blur-sm border-b border-[#D4AF37]/14 px-5 md:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden flex items-center">
              <SignatureLogo size={26} showFlourish={false} />
            </div>
            <span className="text-xs text-[#A5A5A5] truncate">
              {PAGE_LABELS[activePage] || 'Dashboard'}
            </span>
          </div>

          <div className="text-xs text-[#767676] whitespace-nowrap shrink-0">
            {savingState === 'saving' ? 'Saving...' : savingState === 'saved' ? 'Saved' : ''}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-5 py-8 md:px-10 md:py-10">
          {dataLoading ? (
            <div className="max-w-5xl mx-auto space-y-4">
              <div className="h-10 w-64 bg-[#151515] rounded animate-pulse" />
              <div className="h-24 w-full bg-[#151515] rounded animate-pulse" />
              <div className="h-64 w-full bg-[#151515] rounded animate-pulse" />
            </div>
          ) : (
            renderPage()
          )}
        </main>
      </div>

      {/* Subtle Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm no-print">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`px-4 py-3 rounded-lg border text-xs flex items-center justify-between gap-3 bg-[#151515] animate-gold-in ${
                t.tone === 'error'
                  ? 'border-[#8B2E2E] text-[#F5B7B7]'
                  : t.tone === 'gold'
                    ? 'border-[#D4AF37]/50 text-[#F0D98A]'
                    : 'border-[#F5F3ED]/15 text-[#F5F3ED]'
              }`}
            >
              <span>{t.message}</span>
              <button type="button" onClick={() => dismissToast(t.id)} className="text-[#767676] hover:text-[#F5F3ED] cursor-pointer" aria-label="Dismiss notification">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceProvider>
        <WorkspaceShell />
      </WorkspaceProvider>
    </ErrorBoundary>
  );
}
