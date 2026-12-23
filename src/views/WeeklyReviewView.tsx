import React, { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportWeeklyReportPdf } from '../lib/exportUtils';
import type { DayOfWeek, TaskCategory, WeeklyBlock } from '../types';
import { DAYS_OF_WEEK, getISOWeekId, TASK_CATEGORIES } from '../types';

const PLANNER_CATEGORIES: TaskCategory[] = ['Deep Work', 'Learning', 'Project', 'Sharing', 'Recovery', 'Exercise', 'Personal'];

export const WeeklyReviewView: React.FC = () => {
  const {
    tasks,
    reviews,
    saveWeeklyReview,
    weeklyBlocks,
    saveWeeklyBlock,
    deleteWeeklyBlock,
    notify,
  } = useWorkspace();

  const [weekId, setWeekId] = useState(getISOWeekId());
  const existingReview = useMemo(() => reviews.find((r) => r.weekId === weekId), [reviews, weekId]);

  const [whatWorked, setWhatWorked] = useState('');
  const [whatDidntWork, setWhatDidntWork] = useState('');
  const [completedSummary, setCompletedSummary] = useState('');
  const [changeNextWeek, setChangeNextWeek] = useState('');
  const [shippedSomething, setShippedSomething] = useState(false);
  const [shippedDetail, setShippedDetail] = useState('');

  // Planner block creation
  const [bDay, setBDay] = useState<DayOfWeek>('Monday');
  const [bTitle, setBTitle] = useState('');
  const [bCategory, setBCategory] = useState<TaskCategory>('Deep Work');
  const [bStart, setBStart] = useState(9);
  const [bDuration, setBDuration] = useState(1.5);
  const [dragBlockId, setDragBlockId] = useState<string | null>(null);

  useEffect(() => {
    setWhatWorked(existingReview?.whatWorked || '');
    setWhatDidntWork(existingReview?.whatDidntWork || '');
    setCompletedSummary(existingReview?.completedSummary || '');
    setChangeNextWeek(existingReview?.changeNextWeek || '');
    setShippedSomething(Boolean(existingReview?.shippedSomething));
    setShippedDetail(existingReview?.shippedDetail || '');
  }, [weekId, existingReview?.weekId, existingReview?.whatWorked, existingReview?.whatDidntWork, existingReview?.completedSummary, existingReview?.changeNextWeek, existingReview?.shippedSomething, existingReview?.shippedDetail]);

  // Planned vs Completed for selected ISO week
  const weekComparison = useMemo(() => {
    const matched = tasks.filter((t) => {
      const [y, m, d] = t.date.split('-').map(Number);
      if (!y || !m || !d) return false;
      return getISOWeekId(new Date(y, m - 1, d)) === weekId;
    });
    return {
      planned: matched.length,
      completed: matched.filter((t) => t.status === 'completed').length,
      skipped: matched.filter((t) => t.status === 'skipped').length,
    };
  }, [tasks, weekId]);

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveWeeklyReview({
      weekId,
      whatWorked,
      whatDidntWork,
      completedSummary,
      changeNextWeek,
      shippedSomething,
      shippedDetail,
      plannedCount: weekComparison.planned,
      completedCount: weekComparison.completed,
    });
  };

  const handleAddBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bTitle.trim()) return;
    await saveWeeklyBlock({
      day: bDay,
      startHour: bStart,
      durationHours: bDuration,
      category: bCategory,
      title: bTitle.trim(),
      notes: '',
    });
    setBTitle('');
    notify('Added block to weekly schedule.');
  };

  const handleDropOnDay = async (targetDay: DayOfWeek) => {
    if (!dragBlockId) return;
    const block = weeklyBlocks.find((b) => b.id === dragBlockId);
    setDragBlockId(null);
    if (!block || block.day === targetDay) return;
    await saveWeeklyBlock({ ...block, day: targetDay });
    notify(`Moved "${block.title}" to ${targetDay}.`, 'neutral');
  };

  const formatHour = (h: number) => {
    const hr = Math.floor(h);
    const min = Math.round((h - hr) * 60);
    return `${String(hr).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-gold-in">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#D4AF37]/20">
        <div>
          <div className="text-xs text-[#D4AF37] mb-1">Weekly Architecture &amp; Reflection</div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED]">
            Weekly Planning &amp; Review
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={weekId}
            onChange={(e) => setWeekId(e.target.value.toUpperCase())}
            className="input-luxury px-3 py-2 text-xs font-mono w-28 text-center"
            aria-label="ISO Week ID"
          />
          {existingReview && (
            <button
              type="button"
              onClick={() => exportWeeklyReportPdf(existingReview)}
              className="btn-ghost-gold inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          )}
        </div>
      </header>

      {/* Drag-and-Drop Weekly Planner (Worksheet 6 Execution) */}
      <section className="space-y-5">
        <div className="border-b border-[#F5F3ED]/10 pb-2">
          <h2 className="font-display text-2xl font-semibold text-[#F5F3ED]">Monday–Sunday Schedule</h2>
          <p className="text-xs text-[#767676] mt-0.5">Add time blocks and drag them between days to adjust your week.</p>
        </div>

        <form onSubmit={handleAddBlock} className="surface-panel rounded-lg p-4 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[180px]">
            <label className="block text-[11px] text-[#A5A5A5] mb-1">Block Title</label>
            <input value={bTitle} onChange={(e) => setBTitle(e.target.value)} required placeholder="e.g. Deep coding block" className="input-luxury w-full px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] text-[#A5A5A5] mb-1">Day</label>
            <select value={bDay} onChange={(e) => setBDay(e.target.value as DayOfWeek)} className="input-luxury px-3 py-2 text-xs">
              {DAYS_OF_WEEK.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#A5A5A5] mb-1">Category</label>
            <select value={bCategory} onChange={(e) => setBCategory(e.target.value as TaskCategory)} className="input-luxury px-3 py-2 text-xs">
              {PLANNER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] text-[#A5A5A5] mb-1">Start Hour</label>
            <input type="number" step={0.5} min={0} max={23.5} value={bStart} onChange={(e) => setBStart(Number(e.target.value))} className="input-luxury w-20 px-2.5 py-2 text-xs tabular-nums" />
          </div>
          <div>
            <label className="block text-[11px] text-[#A5A5A5] mb-1">Hours</label>
            <input type="number" step={0.25} min={0.25} max={12} value={bDuration} onChange={(e) => setBDuration(Number(e.target.value))} className="input-luxury w-20 px-2.5 py-2 text-xs tabular-nums" />
          </div>
          <button type="submit" className="btn-gold inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {DAYS_OF_WEEK.map((day) => {
            const blocks = weeklyBlocks
              .filter((b) => b.day === day)
              .sort((a, b) => a.startHour - b.startHour);
            return (
              <div
                key={day}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropOnDay(day)}
                className="surface-panel rounded-lg p-3 min-h-[180px] space-y-2.5"
              >
                <div className="text-xs font-medium text-[#F0D98A] border-b border-[#F5F3ED]/8 pb-1.5">
                  {day.slice(0, 3)}
                </div>
                {blocks.length === 0 ? (
                  <p className="text-[11px] text-[#555555]">Drop block here</p>
                ) : (
                  blocks.map((bl: WeeklyBlock) => (
                    <div
                      key={bl.id}
                      draggable
                      onDragStart={() => setDragBlockId(bl.id)}
                      className="p-2.5 rounded bg-[#1D1D1D] border border-[#D4AF37]/20 cursor-grab active:cursor-grabbing space-y-1 group"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <span className="text-xs text-[#F5F3ED] font-medium leading-tight">{bl.title}</span>
                        <button
                          type="button"
                          onClick={() => deleteWeeklyBlock(bl.id)}
                          className="text-[#767676] hover:text-[#E59B9B] opacity-70 group-hover:opacity-100 cursor-pointer shrink-0"
                          aria-label="Remove block"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                      <div className="text-[10px] text-[#A5A5A5] tabular-nums">
                        {formatHour(bl.startHour)} · {bl.durationHours}h · {bl.category}
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Planned vs Completed Comparison */}
      <section className="grid grid-cols-3 gap-px bg-[#D4AF37]/15 border border-[#D4AF37]/18 rounded-lg overflow-hidden">
        <div className="bg-[#151515] px-5 py-4">
          <div className="text-xs text-[#A5A5A5]">Planned Tasks ({weekId})</div>
          <div className="font-display text-3xl text-[#F5F3ED] tabular-nums mt-1">{weekComparison.planned}</div>
        </div>
        <div className="bg-[#151515] px-5 py-4">
          <div className="text-xs text-[#A5A5A5]">Completed Tasks</div>
          <div className="font-display text-3xl text-[#F0D98A] tabular-nums mt-1">{weekComparison.completed}</div>
        </div>
        <div className="bg-[#151515] px-5 py-4">
          <div className="text-xs text-[#A5A5A5]">Completion Rate</div>
          <div className="font-display text-3xl text-[#F0D98A] tabular-nums mt-1">
            {weekComparison.planned > 0 ? Math.round((weekComparison.completed / weekComparison.planned) * 100) : 0}%
          </div>
        </div>
      </section>

      {/* Weekly Review Form */}
      <form onSubmit={handleSaveReview} className="space-y-6">
        <div className="flex items-center justify-between border-b border-[#F5F3ED]/10 pb-2">
          <h2 className="font-display text-2xl font-semibold text-[#F5F3ED]">Weekly Review ({weekId})</h2>
          <button type="submit" className="btn-gold px-5 py-2 text-xs cursor-pointer">
            Save weekly review
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">What worked?</label>
            <textarea rows={4} value={whatWorked} onChange={(e) => setWhatWorked(e.target.value)} className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">What didn&apos;t work?</label>
            <textarea rows={4} value={whatDidntWork} onChange={(e) => setWhatDidntWork(e.target.value)} className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">What did I complete?</label>
            <textarea rows={4} value={completedSummary} onChange={(e) => setCompletedSummary(e.target.value)} className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y" />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">What will I change next week?</label>
            <textarea rows={4} value={changeNextWeek} onChange={(e) => setChangeNextWeek(e.target.value)} className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y" />
          </div>
        </div>
        <div className="surface-panel rounded-lg p-5 space-y-3">
          <label className="inline-flex items-center gap-2.5 text-sm text-[#F5F3ED] cursor-pointer">
            <input
              type="checkbox"
              checked={shippedSomething}
              onChange={(e) => setShippedSomething(e.target.checked)}
              className="accent-[#D4AF37]"
            />
            <span>Did I ship something this week?</span>
          </label>
          {shippedSomething && (
            <input
              value={shippedDetail}
              onChange={(e) => setShippedDetail(e.target.value)}
              placeholder="What did you ship?"
              className="input-luxury w-full px-3.5 py-2 text-sm"
            />
          )}
        </div>
      </form>

      {/* Past Reviews */}
      {reviews.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-xs font-medium text-[#A5A5A5]">Past Weekly Reviews</h3>
          <div className="divide-y divide-[#F5F3ED]/8 border border-[#D4AF37]/16 rounded-lg bg-[#151515]">
            {reviews.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setWeekId(r.weekId)}
                className="w-full px-5 py-3 flex items-center justify-between text-xs hover:bg-[#1D1D1D] cursor-pointer text-left"
              >
                <span className="font-mono text-[#F0D98A]">{r.weekId}</span>
                <span className="text-[#A5A5A5] tabular-nums">
                  {r.completedCount}/{r.plannedCount} tasks · {r.shippedSomething ? 'Shipped' : 'No ship logged'}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
