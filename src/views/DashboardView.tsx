import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Check,
  Plus,
  Timer,
  FolderKanban,
  BookOpenCheck,
  PenLine,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { SignatureLogo } from '../components/SignatureLogo';
import { formatLongDate, getISOWeekId, getTodayISO, WORKSHEET_META } from '../types';

export const DashboardView: React.FC = () => {
  const {
    profile,
    saveProfile,
    worksheets,
    tasks,
    updateTask,
    projects,
    sessions,
    reviews,
    contentPosts,
    gamification,
    setActivePage,
    setSelectedProjectId,
  } = useWorkspace();

  const today = getTodayISO();
  const currentWeek = getISOWeekId();

  const [focusDraft, setFocusDraft] = useState(profile.dailyFocus);
  const [editingFocus, setEditingFocus] = useState(false);

  const todayTasks = useMemo(() => tasks.filter((t) => t.date === today), [tasks, today]);
  const todayCompleted = todayTasks.filter((t) => t.status === 'completed').length;
  const learningPriority = todayTasks.find((t) => t.category === 'Learning' && t.status === 'pending');
  const sharingToday = contentPosts.filter((p) => p.publishDate === today || p.status === 'Scheduled').slice(0, 2);

  const workbookAvg = useMemo(() => {
    if (worksheets.length === 0) return 0;
    return Math.round(worksheets.reduce((s, w) => s + w.completionPct, 0) / worksheets.length);
  }, [worksheets]);

  // Weekly progress (last 7 days completed / planned)
  const weeklyStats = useMemo(() => {
    const now = new Date();
    const dates = new Set<string>();
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      dates.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }
    const weekTasks = tasks.filter((t) => dates.has(t.date));
    const weekDone = weekTasks.filter((t) => t.status === 'completed').length;
    const focusMins = sessions
      .filter((s) => dates.has(s.date) && s.mode !== 'shortBreak' && s.mode !== 'longBreak')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    return {
      planned: weekTasks.length,
      completed: weekDone,
      pct: weekTasks.length > 0 ? Math.round((weekDone / weekTasks.length) * 100) : 0,
      focusHours: (focusMins / 60).toFixed(1),
    };
  }, [tasks, sessions]);

  // Current active monthly project (first In Progress / Testing / Planning, else Month 1)
  const currentProject = useMemo(() => {
    const active = projects.find((p) => p.status === 'In Progress' || p.status === 'Testing' || p.status === 'Planning');
    return active || projects.find((p) => p.title.trim().length > 0) || projects[0];
  }, [projects]);

  const nextMilestone = currentProject?.milestones?.find((m) => !m.done) ?? null;
  const hasCurrentWeekReview = reviews.some((r) => r.weekId === currentWeek);

  const greetingName = profile.displayName.trim();
  const hour = new Date().getHours();
  const salutation = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const handleSaveFocus = async () => {
    await saveProfile({ dailyFocus: focusDraft.trim() });
    setEditingFocus(false);
  };

  return (
    <div className="space-y-10 max-w-6xl mx-auto animate-gold-in">
      {/* Welcome Hero Section */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[#D4AF37]/20">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-3 text-xs text-[#A5A5A5]">
            <SignatureLogo size={26} showFlourish={false} />
            <span aria-hidden="true">·</span>
            <span>{formatLongDate(today)}</span>
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED] leading-tight [text-wrap:balance]">
            {greetingName ? `${salutation}, ${greetingName}` : salutation}
          </h1>

          {editingFocus ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <input
                type="text"
                value={focusDraft}
                onChange={(e) => setFocusDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSaveFocus();
                  if (e.key === 'Escape') {
                    setFocusDraft(profile.dailyFocus);
                    setEditingFocus(false);
                  }
                }}
                placeholder="Write today's single focus..."
                maxLength={300}
                className="input-luxury px-3 py-2 text-sm flex-1 min-w-[240px]"
                autoFocus
              />
              <button type="button" onClick={handleSaveFocus} className="btn-gold px-4 py-2 text-xs cursor-pointer">
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setFocusDraft(profile.dailyFocus);
                  setEditingFocus(false);
                }}
                className="btn-ghost-gold px-3 py-2 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setFocusDraft(profile.dailyFocus);
                setEditingFocus(true);
              }}
              className="group flex items-center gap-2 text-left text-sm text-[#A5A5A5] hover:text-[#F0D98A] transition-colors cursor-pointer"
            >
              <span>
                {profile.dailyFocus.trim()
                  ? profile.dailyFocus
                  : 'Set your daily focus — click here to define what matters most today'}
              </span>
              <PenLine className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 shrink-0" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setActivePage('daily')}
          className="btn-gold inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm cursor-pointer whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add a task</span>
        </button>
      </section>

      {/* Progress Overview KPI Strip */}
      <section aria-label="Progress overview" className="grid grid-cols-2 lg:grid-cols-5 gap-px bg-[#D4AF37]/15 border border-[#D4AF37]/18 rounded-lg overflow-hidden">
        {[
          { label: 'Workbook Completion', value: `${workbookAvg}%`, sub: `${worksheets.filter((w) => w.completionPct >= 100).length} of 6 complete` },
          { label: 'Current Level', value: gamification.currentLevel.name, sub: `${gamification.levelProgressPct}% to next level` },
          { label: 'XP Earned', value: gamification.totalXp.toLocaleString(), sub: 'From real activity' },
          { label: 'Current Streak', value: `${gamification.currentDailyStreak}d`, sub: `Longest ${gamification.longestDailyStreak}d` },
          { label: 'Weekly Progress', value: `${weeklyStats.pct}%`, sub: `${weeklyStats.completed}/${weeklyStats.planned} tasks · ${weeklyStats.focusHours}h` },
        ].map((metric) => (
          <div key={metric.label} className="bg-[#151515] px-5 py-4">
            <div className="text-xs text-[#A5A5A5] mb-1.5">{metric.label}</div>
            <div className="font-display text-2xl font-semibold text-[#F0D98A] tabular-nums leading-tight truncate">
              {metric.value}
            </div>
            <div className="text-[11px] text-[#767676] mt-1 tabular-nums truncate">{metric.sub}</div>
          </div>
        ))}
      </section>

      {/* Main Two-Column Grid: Today's Priorities + Project Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Today's Priorities */}
        <section className="lg:col-span-7 space-y-5">
          <div className="flex items-baseline justify-between border-b border-[#F5F3ED]/10 pb-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#F5F3ED]">Today&apos;s Priorities</h2>
              <p className="text-xs text-[#767676] mt-0.5 tabular-nums">
                {todayCompleted} of {todayTasks.length} completed today
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('daily')}
              className="text-xs text-[#D4AF37] hover:text-[#F0D98A] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>Open Daily Tracker</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {todayTasks.length === 0 ? (
            <div className="surface-panel rounded-lg p-8 text-center">
              <p className="text-sm text-[#A5A5A5] mb-4">
                No tasks logged for today yet. Add your first real task to begin tracking execution.
              </p>
              <button
                type="button"
                onClick={() => setActivePage('daily')}
                className="btn-ghost-gold px-4 py-2 text-xs cursor-pointer"
              >
                Plan today&apos;s work
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-[#F5F3ED]/8 border border-[#D4AF37]/16 rounded-lg bg-[#151515] overflow-hidden">
              {todayTasks.slice(0, 6).map((task) => {
                const done = task.status === 'completed';
                return (
                  <li key={task.id} className="flex items-center justify-between gap-4 px-5 py-3.5 hover:bg-[#1D1D1D] transition-colors">
                    <button
                      type="button"
                      onClick={() => updateTask(task.id, { status: done ? 'pending' : 'completed' })}
                      className="flex items-center gap-3.5 min-w-0 text-left cursor-pointer flex-1"
                    >
                      <span
                        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          done ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0B]' : 'border-[#D4AF37]/40 hover:border-[#D4AF37]'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="min-w-0">
                        <div className={`text-sm truncate ${done ? 'line-through text-[#767676]' : 'text-[#F5F3ED]'}`}>
                          {task.title}
                        </div>
                        <div className="text-[11px] text-[#767676] mt-0.5 tabular-nums">
                          {task.category} · {task.priority} · {task.estimatedMinutes}m est
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Learning & Sharing Summary Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="surface-panel rounded-lg p-5">
              <div className="text-xs text-[#A5A5A5] mb-1.5">Learning Priority</div>
              <p className="text-sm text-[#F5F3ED]">
                {learningPriority ? learningPriority.title : 'No pending learning task today.'}
              </p>
            </div>
            <div className="surface-panel rounded-lg p-5">
              <div className="text-xs text-[#A5A5A5] mb-1.5">Sharing Commitment</div>
              <p className="text-sm text-[#F5F3ED]">
                {sharingToday.length > 0
                  ? `${sharingToday[0].title} · ${sharingToday[0].platform}`
                  : 'No posts scheduled for today.'}
              </p>
            </div>
          </div>
        </section>

        {/* Project Overview + Quick Actions */}
        <section className="lg:col-span-5 space-y-6">
          <div className="space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#F5F3ED]/10 pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#F5F3ED]">Current Project</h2>
              <button
                type="button"
                onClick={() => setActivePage('projects')}
                className="text-xs text-[#D4AF37] hover:text-[#F0D98A] inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>All 12 months</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="surface-card rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between text-xs text-[#A5A5A5]">
                <span className="tabular-nums">Month {currentProject.monthIndex}</span>
                <span className="text-[#F0D98A]">{currentProject.status}</span>
              </div>
              <h3 className="font-display text-xl font-semibold text-[#F5F3ED]">
                {currentProject.title.trim() || 'No project defined yet'}
              </h3>
              <p className="text-sm text-[#A5A5A5] leading-relaxed">
                {currentProject.problem.trim() || 'Open the Project Shipping dashboard to define your problem statement, target users, and milestones.'}
              </p>
              <div className="pt-3 border-t border-[#F5F3ED]/8 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#767676]">Deadline</span>
                  <span className="text-[#F5F3ED] tabular-nums">{currentProject.deadline || 'Not set'}</span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#767676] shrink-0">Next milestone</span>
                  <span className="text-[#F5F3ED] truncate">{nextMilestone ? nextMilestone.title : 'None remaining'}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedProjectId(currentProject.id);
                  setActivePage('projects');
                }}
                className="btn-ghost-gold w-full py-2 text-xs cursor-pointer"
              >
                Update project progress
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="space-y-3">
            <h3 className="text-xs font-medium text-[#767676] tracking-wide">Quick Actions</h3>
            <div className="divide-y divide-[#F5F3ED]/8 border border-[#D4AF37]/16 rounded-lg bg-[#151515] overflow-hidden">
              {[
                { label: 'Start a focus session', icon: Timer, target: 'focus' as const },
                { label: 'Complete daily reflection', icon: PenLine, target: 'daily' as const },
                { label: 'Update project progress', icon: FolderKanban, target: 'projects' as const },
                { label: hasCurrentWeekReview ? 'View weekly review' : 'Open weekly review', icon: BookOpenCheck, target: 'weekly-review' as const },
              ].map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={() => setActivePage(action.target)}
                    className="w-full flex items-center justify-between px-4 py-3 text-sm text-[#F5F3ED] hover:bg-[#1D1D1D] hover:text-[#F0D98A] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="w-4 h-4 text-[#D4AF37]" />
                      <span>{action.label}</span>
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-[#767676]" />
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Workbook Journey Strip */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between border-b border-[#F5F3ED]/10 pb-3">
          <h2 className="font-display text-2xl font-semibold text-[#F5F3ED]">The Six-Worksheet Journey</h2>
          <span className="text-xs text-[#767676] hidden sm:inline">
            Discover → Gaps → Proof → Combination → Ship → Execute
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {worksheets.map((ws) => {
            const meta = WORKSHEET_META[ws.id];
            return (
              <button
                key={ws.id}
                type="button"
                onClick={() => setActivePage(ws.id)}
                className="surface-panel hover:border-[#D4AF37]/45 transition-colors rounded-lg p-5 text-left cursor-pointer group"
              >
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-xs font-mono tabular-nums text-[#D4AF37]">
                    Worksheet {String(meta.number).padStart(2, '0')}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#A5A5A5]">
                    {ws.completionPct}%
                  </span>
                </div>
                <div className="font-display text-lg font-semibold text-[#F5F3ED] group-hover:text-[#F0D98A] transition-colors">
                  {meta.title}
                </div>
                <p className="text-xs text-[#767676] mt-1 line-clamp-1">{meta.subtitle}</p>
                <div className="h-0.5 w-full bg-[#242424] mt-4 overflow-hidden">
                  <div className="h-full bg-[#D4AF37] transition-all duration-300" style={{ width: `${ws.completionPct}%` }} />
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
