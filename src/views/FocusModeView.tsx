import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Save, Trash2 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { TaskCategory } from '../types';
import { getTodayISO, TASK_CATEGORIES } from '../types';

type TimerMode = 'focus' | 'shortBreak' | 'longBreak' | 'custom';

export const FocusModeView: React.FC = () => {
  const { tasks, projects, sessions, logFocusSession, deleteFocusSession } = useWorkspace();
  const [mode, setMode] = useState<TimerMode>('focus');
  const [customMins, setCustomMins] = useState(45);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [category, setCategory] = useState<TaskCategory>('Deep Work');
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [sessionLabel, setSessionLabel] = useState('');
  const [notes, setNotes] = useState('');
  const [isIndependentCoding, setIsIndependentCoding] = useState(false);

  const intervalRef = useRef<number | null>(null);

  const getTargetMinutes = (m: TimerMode, custom: number) => {
    if (m === 'focus') return 25;
    if (m === 'shortBreak') return 5;
    if (m === 'longBreak') return 15;
    return Math.min(240, Math.max(1, custom));
  };

  const switchMode = (nextMode: TimerMode) => {
    setRunning(false);
    setMode(nextMode);
    setSecondsLeft(getTargetMinutes(nextMode, customMins) * 60);
    setElapsedSeconds(0);
  };

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
      setElapsedSeconds((e) => e + 1);
    }, 1000);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running]);

  const totalTargetSeconds = getTargetMinutes(mode, customMins) * 60;
  const progressPct = totalTargetSeconds > 0 ? Math.min(100, ((totalTargetSeconds - secondsLeft) / totalTargetSeconds) * 100) : 0;

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const handleLogSession = async () => {
    const durationMinutes = Math.max(1, Math.round((elapsedSeconds > 0 ? elapsedSeconds : totalTargetSeconds) / 60));
    const linkedTask = tasks.find((t) => t.id === selectedTaskId);
    await logFocusSession({
      date: getTodayISO(),
      mode,
      category,
      durationMinutes,
      taskId: selectedTaskId,
      projectId: selectedProjectId,
      label: sessionLabel.trim() || linkedTask?.title || `${category} Session`,
      notes,
      isIndependentCoding,
    });
    setRunning(false);
    setElapsedSeconds(0);
    setSecondsLeft(totalTargetSeconds);
    setNotes('');
    setSessionLabel('');
  };

  const todaySessions = useMemo(() => sessions.filter((s) => s.date === getTodayISO()), [sessions]);
  const todayFocusTotal = todaySessions
    .filter((s) => s.mode !== 'shortBreak' && s.mode !== 'longBreak')
    .reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-gold-in">
      <header className="text-center space-y-2 pb-4 border-b border-[#D4AF37]/16">
        <div className="text-xs text-[#D4AF37] tabular-nums">Today&apos;s focused time: {todayFocusTotal} min</div>
        <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED]">Focus Mode</h1>
      </header>

      {/* Mode Switcher */}
      <div className="flex flex-wrap justify-center gap-1.5 p-1 bg-[#151515] border border-[#D4AF37]/18 rounded-lg w-fit mx-auto">
        {[
          { id: 'focus' as const, label: 'Pomodoro (25m)' },
          { id: 'shortBreak' as const, label: 'Short Break (5m)' },
          { id: 'longBreak' as const, label: 'Long Break (15m)' },
          { id: 'custom' as const, label: 'Custom' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => switchMode(item.id)}
            className={`px-3.5 py-1.5 text-xs rounded-md cursor-pointer transition-colors whitespace-nowrap ${
              mode === item.id ? 'bg-[#D4AF37] text-[#0B0B0B] font-semibold' : 'text-[#A5A5A5] hover:text-[#F5F3ED]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Minimal Black & Gold Timer Ring */}
      <section className="flex flex-col items-center py-6 space-y-6">
        <div className="relative w-64 h-64 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 220 220">
            <circle cx="110" cy="110" r="100" fill="none" stroke="#1D1D1D" strokeWidth="4" />
            <circle
              cx="110"
              cy="110"
              r="100"
              fill="none"
              stroke="#D4AF37"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 100}
              strokeDashoffset={2 * Math.PI * 100 * (1 - progressPct / 100)}
              style={{ transition: 'stroke-dashoffset 400ms linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="font-mono text-5xl font-medium text-[#F5F3ED] tabular-nums tracking-tight">
              {mins}:{secs}
            </div>
            <div className="text-xs text-[#D4AF37] mt-2">
              {running ? 'In session' : secondsLeft === 0 ? 'Complete' : 'Ready'}
            </div>
          </div>
        </div>

        {mode === 'custom' && (
          <div className="flex items-center gap-3 text-xs text-[#A5A5A5]">
            <label htmlFor="custom-mins">Minutes:</label>
            <input
              id="custom-mins"
              type="number"
              min={1}
              max={240}
              value={customMins}
              onChange={(e) => {
                const v = Math.min(240, Math.max(1, Number(e.target.value) || 1));
                setCustomMins(v);
                if (!running) {
                  setSecondsLeft(v * 60);
                  setElapsedSeconds(0);
                }
              }}
              className="input-luxury w-20 px-2.5 py-1.5 text-xs tabular-nums text-center"
            />
          </div>
        )}

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="btn-gold inline-flex items-center gap-2 px-7 py-2.5 text-sm cursor-pointer"
          >
            {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            <span>{running ? 'Pause' : 'Start'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(totalTargetSeconds);
              setElapsedSeconds(0);
            }}
            className="btn-ghost-gold inline-flex items-center gap-1.5 px-4 py-2.5 text-xs cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleLogSession}
            className="btn-ghost-gold inline-flex items-center gap-1.5 px-4 py-2.5 text-xs cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save session</span>
          </button>
        </div>
      </section>

      {/* Session Context & Notes */}
      <section className="surface-panel rounded-lg p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Session Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1">Session Label</label>
            <input value={sessionLabel} onChange={(e) => setSessionLabel(e.target.value)} placeholder="What are you focusing on?" className="input-luxury w-full px-3.5 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1">Category</label>
            <select value={category} onChange={(e) => setCategory(e.target.value as TaskCategory)} className="input-luxury w-full px-3 py-2 text-xs">
              {TASK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1">Link to Task (updates actual minutes)</label>
            <select value={selectedTaskId} onChange={(e) => setSelectedTaskId(e.target.value)} className="input-luxury w-full px-3 py-2 text-xs">
              <option value="">None</option>
              {tasks.filter((t) => t.status === 'pending').slice(0, 40).map((t) => (
                <option key={t.id} value={t.id}>{t.date} · {t.title}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1">Link to Project</label>
            <select value={selectedProjectId} onChange={(e) => setSelectedProjectId(e.target.value)} className="input-luxury w-full px-3 py-2 text-xs">
              <option value="">None</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>Month {p.monthIndex}: {p.title || '(Untitled)'}</option>
              ))}
            </select>
          </div>
        </div>
        <label className="inline-flex items-center gap-2.5 text-xs text-[#A5A5A5] cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={isIndependentCoding}
            onChange={(e) => setIsIndependentCoding(e.target.checked)}
            className="accent-[#D4AF37]"
          />
          <span>Independent coding session (no tutorial walkthrough)</span>
        </label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Record what happened during this session..."
          className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y"
        />
      </section>

      {/* Recent Sessions */}
      <section className="space-y-3">
        <h2 className="font-display text-2xl font-semibold text-[#F5F3ED] border-b border-[#F5F3ED]/10 pb-2">
          Recorded Sessions
        </h2>
        {sessions.length === 0 ? (
          <p className="text-sm text-[#767676]">No sessions logged yet.</p>
        ) : (
          <ul className="divide-y divide-[#F5F3ED]/8 border border-[#D4AF37]/16 rounded-lg bg-[#151515] overflow-hidden">
            {sessions.slice(0, 12).map((s) => (
              <li key={s.id} className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs">
                <div className="min-w-0">
                  <div className="text-[#F5F3ED] truncate">{s.label || s.category}</div>
                  <div className="text-[11px] text-[#767676] tabular-nums mt-0.5">
                    {s.date} · {s.category}{s.isIndependentCoding ? ' · Independent coding' : ''}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-[#F0D98A] tabular-nums">{s.durationMinutes} min</span>
                  <button type="button" onClick={() => deleteFocusSession(s.id)} className="text-[#767676] hover:text-[#E59B9B] cursor-pointer" aria-label="Delete session">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
