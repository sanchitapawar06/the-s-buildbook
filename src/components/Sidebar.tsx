import React from 'react';
import {
  LayoutDashboard,
  Compass,
  SearchCheck,
  Target,
  Layers,
  Rocket,
  CalendarDays,
  CheckSquare,
  FolderKanban,
  Share2,
  Timer,
  BarChart3,
  Award,
  BookOpenCheck,
  Settings,
  X,
} from 'lucide-react';
import { SignatureLogo } from './SignatureLogo';
import { useWorkspace } from '../context/WorkspaceContext';
import type { NavPageId } from '../types';

interface NavGroup {
  label: string;
  items: { id: NavPageId; label: string; icon: React.ComponentType<{ className?: string }>; wsBadge?: string }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Workspace',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'daily', label: 'Daily Tracker', icon: CheckSquare },
      { id: 'focus', label: 'Focus Mode', icon: Timer },
    ],
  },
  {
    label: 'The Six Worksheets',
    items: [
      { id: 'ws1', label: 'Discover the Real World', icon: Compass, wsBadge: '01' },
      { id: 'ws2', label: 'Find Your Gaps', icon: SearchCheck, wsBadge: '02' },
      { id: 'ws3', label: 'The 90-Day Proof Plan', icon: Target, wsBadge: '03' },
      { id: 'ws4', label: 'Your Unfair Combination', icon: Layers, wsBadge: '04' },
      { id: 'ws5', label: '12 Months of Building', icon: Rocket, wsBadge: '05' },
      { id: 'ws6', label: 'Design Your Week', icon: CalendarDays, wsBadge: '06' },
    ],
  },
  {
    label: 'Execution & Output',
    items: [
      { id: 'projects', label: 'Project Shipping', icon: FolderKanban },
      { id: 'sharing', label: 'Sharing Tracker', icon: Share2 },
      { id: 'weekly-review', label: 'Weekly Review', icon: BookOpenCheck },
    ],
  },
  {
    label: 'Growth',
    items: [
      { id: 'analytics', label: 'Progress & Analytics', icon: BarChart3 },
      { id: 'achievements', label: 'Achievements', icon: Award },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activePage, setActivePage, setSelectedProjectId, worksheets, gamification } = useWorkspace();

  const handleSelect = (id: NavPageId) => {
    setActivePage(id);
    if (id !== 'projects') setSelectedProjectId(null);
    onCloseMobile();
  };

  const getWsPct = (id: NavPageId) => {
    const match = worksheets.find((w) => w.id === id);
    return match ? match.completionPct : 0;
  };

  const content = (
    <div className="flex flex-col h-full bg-[#111111] border-r border-[#D4AF37]/16 text-[#F5F3ED] w-[264px] shrink-0">
      {/* Brand Lockup */}
      <div className="px-5 pt-6 pb-5 flex items-center justify-between border-b border-[#D4AF37]/12">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer group"
        >
          <SignatureLogo size={42} showFlourish className="shrink-0 transition-transform duration-200 group-hover:scale-105" />
          <div className="min-w-0">
            <div className="font-display text-lg font-semibold leading-tight text-[#F5F3ED] truncate">
              Career OS
            </div>
            <div className="text-[11px] text-[#A5A5A5] truncate mt-0.5 tabular-nums">
              {gamification.currentLevel.name} · {gamification.totalXp} XP
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-6" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-[11px] font-medium text-[#767676] tracking-wide">
              {group.label}
            </div>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                const isWs = Boolean(item.wsBadge);
                const pct = isWs ? getWsPct(item.id) : 0;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-md text-[13px] transition-colors duration-150 cursor-pointer text-left ${
                        isActive
                          ? 'bg-[#D4AF37]/12 text-[#F0D98A] font-medium border border-[#D4AF37]/28'
                          : 'text-[#B5B5B5] hover:text-[#F5F3ED] hover:bg-[#1D1D1D] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#D4AF37]' : 'text-[#767676]'}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {isWs && (
                        <span className="text-[11px] font-mono tabular-nums text-[#767676] shrink-0">
                          {pct > 0 ? `${pct}%` : item.wsBadge}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Streak Bar */}
      <div className="px-5 py-4 border-t border-[#D4AF37]/12">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-[#A5A5A5]">Level Progress</span>
          <span className="font-mono tabular-nums text-[#F0D98A]">
            {gamification.levelProgressPct}%
          </span>
        </div>
        <div className="h-1 w-full bg-[#242424] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#D4AF37] transition-all duration-300"
            style={{ width: `${gamification.levelProgressPct}%` }}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#767676] tabular-nums">
          <span>Streak: {gamification.currentDailyStreak}d</span>
          <span>Best: {gamification.longestDailyStreak}d</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex h-screen sticky top-0 no-print">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/75" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
