import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Plus, Trash2, Edit3 } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import type { ContentPlatform, ContentPost, ContentStatus } from '../types';
import { CONTENT_PLATFORMS, CONTENT_STATUSES, getTodayISO, normalizeUrl } from '../types';

export const SharingTrackerView: React.FC = () => {
  const { contentPosts, saveContentPost, deleteContentPost, projects } = useWorkspace();
  const [view, setView] = useState<'list' | 'month' | 'week'>('list');
  const [platformFilter, setPlatformFilter] = useState<'All' | ContentPlatform>('All');
  const [calCursor, setCalCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  // Form
  const [editingId, setEditingId] = useState<string | null>(null);
  const [platform, setPlatform] = useState<ContentPlatform>('LinkedIn');
  const [title, setTitle] = useState('');
  const [idea, setIdea] = useState('');
  const [publishDate, setPublishDate] = useState('');
  const [status, setStatus] = useState<ContentStatus>('Idea');
  const [postUrl, setPostUrl] = useState('');
  const [projectId, setProjectId] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setPlatform('LinkedIn');
    setTitle('');
    setIdea('');
    setPublishDate('');
    setStatus('Idea');
    setPostUrl('');
    setProjectId('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveContentPost({
      id: editingId || undefined,
      platform,
      title: title.trim(),
      idea,
      publishDate,
      status,
      postUrl,
      projectId,
    });
    resetForm();
  };

  const startEdit = (p: ContentPost) => {
    setEditingId(p.id);
    setPlatform(p.platform);
    setTitle(p.title);
    setIdea(p.idea);
    setPublishDate(p.publishDate);
    setStatus(p.status);
    setPostUrl(p.postUrl);
    setProjectId(p.projectId);
  };

  const filtered = platformFilter === 'All' ? contentPosts : contentPosts.filter((p) => p.platform === platformFilter);

  const publishedLast7 = useMemo(() => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 7);
    const iso = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    return contentPosts.filter((p) => p.status === 'Published' && p.publishDate && p.publishDate >= iso).length;
  }, [contentPosts]);

  // Month grid
  const monthDays = useMemo(() => {
    const first = new Date(calCursor.year, calCursor.month, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const days = new Date(calCursor.year, calCursor.month + 1, 0).getDate();
    const cells: (string | null)[] = Array.from({ length: startOffset }, () => null);
    for (let d = 1; d <= days; d++) {
      cells.push(`${calCursor.year}-${String(calCursor.month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    }
    return cells;
  }, [calCursor]);

  // Current week Mon–Sun dates
  const weekDates = useMemo(() => {
    const now = new Date();
    const dayIdx = (now.getDay() + 6) % 7;
    const monday = new Date(now);
    monday.setDate(now.getDate() - dayIdx);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(monday);
      dt.setDate(monday.getDate() + i);
      return {
        label: dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }),
        iso: `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
      };
    });
  }, []);

  const monthLabel = new Date(calCursor.year, calCursor.month, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-gold-in">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[#D4AF37]/20">
        <div>
          <div className="text-xs text-[#D4AF37] mb-1 tabular-nums">
            {contentPosts.filter((p) => p.status === 'Published').length} published · {publishedLast7} in the last 7 days
          </div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED]">
            Sharing &amp; Content Tracker
          </h1>
          <p className="text-sm text-[#A5A5A5] mt-1">Plan, link, and track public proof across LinkedIn, Instagram, Twitter / X, and GitHub.</p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#151515] border border-[#D4AF37]/16 rounded-lg">
          {(['list', 'week', 'month'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setView(m)}
              className={`px-3 py-1.5 text-xs rounded-md capitalize cursor-pointer ${
                view === m ? 'bg-[#D4AF37] text-[#0B0B0B] font-semibold' : 'text-[#A5A5A5] hover:text-[#F5F3ED]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </header>

      {/* Add / Edit Post Form */}
      <form onSubmit={handleSubmit} className="surface-panel rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">
            {editingId ? 'Edit Content Item' : 'Add Content Idea'}
          </h2>
          {editingId && (
            <button type="button" onClick={resetForm} className="text-xs text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer">
              Cancel edit
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Post title or hook" className="input-luxury w-full px-3.5 py-2 text-sm" />
          </div>
          <select value={platform} onChange={(e) => setPlatform(e.target.value as ContentPlatform)} className="input-luxury px-3 py-2 text-xs">
            {CONTENT_PLATFORMS.map((pl) => <option key={pl} value={pl}>{pl}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value as ContentStatus)} className="input-luxury px-3 py-2 text-xs">
            {CONTENT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
          </select>
          <input type="date" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className="input-luxury px-3 py-2 text-xs tabular-nums" />
          <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="input-luxury px-3 py-2 text-xs">
            <option value="">No linked project</option>
            {projects.map((pr) => (
              <option key={pr.id} value={pr.id}>Month {pr.monthIndex}: {pr.title || '(Untitled)'}</option>
            ))}
          </select>
          <input value={postUrl} onChange={(e) => setPostUrl(e.target.value)} placeholder="Published URL (https://...)" className="input-luxury px-3 py-2 text-xs sm:col-span-2" />
          <textarea value={idea} onChange={(e) => setIdea(e.target.value)} rows={2} placeholder="Outline or notes" className="input-luxury px-3.5 py-2 text-xs sm:col-span-2 lg:col-span-4 resize-y" />
        </div>
        <div className="flex justify-end">
          <button type="submit" className="btn-gold inline-flex items-center gap-1.5 px-5 py-2 text-xs cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            <span>{editingId ? 'Update item' : 'Save idea'}</span>
          </button>
        </div>
      </form>

      {/* Platform Filters */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', ...CONTENT_PLATFORMS] as const).map((pl) => (
          <button
            key={pl}
            type="button"
            onClick={() => setPlatformFilter(pl)}
            className={`px-3 py-1.5 text-xs rounded-md border cursor-pointer transition-colors ${
              platformFilter === pl
                ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#F0D98A]'
                : 'border-[#F5F3ED]/10 text-[#A5A5A5] hover:text-[#F5F3ED]'
            }`}
          >
            {pl}
          </button>
        ))}
      </div>

      {/* Views */}
      {view === 'list' && (
        filtered.length === 0 ? (
          <div className="surface-panel rounded-lg p-10 text-center text-sm text-[#767676]">
            No content items added yet. Capture your first post idea above to start tracking consistency.
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#D4AF37]/18 rounded-lg bg-[#151515]">
            <table className="w-full text-left text-xs min-w-[700px]">
              <thead className="border-b border-[#D4AF37]/18 text-[#A5A5A5]">
                <tr>
                  <th className="py-3 px-4 font-medium">Title</th>
                  <th className="py-3 px-4 font-medium">Platform</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium">Project</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F3ED]/8">
                {filtered.map((p) => {
                  const linked = projects.find((pr) => pr.id === p.projectId);
                  return (
                    <tr key={p.id} className="hover:bg-[#1D1D1D]">
                      <td className="py-3 px-4">
                        <div className="text-[#F5F3ED] font-medium">{p.title}</div>
                        {p.idea && <div className="text-[11px] text-[#767676] line-clamp-1 mt-0.5">{p.idea}</div>}
                      </td>
                      <td className="py-3 px-4 text-[#A5A5A5]">{p.platform}</td>
                      <td className="py-3 px-4 text-[#A5A5A5] tabular-nums">{p.publishDate || 'Unscheduled'}</td>
                      <td className="py-3 px-4 text-[#F0D98A]">{p.status}</td>
                      <td className="py-3 px-4 text-[#767676]">{linked ? `M${linked.monthIndex}: ${linked.title || 'Untitled'}` : '—'}</td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {p.postUrl && (
                            <a href={normalizeUrl(p.postUrl)} target="_blank" rel="noreferrer" className="p-1.5 text-[#D4AF37] hover:text-[#F0D98A]" aria-label="Open published link">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button type="button" onClick={() => startEdit(p)} className="p-1.5 text-[#767676] hover:text-[#F0D98A] cursor-pointer" aria-label="Edit post">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => deleteContentPost(p.id)} className="p-1.5 text-[#767676] hover:text-[#E59B9B] cursor-pointer" aria-label="Delete post">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {view === 'week' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((d) => {
            const items = filtered.filter((p) => p.publishDate === d.iso);
            const isToday = d.iso === getTodayISO();
            return (
              <div key={d.iso} className={`surface-panel rounded-lg p-3.5 min-h-[160px] space-y-2.5 ${isToday ? 'border-[#D4AF37]/50' : ''}`}>
                <div className="text-[11px] text-[#A5A5A5] tabular-nums">{d.label}</div>
                {items.length === 0 ? (
                  <p className="text-[11px] text-[#555555]">—</p>
                ) : (
                  items.map((it) => (
                    <button key={it.id} type="button" onClick={() => startEdit(it)} className="w-full text-left p-2 rounded bg-[#1D1D1D] hover:bg-[#262626] cursor-pointer space-y-0.5">
                      <div className="text-xs text-[#F5F3ED] truncate">{it.title}</div>
                      <div className="text-[10px] text-[#D4AF37]">{it.platform} · {it.status}</div>
                    </button>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {view === 'month' && (
        <div className="surface-panel rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xl text-[#F5F3ED]">{monthLabel}</h3>
            <div className="flex gap-1">
              <button type="button" onClick={() => setCalCursor((c) => { const dt = new Date(c.year, c.month - 1, 1); return { year: dt.getFullYear(), month: dt.getMonth() }; })} className="p-1.5 text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer" aria-label="Previous month">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setCalCursor((c) => { const dt = new Date(c.year, c.month + 1, 1); return { year: dt.getFullYear(), month: dt.getMonth() }; })} className="p-1.5 text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer" aria-label="Next month">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-2 text-center text-[11px] text-[#767676]">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((wd) => <div key={wd}>{wd}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-2">
            {monthDays.map((iso, i) => {
              if (!iso) return <div key={`e-${i}`} />;
              const items = filtered.filter((p) => p.publishDate === iso);
              return (
                <div key={iso} className="min-h-[76px] p-2 rounded border border-[#F5F3ED]/6 bg-[#111111] space-y-1">
                  <div className="text-[11px] text-[#767676] tabular-nums">{Number(iso.slice(8, 10))}</div>
                  {items.map((it) => (
                    <button key={it.id} type="button" onClick={() => startEdit(it)} className="w-full text-left text-[10px] px-1.5 py-0.5 rounded bg-[#D4AF37]/15 text-[#F0D98A] truncate cursor-pointer">
                      {it.title}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
