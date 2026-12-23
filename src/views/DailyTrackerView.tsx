import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Plus,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportDailyReportPdf } from '../lib/exportUtils';
import type {
  DailyTask,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '../types';
import {
  formatLongDate,
  getTodayISO,
  TASK_CATEGORIES,
  TASK_PRIORITIES,
} from '../types';

export const DailyTrackerView: React.FC = () => {
  const {
    tasks,
    addTask,
    updateTask,
    deleteTask,
    reflections,
    saveReflection,
    sessions,
    projects,
    profile,
    toggleRestDay,
    notify,
  } = useWorkspace();

  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  // Task form state
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Deep Work');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [estimatedMinutes, setEstimatedMinutes] = useState(45);
  const [projectId, setProjectId] = useState('');

  // Reflection state
  const currentReflection = useMemo(
    () => reflections.find((r) => r.date === selectedDate),
    [reflections, selectedDate],
  );
  const [learned, setLearned] = useState('');
  const [built, setBuilt] = useState('');
  const [struggled, setStruggled] = useState('');
  const [accomplished, setAccomplished] = useState('');
  const [improveTomorrow, setImproveTomorrow] = useState('');

  useEffect(() => {
    setLearned(currentReflection?.learned || '');
    setBuilt(currentReflection?.built || '');
    setStruggled(currentReflection?.struggled || '');
    setAccomplished(currentReflection?.accomplished || '');
    setImproveTomorrow(currentReflection?.improveTomorrow || '');
  }, [selectedDate, currentReflection?.learned, currentReflection?.built, currentReflection?.struggled, currentReflection?.accomplished, currentReflection?.improveTomorrow]);

  const dayTasks = useMemo(
    () => tasks.filter((t) => t.date === selectedDate),
    [tasks, selectedDate],
  );

  const daySessions = useMemo(
    () => sessions.filter((s) => s.date === selectedDate),
    [sessions, selectedDate],
  );

  const isRestDay = profile.restDays.includes(selectedDate) || Boolean(currentReflection?.isRestDay);

  // Daily summary calculations strictly from real tasks & focus sessions
  const summary = useMemo(() => {
    const completed = dayTasks.filter((t) => t.status === 'completed');
    const minutesFor = (cats: TaskCategory[]) => {
      const fromSess = daySessions
        .filter((s) => s.mode !== 'shortBreak' && s.mode !== 'longBreak' && cats.includes(s.category))
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      const fromTasks = completed
        .filter((t) => cats.includes(t.category))
        .reduce((sum, t) => sum + (t.actualMinutes > 0 ? t.actualMinutes : t.estimatedMinutes), 0);
      return Math.max(fromSess, fromTasks);
    };

    const focusedMins = minutesFor(['Deep Work', 'Project', 'Learning']);
    return {
      completedCount: completed.length,
      totalCount: dayTasks.length,
      focusedMins,
      learningMins: minutesFor(['Learning']),
      projectMins: minutesFor(['Project']),
      sharingCount: completed.filter((t) => t.category === 'Sharing').length,
      recoveryMins: minutesFor(['Recovery', 'Exercise']),
    };
  }, [dayTasks, daySessions]);

  const resetForm = () => {
    setEditingTaskId(null);
    setTitle('');
    setDescription('');
    setCategory('Deep Work');
    setPriority('Medium');
    setEstimatedMinutes(45);
    setProjectId('');
  };

  const handleSubmitTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (editingTaskId) {
      await updateTask(editingTaskId, {
        title: title.trim(),
        description,
        category,
        priority,
        estimatedMinutes,
        projectId,
      });
      notify('Task updated.');
    } else {
      await addTask({
        date: selectedDate,
        title: title.trim(),
        description,
        category,
        priority,
        estimatedMinutes,
        actualMinutes: 0,
        status: 'pending',
        projectId,
      });
    }
    resetForm();
  };

  const startEdit = (t: DailyTask) => {
    setEditingTaskId(t.id);
    setTitle(t.title);
    setDescription(t.description);
    setCategory(t.category);
    setPriority(t.priority);
    setEstimatedMinutes(t.estimatedMinutes);
    setProjectId(t.projectId || '');
  };

  const setTaskStatus = (t: DailyTask, status: TaskStatus) => updateTask(t.id, { status });

  const handleSaveReflection = async () => {
    await saveReflection(selectedDate, {
      learned,
      built,
      struggled,
      accomplished,
      improveTomorrow,
      isRestDay,
    });
    notify('Daily reflection saved.');
  };

  // Calendar grid generation
  const activeDatesWithEntries = useMemo(() => {
    const s = new Set<string>();
    tasks.forEach((t) => {
      if (t.status === 'completed') s.add(t.date);
    });
    sessions.forEach((se) => s.add(se.date));
    reflections.forEach((r) => {
      if ([r.learned, r.built, r.struggled, r.accomplished, r.improveTomorrow].some((v) => v.trim())) {
        s.add(r.date);
      }
    });
    return s;
  }, [tasks, sessions, reflections]);

  const calendarDays = useMemo(() => {
    const first = new Date(calMonth.year, calMonth.month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Monday start
    const daysInMonth = new Date(calMonth.year, calMonth.month + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startOffset; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(`${calMonth.year}-${String(calMonth.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [calMonth]);

  const shiftMonth = (delta: number) => {
    setCalMonth((prev) => {
      const dt = new Date(prev.year, prev.month + delta, 1);
      return { year: dt.getFullYear(), month: dt.getMonth() };
    });
  };

  const monthHeading = new Date(calMonth.year, calMonth.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const formatMins = (m: number) => {
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r > 0 ? `${h}h ${r}m` : `${h}h`;
  };

  return (
    <div className="max-w-6xl mx-auto space-y-10 animate-gold-in">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#D4AF37]/20">
        <div>
          <div className="text-xs text-[#D4AF37] mb-1">Daily Execution</div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED]">
            Daily Tracker
          </h1>
          <p className="text-sm text-[#A5A5A5] mt-1">{formatLongDate(selectedDate)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => toggleRestDay(selectedDate)}
            className={`px-3.5 py-2 text-xs rounded-md border cursor-pointer transition-colors ${
              isRestDay
                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#F0D98A]'
                : 'btn-ghost-gold'
            }`}
          >
            {isRestDay ? 'Recovery Day Active' : 'Mark Recovery Day'}
          </button>
          <button
            type="button"
            onClick={() => {
              exportDailyReportPdf(selectedDate, dayTasks, daySessions, currentReflection);
              notify('Daily report PDF exported.');
            }}
            className="btn-ghost-gold inline-flex items-center gap-1.5 px-3.5 py-2 text-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
        </div>
      </header>

      {/* Daily Completion Summary Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-px bg-[#D4AF37]/15 border border-[#D4AF37]/18 rounded-lg overflow-hidden">
        {[
          { label: 'Tasks Completed', val: `${summary.completedCount}/${summary.totalCount}` },
          { label: 'Focused Work', val: formatMins(summary.focusedMins) },
          { label: 'Learning Time', val: formatMins(summary.learningMins) },
          { label: 'Project Building', val: formatMins(summary.projectMins) },
          { label: 'Sharing Activity', val: `${summary.sharingCount} done` },
          { label: 'Recovery / Exercise', val: formatMins(summary.recoveryMins) },
        ].map((item) => (
          <div key={item.label} className="bg-[#151515] px-4 py-3.5">
            <div className="text-[11px] text-[#767676] mb-1">{item.label}</div>
            <div className="font-mono text-base font-medium text-[#F0D98A] tabular-nums">{item.val}</div>
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Task Form + List + Reflection */}
        <div className="lg:col-span-8 space-y-10">
          {/* Add / Edit Task Form */}
          <form onSubmit={handleSubmitTask} className="surface-panel rounded-lg p-6 space-y-4 no-print">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">
                {editingTaskId ? 'Edit Task' : 'Add a Daily Task'}
              </h2>
              {editingTaskId && (
                <button type="button" onClick={resetForm} className="text-xs text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer">
                  Cancel edit
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task title"
                  maxLength={200}
                  required
                  className="input-luxury w-full px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Description or notes (optional)"
                  rows={2}
                  maxLength={2000}
                  className="input-luxury w-full px-3.5 py-2 text-sm resize-y"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value as TaskCategory)} className="input-luxury w-full px-3 py-2 text-xs">
                  {TASK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Priority</label>
                <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="input-luxury w-full px-3 py-2 text-xs">
                  {TASK_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Estimated Minutes</label>
                <input
                  type="number"
                  min={0}
                  max={1440}
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="input-luxury w-full px-3 py-2 text-xs tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs text-[#A5A5A5] mb-1">Linked Project (optional)</label>
                <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="input-luxury w-full px-3 py-2 text-xs">
                  <option value="">None</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      Month {p.monthIndex}: {p.title || '(Untitled)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button type="submit" className="btn-gold inline-flex items-center gap-1.5 px-5 py-2 text-xs cursor-pointer">
                <Plus className="w-3.5 h-3.5" />
                <span>{editingTaskId ? 'Update task' : 'Add task'}</span>
              </button>
            </div>
          </form>

          {/* Daily Task List */}
          <section className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-[#F5F3ED] border-b border-[#F5F3ED]/10 pb-2">
              Tasks for {selectedDate}
            </h2>
            {dayTasks.length === 0 ? (
              <div className="surface-panel rounded-lg p-8 text-center text-sm text-[#767676]">
                No tasks recorded on this date yet. Add as many or as few as you plan to execute.
              </div>
            ) : (
              <ul className="divide-y divide-[#F5F3ED]/8 border border-[#D4AF37]/16 rounded-lg bg-[#151515] overflow-hidden">
                {dayTasks.map((t) => {
                  const done = t.status === 'completed';
                  const skipped = t.status === 'skipped';
                  return (
                    <li key={t.id} className="px-5 py-4 flex items-start justify-between gap-4 hover:bg-[#1D1D1D] transition-colors">
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => setTaskStatus(t, done ? 'pending' : 'completed')}
                          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                            done ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0B]' : 'border-[#D4AF37]/40 hover:border-[#D4AF37]'
                          }`}
                          aria-label={done ? 'Mark pending' : 'Mark completed'}
                        >
                          {done && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <div className="min-w-0">
                          <div className={`text-sm ${done ? 'line-through text-[#767676]' : skipped ? 'line-through text-[#767676]/70 italic' : 'text-[#F5F3ED]'}`}>
                            {t.title}
                          </div>
                          {t.description && <p className="text-xs text-[#A5A5A5] mt-1 leading-relaxed">{t.description}</p>}
                          <div className="text-[11px] text-[#767676] mt-1.5 tabular-nums">
                            {t.category} · {t.priority} · Est {t.estimatedMinutes}m
                            {t.actualMinutes > 0 && ` · Actual ${t.actualMinutes}m`}
                            {` · ${t.status}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 no-print">
                        <button
                          type="button"
                          onClick={() => setTaskStatus(t, skipped ? 'pending' : 'skipped')}
                          className={`p-1.5 rounded cursor-pointer ${skipped ? 'text-[#F0D98A]' : 'text-[#767676] hover:text-[#F0D98A]'}`}
                          title={skipped ? 'Restore to pending' : 'Mark skipped'}
                          aria-label="Toggle skipped"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(t)}
                          className="p-1.5 text-[#767676] hover:text-[#F0D98A] cursor-pointer"
                          aria-label="Edit task"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteTask(t.id)}
                          className="p-1.5 text-[#767676] hover:text-[#E59B9B] cursor-pointer"
                          aria-label="Delete task"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Daily Reflection */}
          <section className="space-y-5">
            <div className="flex items-center justify-between border-b border-[#F5F3ED]/10 pb-2">
              <h2 className="font-display text-2xl font-semibold text-[#F5F3ED]">Daily Reflection</h2>
              <button type="button" onClick={handleSaveReflection} className="btn-gold px-4 py-1.5 text-xs cursor-pointer no-print">
                Save reflection
              </button>
            </div>
            <div className="space-y-4">
              {[
                { label: 'What did I learn today?', value: learned, set: setLearned },
                { label: 'What did I build today?', value: built, set: setBuilt },
                { label: 'What did I struggle with?', value: struggled, set: setStruggled },
                { label: 'What did I accomplish?', value: accomplished, set: setAccomplished },
                { label: 'What should I improve tomorrow?', value: improveTomorrow, set: setImproveTomorrow },
              ].map((q) => (
                <div key={q.label}>
                  <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">{q.label}</label>
                  <textarea
                    value={q.value}
                    onChange={(e) => q.set(e.target.value)}
                    rows={3}
                    maxLength={3000}
                    className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right: Calendar Navigator */}
        <aside className="lg:col-span-4 space-y-6 no-print">
          <div className="surface-panel rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#F5F3ED]">{monthHeading}</h3>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => shiftMonth(-1)} className="p-1.5 text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer" aria-label="Previous month">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => shiftMonth(1)} className="p-1.5 text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer" aria-label="Next month">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[#767676]">
              {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d) => (
                <div key={d} className="py-1">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((dateStr, idx) => {
                if (!dateStr) return <div key={`empty-${idx}`} />;
                const dayNum = Number(dateStr.slice(8, 10));
                const isSelected = dateStr === selectedDate;
                const isToday = dateStr === getTodayISO();
                const hasActivity = activeDatesWithEntries.has(dateStr);
                const rest = profile.restDays.includes(dateStr);
                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`h-9 rounded text-xs tabular-nums transition-colors cursor-pointer relative ${
                      isSelected
                        ? 'bg-[#D4AF37] text-[#0B0B0B] font-semibold'
                        : hasActivity
                          ? 'bg-[#D4AF37]/15 text-[#F0D98A] hover:bg-[#D4AF37]/25'
                          : rest
                            ? 'bg-[#242424] text-[#A5A5A5] border border-[#D4AF37]/25'
                            : 'text-[#A5A5A5] hover:bg-[#1D1D1D] hover:text-[#F5F3ED]'
                    } ${isToday && !isSelected ? 'ring-1 ring-[#D4AF37]/60' : ''}`}
                  >
                    {dayNum}
                  </button>
                );
              })}
            </div>
            <div className="pt-3 border-t border-[#F5F3ED]/8 flex items-center justify-between text-[11px] text-[#767676]">
              <span>Highlighted: active entries</span>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  setCalMonth({ year: now.getFullYear(), month: now.getMonth() });
                  setSelectedDate(getTodayISO());
                }}
                className="text-[#D4AF37] hover:text-[#F0D98A] cursor-pointer"
              >
                Today
              </button>
            </div>
          </div>

          {/* Recorded sessions on this date */}
          <div className="surface-panel rounded-lg p-5 space-y-3">
            <h3 className="text-xs font-medium text-[#A5A5A5]">Focus Sessions on {selectedDate}</h3>
            {daySessions.length === 0 ? (
              <p className="text-xs text-[#767676]">No focus sessions logged on this date.</p>
            ) : (
              <ul className="divide-y divide-[#F5F3ED]/8">
                {daySessions.map((s) => (
                  <li key={s.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <div className="text-[#F5F3ED] truncate">{s.label || s.category}</div>
                      <div className="text-[11px] text-[#767676]">{s.category}</div>
                    </div>
                    <span className="font-mono text-[#F0D98A] tabular-nums shrink-0">{s.durationMinutes}m</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
