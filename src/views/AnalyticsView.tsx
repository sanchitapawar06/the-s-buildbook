import React, { useMemo } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,
  Cell,
} from 'recharts';
import { useWorkspace } from '../context/WorkspaceContext';
import type { Ws4Data } from '../types';
import { PROJECT_STATUSES, WORKSHEET_META } from '../types';

export const AnalyticsView: React.FC = () => {
  const { worksheets, getWorksheetData, tasks, sessions, projects, gamification } = useWorkspace();

  const metrics = useMemo(() => {
    const overallWorkbook = worksheets.length
      ? Math.round(worksheets.reduce((s, w) => s + w.completionPct, 0) / worksheets.length)
      : 0;
    const completedTasks = tasks.filter((t) => t.status === 'completed');
    const taskRate = tasks.length > 0 ? Math.round((completedTasks.length / tasks.length) * 100) : 0;

    // Weekly consistency (% of last 7 days with real activity)
    const now = new Date();
    let activeLast7 = 0;
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      if (gamification.activeDatesSet.has(iso)) activeLast7++;
    }
    const weeklyConsistency = Math.round((activeLast7 / 7) * 100);

    const focusMins = sessions
      .filter((s) => s.mode !== 'shortBreak' && s.mode !== 'longBreak')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    const learningMins = sessions
      .filter((s) => s.mode !== 'shortBreak' && s.mode !== 'longBreak' && s.category === 'Learning')
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    const buildingMins = sessions
      .filter((s) => s.mode !== 'shortBreak' && s.mode !== 'longBreak' && (s.category === 'Project' || s.category === 'Deep Work'))
      .reduce((sum, s) => sum + s.durationMinutes, 0);

    const shippedCount = projects.filter((p) => p.status === 'Shipped').length;
    const ws4 = getWorksheetData('ws4').data as unknown as Ws4Data;
    const verifiedSkillsCount = Array.isArray(ws4.skillRatings)
      ? ws4.skillRatings.filter((s) => s.skill?.trim() && s.verifiedProof).length
      : 0;

    return {
      overallWorkbook,
      taskRate,
      weeklyConsistency,
      totalFocusedHours: (focusMins / 60).toFixed(1),
      learningHours: (learningMins / 60).toFixed(1),
      buildingHours: (buildingMins / 60).toFixed(1),
      learningMins,
      buildingMins,
      shippedCount,
      verifiedSkillsCount,
      monthlyShipPct: Math.round((shippedCount / 12) * 100),
    };
  }, [worksheets, tasks, sessions, projects, gamification.activeDatesSet, getWorksheetData]);

  // Weekly activity chart (last 7 days)
  const weeklyChartData = useMemo(() => {
    const out: { label: string; completed: number; focusMins: number }[] = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      out.push({
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        completed: tasks.filter((t) => t.date === iso && t.status === 'completed').length,
        focusMins: sessions
          .filter((s) => s.date === iso && s.mode !== 'shortBreak' && s.mode !== 'longBreak')
          .reduce((sum, s) => sum + s.durationMinutes, 0),
      });
    }
    return out;
  }, [tasks, sessions]);

  // Monthly productivity (last 6 months)
  const monthlyChartData = useMemo(() => {
    const out: { month: string; hours: number; tasksDone: number }[] = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const prefix = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
      const mins = sessions
        .filter((s) => s.date.startsWith(prefix) && s.mode !== 'shortBreak' && s.mode !== 'longBreak')
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      const done = tasks.filter((t) => t.date.startsWith(prefix) && t.status === 'completed').length;
      out.push({
        month: dt.toLocaleDateString('en-US', { month: 'short' }),
        hours: Number((mins / 60).toFixed(1)),
        tasksDone: done,
      });
    }
    return out;
  }, [sessions, tasks]);

  // Project status distribution
  const projectStatusData = useMemo(
    () =>
      PROJECT_STATUSES.map((st) => ({
        status: st,
        count: projects.filter((p) => p.status === st).length,
      })),
    [projects],
  );

  // Learning vs Building data
  const learnVsBuild = useMemo(
    () => [
      { label: 'Learning', hours: Number((metrics.learningMins / 60).toFixed(1)) },
      { label: 'Building / Deep Work', hours: Number((metrics.buildingMins / 60).toFixed(1)) },
    ],
    [metrics.learningMins, metrics.buildingMins],
  );

  // GitHub-style daily consistency heatmap (last 16 weeks = 112 days)
  const heatmapWeeks = useMemo(() => {
    const today = new Date();
    const totalDays = 16 * 7;
    const cells: { date: string; score: number }[] = [];
    for (let i = totalDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const tCount = tasks.filter((t) => t.date === iso && t.status === 'completed').length;
      const sCount = sessions.filter((s) => s.date === iso && s.mode !== 'shortBreak' && s.mode !== 'longBreak').length;
      const activeBonus = gamification.activeDatesSet.has(iso) ? 1 : 0;
      cells.push({ date: iso, score: tCount + sCount || activeBonus });
    }
    const cols: { date: string; score: number }[][] = [];
    for (let c = 0; c < cells.length; c += 7) cols.push(cells.slice(c, c + 7));
    return cols;
  }, [tasks, sessions, gamification.activeDatesSet]);

  const heatColor = (score: number) => {
    if (score === 0) return 'bg-[#1D1D1D]';
    if (score === 1) return 'bg-[#D4AF37]/25';
    if (score <= 3) return 'bg-[#D4AF37]/55';
    return 'bg-[#D4AF37]';
  };

  const tooltipStyle = {
    backgroundColor: '#151515',
    border: '1px solid rgba(212,175,55,0.35)',
    borderRadius: '6px',
    fontSize: '12px',
    color: '#F5F3ED',
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-gold-in">
      <header className="pb-6 border-b border-[#D4AF37]/20">
        <div className="text-xs text-[#D4AF37] mb-1">Calculated strictly from recorded activity</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED]">
          Progress &amp; Analytics
        </h1>
      </header>

      {/* Primary Metrics Grid */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-px bg-[#D4AF37]/15 border border-[#D4AF37]/18 rounded-lg overflow-hidden">
        {[
          { label: 'Workbook Completion', val: `${metrics.overallWorkbook}%` },
          { label: 'Task Completion Rate', val: `${metrics.taskRate}%` },
          { label: 'Weekly Consistency', val: `${metrics.weeklyConsistency}%` },
          { label: 'Current Streak', val: `${gamification.currentDailyStreak}d` },
          { label: 'Focused Hours', val: `${metrics.totalFocusedHours}h` },
          { label: 'Learning Hours', val: `${metrics.learningHours}h` },
          { label: 'Project-Building Hours', val: `${metrics.buildingHours}h` },
          { label: 'Projects Completed', val: `${metrics.shippedCount} / 12` },
          { label: 'Verified Skills Proof', val: `${metrics.verifiedSkillsCount}` },
          { label: 'Monthly Shipping Progress', val: `${metrics.monthlyShipPct}%` },
        ].map((m) => (
          <div key={m.label} className="bg-[#151515] px-4 py-4">
            <div className="text-[11px] text-[#767676] mb-1">{m.label}</div>
            <div className="font-display text-2xl font-semibold text-[#F0D98A] tabular-nums">{m.val}</div>
          </div>
        ))}
      </section>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="surface-panel rounded-lg p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Weekly Activity</h2>
            <p className="text-xs text-[#767676]">Completed tasks over the last 7 days</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,243,237,0.06)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#A5A5A5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#767676', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="completed" name="Tasks completed" fill="#D4AF37" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-panel rounded-lg p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Monthly Productivity</h2>
            <p className="text-xs text-[#767676]">Recorded focused hours over the last 6 months</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,243,237,0.06)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#A5A5A5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#767676', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Area type="monotone" dataKey="hours" name="Focus hours" stroke="#D4AF37" fill="rgba(212,175,55,0.16)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="surface-panel rounded-lg p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Project Completion Breakdown</h2>
            <p className="text-xs text-[#767676]">12 monthly projects by current status</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={projectStatusData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,243,237,0.06)" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fill: '#767676', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="status" width={88} tick={{ fill: '#A5A5A5', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Projects" radius={[0, 3, 3, 0]}>
                  {projectStatusData.map((entry) => (
                    <Cell key={entry.status} fill={entry.status === 'Shipped' ? '#F0D98A' : '#D4AF37'} fillOpacity={entry.status === 'Not Started' ? 0.3 : 0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="surface-panel rounded-lg p-6 space-y-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Learning vs Building Time</h2>
            <p className="text-xs text-[#767676]">Hours logged in Focus Mode by category</p>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={learnVsBuild}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(245,243,237,0.06)" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#A5A5A5', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#767676', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="hours" name="Hours" radius={[3, 3, 0, 0]} barSize={56}>
                  <Cell fill="#A5A5A5" />
                  <Cell fill="#D4AF37" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Consistency Heatmap */}
      <section className="surface-panel rounded-lg p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Daily Consistency Heatmap</h2>
            <p className="text-xs text-[#767676]">Last 16 weeks of real recorded tasks, sessions, and reflections</p>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[#767676]">
            <span>Less</span>
            <span className="w-3 h-3 rounded-sm bg-[#1D1D1D]" />
            <span className="w-3 h-3 rounded-sm bg-[#D4AF37]/25" />
            <span className="w-3 h-3 rounded-sm bg-[#D4AF37]/55" />
            <span className="w-3 h-3 rounded-sm bg-[#D4AF37]" />
            <span>More</span>
          </div>
        </div>
        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1.5">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1.5">
                {week.map((cell) => (
                  <div
                    key={cell.date}
                    title={`${cell.date}: ${cell.score} recorded item(s)`}
                    className={`w-3.5 h-3.5 rounded-[2px] ${heatColor(cell.score)}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Worksheet Completion Progress */}
      <section className="surface-panel rounded-lg p-6 space-y-5">
        <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Worksheet Completion</h2>
        <div className="space-y-4">
          {worksheets.map((ws) => {
            const meta = WORKSHEET_META[ws.id];
            return (
              <div key={ws.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#F5F3ED]">
                    Worksheet {meta.number}: {meta.title}
                  </span>
                  <span className="font-mono text-[#F0D98A] tabular-nums">{ws.completionPct}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#242424] rounded-full overflow-hidden">
                  <div className="h-full bg-[#D4AF37] transition-all duration-300" style={{ width: `${ws.completionPct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
