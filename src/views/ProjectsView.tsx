import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Download,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportProjectsCalendarPdf } from '../lib/exportUtils';
import type { ProjectDoc, ProjectStatus } from '../types';
import { createBlankId, normalizeUrl, PROJECT_STATUSES } from '../types';

export const ProjectsView: React.FC = () => {
  const { projects, saveProject, selectedProjectId, setSelectedProjectId, notify } = useWorkspace();
  const [filter, setFilter] = useState<'All' | ProjectStatus>('All');
  const [celebratingId, setCelebratingId] = useState<string | null>(null);

  const selectedProject = selectedProjectId
    ? projects.find((p) => p.id === selectedProjectId) ?? null
    : null;

  const [draft, setDraft] = useState<ProjectDoc | null>(selectedProject);
  const [newMilestone, setNewMilestone] = useState('');

  useEffect(() => {
    setDraft(selectedProject ? { ...selectedProject, milestones: [...(selectedProject.milestones || [])] } : null);
  }, [selectedProjectId, selectedProject]);

  const filtered = filter === 'All' ? projects : projects.filter((p) => p.status === filter);
  const shippedCount = projects.filter((p) => p.status === 'Shipped').length;

  const handleSaveDetail = async () => {
    if (!draft) return;
    const wasShipped = selectedProject?.status === 'Shipped';
    await saveProject(draft);
    if (!wasShipped && draft.status === 'Shipped') {
      setCelebratingId(draft.id);
      window.setTimeout(() => setCelebratingId(null), 2600);
    } else {
      notify('Project saved.');
    }
  };

  const addMilestone = () => {
    if (!draft || !newMilestone.trim()) return;
    setDraft({
      ...draft,
      milestones: [...draft.milestones, { id: createBlankId(), title: newMilestone.trim(), done: false }],
    });
    setNewMilestone('');
  };

  // Detail View
  if (draft) {
    const doneMs = draft.milestones.filter((m) => m.done).length;
    const msPct = draft.milestones.length > 0 ? Math.round((doneMs / draft.milestones.length) * 100) : 0;

    return (
      <div className={`max-w-4xl mx-auto space-y-8 animate-gold-in ${celebratingId === draft.id ? 'ring-1 ring-[#D4AF37] rounded-xl p-4 bg-[#D4AF37]/[0.03]' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#D4AF37]/20">
          <button
            type="button"
            onClick={() => setSelectedProjectId(null)}
            className="inline-flex items-center gap-2 text-xs text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to 12-Month Calendar</span>
          </button>
          <button type="button" onClick={handleSaveDetail} className="btn-gold px-5 py-2 text-xs cursor-pointer">
            Save project
          </button>
        </div>

        <header className="space-y-2">
          <div className="text-xs font-mono text-[#D4AF37] tabular-nums">
            Month {draft.monthIndex} of 12 · {draft.status}
          </div>
          <input
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            placeholder="Project title"
            maxLength={200}
            className="bg-transparent border-b border-[#D4AF37]/30 focus:border-[#D4AF37] focus:outline-none w-full font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED] py-1"
          />
          {draft.status === 'Shipped' && (
            <p className="text-xs text-[#F0D98A] pt-1">
              Project shipped — recorded toward your annual shipping milestone.
            </p>
          )}
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1.5">Progress Status</label>
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value as ProjectStatus })}
              className="input-luxury w-full px-3.5 py-2.5 text-sm"
            >
              {PROJECT_STATUSES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1.5">Monthly Deadline</label>
            <input
              type="date"
              value={draft.deadline}
              onChange={(e) => setDraft({ ...draft, deadline: e.target.value })}
              className="input-luxury w-full px-3.5 py-2.5 text-sm tabular-nums"
            />
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">Problem Being Solved</label>
            <textarea
              rows={3}
              value={draft.problem}
              onChange={(e) => setDraft({ ...draft, problem: e.target.value })}
              className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y"
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">Target Users</label>
              <textarea
                rows={2}
                value={draft.targetUsers}
                onChange={(e) => setDraft({ ...draft, targetUsers: e.target.value })}
                className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">Skills Demonstrated</label>
              <textarea
                rows={2}
                value={draft.skillsDemonstrated}
                onChange={(e) => setDraft({ ...draft, skillsDemonstrated: e.target.value })}
                className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y"
              />
            </div>
          </div>
        </div>

        {/* Milestones */}
        <section className="surface-panel rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Project Milestones</h2>
              <p className="text-xs text-[#767676] tabular-nums mt-0.5">{doneMs} of {draft.milestones.length} completed ({msPct}%)</p>
            </div>
          </div>
          <div className="h-1 w-full bg-[#242424] rounded-full overflow-hidden">
            <div className="h-full bg-[#D4AF37] transition-all duration-300" style={{ width: `${msPct}%` }} />
          </div>
          <div className="flex gap-2">
            <input
              value={newMilestone}
              onChange={(e) => setNewMilestone(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addMilestone())}
              placeholder="Add a milestone..."
              className="input-luxury flex-1 px-3.5 py-2 text-xs"
            />
            <button type="button" onClick={addMilestone} className="btn-ghost-gold inline-flex items-center gap-1 px-3.5 py-2 text-xs cursor-pointer">
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
          {draft.milestones.length > 0 && (
            <ul className="divide-y divide-[#F5F3ED]/8">
              {draft.milestones.map((m) => (
                <li key={m.id} className="py-2.5 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        milestones: draft.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)),
                      })
                    }
                    className="flex items-center gap-3 text-left flex-1 cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        m.done ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0B]' : 'border-[#D4AF37]/40'
                      }`}
                    >
                      {m.done && <Check className="w-3 h-3" />}
                    </span>
                    <span className={`text-sm ${m.done ? 'line-through text-[#767676]' : 'text-[#F5F3ED]'}`}>{m.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, milestones: draft.milestones.filter((x) => x.id !== m.id) })}
                    className="p-1 text-[#767676] hover:text-[#E59B9B] cursor-pointer"
                    aria-label="Remove milestone"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Links */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { label: 'GitHub Repository URL', key: 'githubUrl' as const },
            { label: 'Live Deployment URL', key: 'liveUrl' as const },
            { label: 'Documentation URL', key: 'docsUrl' as const },
          ].map((item) => (
            <div key={item.key}>
              <label className="block text-xs text-[#A5A5A5] mb-1.5">{item.label}</label>
              <div className="flex gap-1.5">
                <input
                  value={draft[item.key]}
                  onChange={(e) => setDraft({ ...draft, [item.key]: e.target.value })}
                  placeholder="https://"
                  className="input-luxury w-full px-3 py-2 text-xs"
                />
                {draft[item.key].trim() && (
                  <a
                    href={normalizeUrl(draft[item.key])}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-ghost-gold px-2.5 flex items-center justify-center shrink-0"
                    aria-label={`Open ${item.label}`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </section>

        <div>
          <label className="block text-sm font-medium text-[#F5F3ED] mb-1.5">Feedback &amp; User-Testing Notes</label>
          <textarea
            rows={4}
            value={draft.feedbackNotes}
            onChange={(e) => setDraft({ ...draft, feedbackNotes: e.target.value })}
            className="input-luxury w-full px-3.5 py-2.5 text-sm resize-y"
          />
        </div>
      </div>
    );
  }

  // Calendar Overview
  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-gold-in">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#D4AF37]/20">
        <div>
          <div className="text-xs text-[#D4AF37] mb-1 tabular-nums">{shippedCount} of 12 shipped</div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED]">
            12-Month Project Shipping
          </h1>
          <p className="text-sm text-[#A5A5A5] mt-1">Select any month slot to define deliverables, milestones, links, and testing notes.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            exportProjectsCalendarPdf(projects);
            notify('Exported 12-month project calendar as PDF.');
          }}
          className="btn-ghost-gold inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export PDF</span>
        </button>
      </header>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#151515] border border-[#D4AF37]/16 rounded-lg w-fit">
        {(['All', ...PROJECT_STATUSES] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={`px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              filter === st ? 'bg-[#D4AF37] text-[#0B0B0B] font-semibold' : 'text-[#A5A5A5] hover:text-[#F5F3ED]'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Project Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((p) => {
          const doneMs = (p.milestones || []).filter((m) => m.done).length;
          const totalMs = (p.milestones || []).length;
          const isShipped = p.status === 'Shipped';
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProjectId(p.id)}
              className={`rounded-lg p-6 text-left transition-colors cursor-pointer flex flex-col justify-between gap-5 ${
                isShipped
                  ? 'bg-[#1D1D1D] border border-[#D4AF37]/50'
                  : 'surface-panel hover:border-[#D4AF37]/42'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[#D4AF37] tabular-nums">Month {String(p.monthIndex).padStart(2, '0')}</span>
                  <span className={isShipped ? 'text-[#F0D98A] font-medium' : 'text-[#A5A5A5]'}>{p.status}</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-[#F5F3ED] leading-snug">
                  {p.title.trim() || 'Untitled Project'}
                </h3>
                <p className="text-xs text-[#767676] line-clamp-2 leading-relaxed">
                  {p.problem.trim() || 'Click to add problem statement, skills, links, and milestones.'}
                </p>
              </div>
              <div className="pt-3 border-t border-[#F5F3ED]/8 flex items-center justify-between text-[11px] text-[#A5A5A5] tabular-nums">
                <span>{p.deadline || 'No deadline'}</span>
                <span>{totalMs > 0 ? `${doneMs}/${totalMs} milestones` : 'No milestones'}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
