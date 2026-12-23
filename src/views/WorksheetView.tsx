import React, { useEffect, useRef, useState } from 'react';
import { Plus, Trash2, ArrowDownToLine, Check } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { WorksheetShell } from '../components/WorksheetShell';
import type {
  ProjectStatus,
  SkillLevel,
  WorksheetId,
  Ws1Data,
  Ws2Data,
  Ws3Data,
  Ws4Data,
  Ws5Data,
  Ws6Data,
} from '../types';
import {
  computeWorksheetCompletion,
  createBlankId,
  PROJECT_STATUSES,
} from '../types';

const FieldLabel: React.FC<{ label: string; hint?: string }> = ({ label, hint }) => (
  <div className="mb-1.5">
    <label className="block text-sm font-medium text-[#F5F3ED]">{label}</label>
    {hint && <p className="text-xs text-[#767676] mt-0.5">{hint}</p>}
  </div>
);

const EditorialSection: React.FC<{ number: string; title: string; subtitle?: string; action?: React.ReactNode; children: React.ReactNode }> = ({
  number,
  title,
  subtitle,
  action,
  children,
}) => (
  <section className="space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#F5F3ED]/10 pb-3">
      <div>
        <div className="text-xs font-mono text-[#D4AF37] mb-1">Part {number}</div>
        <h2 className="font-display text-2xl font-semibold text-[#F5F3ED]">{title}</h2>
        {subtitle && <p className="text-xs text-[#A5A5A5] mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </section>
);

const TextAreaField: React.FC<{
  label: string;
  hint?: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
  placeholder?: string;
}> = ({ label, hint, value, onChange, rows = 4, placeholder = '' }) => (
  <div>
    <FieldLabel label={label} hint={hint} />
    <textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      rows={rows}
      placeholder={placeholder}
      className="input-luxury w-full px-3.5 py-2.5 text-sm leading-relaxed resize-y"
    />
  </div>
);

export const WorksheetView: React.FC<{ wsId: WorksheetId }> = ({ wsId }) => {
  const { getWorksheetData, saveWorksheet, resetWorksheet, saveProject, projects, notify } = useWorkspace();
  const stored = getWorksheetData(wsId);

  const [draft, setDraft] = useState<Record<string, unknown>>(stored.data);
  const [dirty, setDirty] = useState(false);
  const timerRef = useRef<number | null>(null);
  const loadedWsRef = useRef<WorksheetId>(wsId);
  const lastRemoteHash = useRef<string>(JSON.stringify(stored.data));

  // Sync when switching worksheets or receiving remote updates while clean
  useEffect(() => {
    const incomingHash = JSON.stringify(stored.data);
    if (loadedWsRef.current !== wsId) {
      loadedWsRef.current = wsId;
      setDraft(stored.data);
      setDirty(false);
      lastRemoteHash.current = incomingHash;
      if (timerRef.current) window.clearTimeout(timerRef.current);
      return;
    }
    if (!dirty && incomingHash !== lastRemoteHash.current) {
      setDraft(stored.data);
      lastRemoteHash.current = incomingHash;
    }
  }, [wsId, stored.data, dirty]);

  // Debounced auto-save (>= 1.2s)
  useEffect(() => {
    if (!dirty) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(async () => {
      const payload = draft;
      await saveWorksheet(wsId, payload);
      lastRemoteHash.current = JSON.stringify(payload);
      setDirty(false);
    }, 1200);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [dirty, draft, wsId, saveWorksheet]);

  const updateDraft = (next: Record<string, unknown>) => {
    setDraft(next);
    setDirty(true);
  };

  const handleSaveNow = async () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    await saveWorksheet(wsId, draft);
    lastRemoteHash.current = JSON.stringify(draft);
    setDirty(false);
    notify('Worksheet saved.');
  };

  const handleReset = async () => {
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setDirty(false);
    await resetWorksheet(wsId);
    const fresh = getWorksheetData(wsId).data;
    setDraft(fresh);
    lastRemoteHash.current = JSON.stringify(fresh);
  };

  const completionPct = computeWorksheetCompletion(wsId, draft);

  // Pull helpers
  const pullFromWs1 = () => {
    const ws1 = getWorksheetData('ws1').data as unknown as Ws1Data;
    const summary = [
      ws1.takeForwardTop3 && `Top Takeaways:\n${ws1.takeForwardTop3}`,
      ws1.takeForwardDirection && `Direction:\n${ws1.takeForwardDirection}`,
      ws1.honestGaps && `Honest Gaps:\n${ws1.honestGaps}`,
    ]
      .filter(Boolean)
      .join('\n\n');
    if (!summary) {
      notify('Worksheet 1 is still blank.', 'neutral');
      return;
    }
    updateDraft({ ...draft, broughtFromWs1: summary });
    notify('Pulled summary from Worksheet 1.');
  };

  const pullFromWs2 = () => {
    const ws2 = getWorksheetData('ws2').data as unknown as Ws2Data;
    const summary = [
      ws2.topRankedGaps && `Top Ranked Gaps:\n${ws2.topRankedGaps}`,
      ws2.singleHighestLeverageGap && `Highest-Leverage Gap:\n${ws2.singleHighestLeverageGap}`,
    ]
      .filter(Boolean)
      .join('\n\n');
    if (!summary) {
      notify('Worksheet 2 is still blank.', 'neutral');
      return;
    }
    updateDraft({ ...draft, broughtFromWs2: summary });
    notify('Pulled summary from Worksheet 2.');
  };

  const pullIntoWs5 = () => {
    const ws1 = getWorksheetData('ws1').data as unknown as Ws1Data;
    const ws2 = getWorksheetData('ws2').data as unknown as Ws2Data;
    const ws4 = getWorksheetData('ws4').data as unknown as Ws4Data;
    updateDraft({
      ...draft,
      targetDirection: ws1.takeForwardDirection || (draft.targetDirection as string) || '',
      coreGapsToClose: ws2.topRankedGaps || (draft.coreGapsToClose as string) || '',
      unfairCombination: ws4.unfairAdvantageStatement || (draft.unfairCombination as string) || '',
      skillAdd90Day: ws4.skillToAdd || (draft.skillAdd90Day as string) || '',
    });
    notify('Carried forward entries from Worksheets 1, 2, and 4.');
  };

  const syncWs5ToProjects = async () => {
    const d = draft as unknown as Ws5Data;
    let synced = 0;
    for (let i = 0; i < (d.projects12 || []).length; i++) {
      const row = d.projects12[i];
      if (!row.projectTitle?.trim() && !row.problemSolved?.trim() && !row.skillsProven?.trim() && row.status === 'Not Started' && !row.shipUrl?.trim()) {
        continue;
      }
      const existingProj = projects[i];
      await saveProject({
        ...existingProj,
        monthIndex: i + 1,
        title: row.projectTitle || existingProj.title,
        problem: row.problemSolved || existingProj.problem,
        skillsDemonstrated: row.skillsProven || existingProj.skillsDemonstrated,
        status: row.status || existingProj.status,
        liveUrl: row.shipUrl || existingProj.liveUrl,
      });
      synced++;
    }
    notify(synced > 0 ? `Synced ${synced} project row(s) to Project Shipping.` : 'Add at least one project entry first.', synced > 0 ? 'gold' : 'neutral');
  };

  return (
    <WorksheetShell
      wsId={wsId}
      data={draft}
      completionPct={completionPct}
      dirty={dirty}
      onSaveNow={handleSaveNow}
      onReset={handleReset}
    >
      {/* ===================== WORKSHEET 1 ===================== */}
      {wsId === 'ws1' && (() => {
        const d = draft as unknown as Ws1Data;
        const set = (patch: Partial<Ws1Data>) => updateDraft({ ...d, ...patch });
        const jobs = d.jobListings || [];
        const updateJob = (id: string, patch: Record<string, string>) =>
          set({ jobListings: jobs.map((j) => (j.id === id ? { ...j, ...patch } : j)) });
        const addJob = () =>
          set({
            jobListings: [
              ...jobs,
              { id: createBlankId(), roleTitle: '', company: '', link: '', mustHaveSkills: '', toolsStack: '', proofRequired: '', notes: '' },
            ],
          });
        const removeJob = (id: string) => set({ jobListings: jobs.filter((j) => j.id !== id) });

        return (
          <>
            <EditorialSection
              number="1"
              title="Job Market Intelligence"
              subtitle="Collect real job descriptions and record exactly what the market asks for."
              action={
                <button type="button" onClick={addJob} className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add listing</span>
                </button>
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <TextAreaField label="Target Roles" value={d.targetRoles} onChange={(v) => set({ targetRoles: v })} rows={2} />
                <TextAreaField label="Target Industries" value={d.targetIndustries} onChange={(v) => set({ targetIndustries: v })} rows={2} />
                <TextAreaField label="Target Locations / Mode" value={d.targetLocations} onChange={(v) => set({ targetLocations: v })} rows={2} />
              </div>

              <div className="overflow-x-auto border border-[#D4AF37]/18 rounded-lg bg-[#151515]">
                <table className="w-full text-left text-xs min-w-[820px]">
                  <thead className="border-b border-[#D4AF37]/18 text-[#A5A5A5]">
                    <tr>
                      <th className="py-3 px-3 font-medium">Role Title</th>
                      <th className="py-3 px-3 font-medium">Company</th>
                      <th className="py-3 px-3 font-medium">Must-Have Skills</th>
                      <th className="py-3 px-3 font-medium">Tools &amp; Stack</th>
                      <th className="py-3 px-3 font-medium">Proof Required</th>
                      <th className="py-3 px-3 font-medium">Notes</th>
                      <th className="py-3 px-2 w-10 no-print" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F3ED]/8">
                    {jobs.map((job) => (
                      <tr key={job.id} className="align-top">
                        <td className="p-2">
                          <input value={job.roleTitle} onChange={(e) => updateJob(job.id, { roleTitle: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" />
                        </td>
                        <td className="p-2">
                          <input value={job.company} onChange={(e) => updateJob(job.id, { company: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" />
                        </td>
                        <td className="p-2">
                          <textarea rows={2} value={job.mustHaveSkills} onChange={(e) => updateJob(job.id, { mustHaveSkills: e.target.value })} className="input-luxury w-full px-2.5 py-1.5 text-xs" />
                        </td>
                        <td className="p-2">
                          <textarea rows={2} value={job.toolsStack} onChange={(e) => updateJob(job.id, { toolsStack: e.target.value })} className="input-luxury w-full px-2.5 py-1.5 text-xs" />
                        </td>
                        <td className="p-2">
                          <textarea rows={2} value={job.proofRequired} onChange={(e) => updateJob(job.id, { proofRequired: e.target.value })} className="input-luxury w-full px-2.5 py-1.5 text-xs" />
                        </td>
                        <td className="p-2">
                          <textarea rows={2} value={job.notes} onChange={(e) => updateJob(job.id, { notes: e.target.value })} className="input-luxury w-full px-2.5 py-1.5 text-xs" />
                        </td>
                        <td className="p-2 text-center no-print">
                          <button type="button" onClick={() => removeJob(job.id)} className="p-1.5 text-[#767676] hover:text-[#E59B9B] cursor-pointer" aria-label="Remove listing">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </EditorialSection>

            <EditorialSection number="2" title="Pattern Spotting" subtitle="Identify recurring requirements across the listings you analyzed.">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextAreaField label="Recurring Skills" hint="What skills appeared repeatedly?" value={d.recurringSkills} onChange={(v) => set({ recurringSkills: v })} />
                <TextAreaField label="Recurring Tools & Stack" value={d.recurringTools} onChange={(v) => set({ recurringTools: v })} />
                <TextAreaField label="Recurring Signals & Proof" hint="Portfolios, shipped products, case studies, credentials." value={d.recurringSignals} onChange={(v) => set({ recurringSignals: v })} />
                <TextAreaField label="Surprising Patterns" value={d.surprisingPatterns} onChange={(v) => set({ surprisingPatterns: v })} />
              </div>
            </EditorialSection>

            <EditorialSection number="3" title="The Honest Mirror" subtitle="Compare what the market demands against your real, verifiable baseline.">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextAreaField label="Genuine Strengths" hint="Backed by real output, not intentions." value={d.honestStrengths} onChange={(v) => set({ honestStrengths: v })} />
                <TextAreaField label="Clear Gaps" value={d.honestGaps} onChange={(v) => set({ honestGaps: v })} />
                <TextAreaField label="What You Have Been Avoiding" value={d.avoidingTasks} onChange={(v) => set({ avoidingTasks: v })} />
                <TextAreaField label="Market Reality Check" value={d.marketRealityCheck} onChange={(v) => set({ marketRealityCheck: v })} />
              </div>
            </EditorialSection>

            <EditorialSection number="4" title="What You're Taking Forward" subtitle="Distill your research into clear inputs for Worksheet 2.">
              <div className="space-y-5">
                <TextAreaField label="Top 3 Takeaways" value={d.takeForwardTop3} onChange={(v) => set({ takeForwardTop3: v })} />
                <TextAreaField label="Direction You Are Moving Toward" value={d.takeForwardDirection} onChange={(v) => set({ takeForwardDirection: v })} rows={3} />
                <TextAreaField label="Open Questions to Investigate" value={d.takeForwardQuestions} onChange={(v) => set({ takeForwardQuestions: v })} rows={3} />
              </div>
            </EditorialSection>
          </>
        );
      })()}

      {/* ===================== WORKSHEET 2 ===================== */}
      {wsId === 'ws2' && (() => {
        const d = draft as unknown as Ws2Data;
        const set = (patch: Partial<Ws2Data>) => updateDraft({ ...d, ...patch });
        const gaps = d.gapTestRows || [];
        const roots = d.rootCauseRows || [];

        return (
          <>
            <EditorialSection
              number="1"
              title="Bring Forward from Worksheet 1"
              action={
                <button type="button" onClick={pullFromWs1} className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print">
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  <span>Pull from Worksheet 1</span>
                </button>
              }
            >
              <TextAreaField label="Key findings carried forward" value={d.broughtFromWs1} onChange={(v) => set({ broughtFromWs1: v })} rows={5} />
            </EditorialSection>

            <EditorialSection
              number="2"
              title="The Gap Test"
              subtitle="Test each candidate gap against real market frequency and current verifiable proof."
              action={
                <button
                  type="button"
                  onClick={() =>
                    set({
                      gapTestRows: [
                        ...gaps,
                        { id: createBlankId(), skillOrGap: '', appearsInJobs: '', currentEvidence: '', passesGapTest: '', impactScore: '', urgencyScore: '', rank: '' },
                      ],
                    })
                  }
                  className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add gap</span>
                </button>
              }
            >
              <div className="overflow-x-auto border border-[#D4AF37]/18 rounded-lg bg-[#151515]">
                <table className="w-full text-left text-xs min-w-[780px]">
                  <thead className="border-b border-[#D4AF37]/18 text-[#A5A5A5]">
                    <tr>
                      <th className="py-3 px-3 font-medium">Skill / Gap</th>
                      <th className="py-3 px-3 font-medium">Appears in Jobs</th>
                      <th className="py-3 px-3 font-medium">Current Evidence</th>
                      <th className="py-3 px-3 font-medium">Passes Test?</th>
                      <th className="py-3 px-3 font-medium w-20">Impact</th>
                      <th className="py-3 px-3 font-medium w-20">Urgency</th>
                      <th className="py-3 px-3 font-medium w-16">Rank</th>
                      <th className="py-3 px-2 w-10 no-print" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F3ED]/8">
                    {gaps.map((row) => {
                      const up = (patch: Record<string, string>) =>
                        set({ gapTestRows: gaps.map((g) => (g.id === row.id ? { ...g, ...patch } : g)) });
                      return (
                        <tr key={row.id}>
                          <td className="p-2"><input value={row.skillOrGap} onChange={(e) => up({ skillOrGap: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.appearsInJobs} onChange={(e) => up({ appearsInJobs: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.currentEvidence} onChange={(e) => up({ currentEvidence: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2">
                            <select value={row.passesGapTest} onChange={(e) => up({ passesGapTest: e.target.value })} className="input-luxury w-full px-2 py-2 text-xs">
                              <option value="">Select</option>
                              <option value="Yes">Yes</option>
                              <option value="No">No</option>
                              <option value="Uncertain">Uncertain</option>
                            </select>
                          </td>
                          <td className="p-2"><input value={row.impactScore} onChange={(e) => up({ impactScore: e.target.value })} className="input-luxury w-full px-2 py-2 text-xs tabular-nums" /></td>
                          <td className="p-2"><input value={row.urgencyScore} onChange={(e) => up({ urgencyScore: e.target.value })} className="input-luxury w-full px-2 py-2 text-xs tabular-nums" /></td>
                          <td className="p-2"><input value={row.rank} onChange={(e) => up({ rank: e.target.value })} className="input-luxury w-full px-2 py-2 text-xs tabular-nums" /></td>
                          <td className="p-2 text-center no-print">
                            <button type="button" onClick={() => set({ gapTestRows: gaps.filter((g) => g.id !== row.id) })} className="p-1.5 text-[#767676] hover:text-[#E59B9B] cursor-pointer" aria-label="Remove gap">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </EditorialSection>

            <EditorialSection number="3" title="Rank Your Gaps">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextAreaField label="Top Ranked Gaps" hint="List in strict priority order." value={d.topRankedGaps} onChange={(v) => set({ topRankedGaps: v })} />
                <TextAreaField label="Deprioritized Gaps" hint="Gaps you deliberately choose to ignore for now." value={d.deprioritizedGaps} onChange={(v) => set({ deprioritizedGaps: v })} />
              </div>
            </EditorialSection>

            <EditorialSection
              number="4"
              title="The Root Cause"
              subtitle="Diagnose why each gap exists before deciding how to close it."
              action={
                <button
                  type="button"
                  onClick={() =>
                    set({
                      rootCauseRows: [
                        ...roots,
                        { id: createBlankId(), gapName: '', rootCauseCategory: '', explanation: '', evidenceMissing: '' },
                      ],
                    })
                  }
                  className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add root cause</span>
                </button>
              }
            >
              <div className="overflow-x-auto border border-[#D4AF37]/18 rounded-lg bg-[#151515]">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="border-b border-[#D4AF37]/18 text-[#A5A5A5]">
                    <tr>
                      <th className="py-3 px-3 font-medium">Gap</th>
                      <th className="py-3 px-3 font-medium">Root Cause Type</th>
                      <th className="py-3 px-3 font-medium">Explanation</th>
                      <th className="py-3 px-3 font-medium">Evidence Missing</th>
                      <th className="py-3 px-2 w-10 no-print" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F3ED]/8">
                    {roots.map((row) => {
                      const up = (patch: Record<string, string>) =>
                        set({ rootCauseRows: roots.map((r) => (r.id === row.id ? { ...r, ...patch } : r)) });
                      return (
                        <tr key={row.id} className="align-top">
                          <td className="p-2"><input value={row.gapName} onChange={(e) => up({ gapName: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2">
                            <input value={row.rootCauseCategory} onChange={(e) => up({ rootCauseCategory: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" />
                          </td>
                          <td className="p-2"><textarea rows={2} value={row.explanation} onChange={(e) => up({ explanation: e.target.value })} className="input-luxury w-full px-2.5 py-1.5 text-xs" /></td>
                          <td className="p-2"><textarea rows={2} value={row.evidenceMissing} onChange={(e) => up({ evidenceMissing: e.target.value })} className="input-luxury w-full px-2.5 py-1.5 text-xs" /></td>
                          <td className="p-2 text-center no-print">
                            <button type="button" onClick={() => set({ rootCauseRows: roots.filter((r) => r.id !== row.id) })} className="p-1.5 text-[#767676] hover:text-[#E59B9B] cursor-pointer" aria-label="Remove row">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <TextAreaField label="Pattern Across Root Causes" value={d.patternAcrossCauses} onChange={(v) => set({ patternAcrossCauses: v })} rows={3} />
                <TextAreaField label="Single Highest-Leverage Gap" value={d.singleHighestLeverageGap} onChange={(v) => set({ singleHighestLeverageGap: v })} rows={3} />
              </div>
            </EditorialSection>
          </>
        );
      })()}

      {/* ===================== WORKSHEET 3 ===================== */}
      {wsId === 'ws3' && (() => {
        const d = draft as unknown as Ws3Data;
        const set = (patch: Partial<Ws3Data>) => updateDraft({ ...d, ...patch });
        const proofItems = d.proofItems || [];
        const calendar = d.calendar90Day || [];

        const addProofSection = () =>
          set({
            proofItems: [
              ...proofItems,
              {
                id: createBlankId(),
                gapTitle: '',
                proofArtifact: '',
                successCriteria: '',
                deadline: '',
                subtopics: [{ id: createBlankId(), label: '', done: false }],
              },
            ],
          });

        return (
          <>
            <EditorialSection
              number="1"
              title="Bring Forward from Worksheet 2"
              action={
                <button type="button" onClick={pullFromWs2} className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print">
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  <span>Pull from Worksheet 2</span>
                </button>
              }
            >
              <TextAreaField label="Priority gaps carried forward" value={d.broughtFromWs2} onChange={(v) => set({ broughtFromWs2: v })} rows={4} />
            </EditorialSection>

            <EditorialSection
              number="2"
              title="Define the Proof for Each Gap"
              subtitle="Add as many gap sections and subtopics as needed to define concrete proof."
              action={
                <button type="button" onClick={addProofSection} className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print">
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add gap section</span>
                </button>
              }
            >
              <div className="space-y-6">
                {proofItems.map((item, idx) => {
                  const updateItem = (patch: Partial<typeof item>) =>
                    set({ proofItems: proofItems.map((p) => (p.id === item.id ? { ...p, ...patch } : p)) });
                  return (
                    <div key={item.id} className="surface-panel rounded-lg p-6 space-y-5">
                      <div className="flex items-center justify-between gap-4">
                        <div className="text-xs font-mono text-[#D4AF37]">Gap Section {idx + 1}</div>
                        <button
                          type="button"
                          onClick={() => set({ proofItems: proofItems.filter((p) => p.id !== item.id) })}
                          className="text-xs text-[#767676] hover:text-[#E59B9B] inline-flex items-center gap-1 cursor-pointer no-print"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove section</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                          <FieldLabel label="Gap Title" />
                          <input value={item.gapTitle} onChange={(e) => updateItem({ gapTitle: e.target.value })} className="input-luxury w-full px-3.5 py-2 text-sm" />
                        </div>
                        <div>
                          <FieldLabel label="Target Deadline" />
                          <input type="date" value={item.deadline} onChange={(e) => updateItem({ deadline: e.target.value })} className="input-luxury w-full px-3.5 py-2 text-sm" />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <TextAreaField label="Tangible Proof Artifact" value={item.proofArtifact} onChange={(v) => updateItem({ proofArtifact: v })} rows={3} />
                        <TextAreaField label="Success Criteria" value={item.successCriteria} onChange={(v) => updateItem({ successCriteria: v })} rows={3} />
                      </div>
                      <div className="space-y-2.5 pt-2 border-t border-[#F5F3ED]/8">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-[#A5A5A5]">Subtopics &amp; Building Steps</span>
                          <button
                            type="button"
                            onClick={() =>
                              updateItem({ subtopics: [...item.subtopics, { id: createBlankId(), label: '', done: false }] })
                            }
                            className="text-xs text-[#D4AF37] hover:text-[#F0D98A] inline-flex items-center gap-1 cursor-pointer no-print"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add subtopic</span>
                          </button>
                        </div>
                        {item.subtopics.map((sub) => (
                          <div key={sub.id} className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() =>
                                updateItem({
                                  subtopics: item.subtopics.map((s) => (s.id === sub.id ? { ...s, done: !s.done } : s)),
                                })
                              }
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                                sub.done ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0B]' : 'border-[#D4AF37]/40'
                              }`}
                              aria-label="Toggle subtopic complete"
                            >
                              {sub.done && <Check className="w-3 h-3" />}
                            </button>
                            <input
                              value={sub.label}
                              onChange={(e) =>
                                updateItem({
                                  subtopics: item.subtopics.map((s) => (s.id === sub.id ? { ...s, label: e.target.value } : s)),
                                })
                              }
                              className={`input-luxury flex-1 px-3 py-1.5 text-xs ${sub.done ? 'line-through text-[#767676]' : ''}`}
                              aria-label="Subtopic"
                            />
                            <button
                              type="button"
                              onClick={() => updateItem({ subtopics: item.subtopics.filter((s) => s.id !== sub.id) })}
                              className="p-1 text-[#767676] hover:text-[#E59B9B] cursor-pointer no-print"
                              aria-label="Remove subtopic"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </EditorialSection>

            <EditorialSection
              number="3"
              title="The 90-Day Calendar"
              action={
                <button
                  type="button"
                  onClick={() =>
                    set({
                      calendar90Day: [
                        ...calendar,
                        { id: createBlankId(), period: '', milestone: '', deliverable: '', status: 'Not Started' },
                      ],
                    })
                  }
                  className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add period</span>
                </button>
              }
            >
              <div className="overflow-x-auto border border-[#D4AF37]/18 rounded-lg bg-[#151515]">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="border-b border-[#D4AF37]/18 text-[#A5A5A5]">
                    <tr>
                      <th className="py-3 px-3 font-medium w-32">Period</th>
                      <th className="py-3 px-3 font-medium">Milestone</th>
                      <th className="py-3 px-3 font-medium">Deliverable</th>
                      <th className="py-3 px-3 font-medium w-36">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F3ED]/8">
                    {calendar.map((row) => {
                      const up = (patch: Record<string, string>) =>
                        set({ calendar90Day: calendar.map((c) => (c.id === row.id ? { ...c, ...patch } : c)) });
                      return (
                        <tr key={row.id}>
                          <td className="p-2"><input value={row.period} onChange={(e) => up({ period: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs tabular-nums" /></td>
                          <td className="p-2"><input value={row.milestone} onChange={(e) => up({ milestone: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.deliverable} onChange={(e) => up({ deliverable: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2">
                            <select value={row.status} onChange={(e) => up({ status: e.target.value })} className="input-luxury w-full px-2 py-2 text-xs">
                              {PROJECT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </EditorialSection>

            <EditorialSection number="4" title="The Anti-Tutorial Commitment">
              <div className="space-y-5">
                <TextAreaField label="Anti-Tutorial Rules" value={d.antiTutorialRules} onChange={(v) => set({ antiTutorialRules: v })} rows={3} />
                <TextAreaField label="Tutorials / Courses You Are Stopping" value={d.stopConsumingList} onChange={(v) => set({ stopConsumingList: v })} rows={3} />
                <TextAreaField label="Build-First Commitment Statement" value={d.buildFirstCommitment} onChange={(v) => set({ buildFirstCommitment: v })} rows={3} />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div>
                    <FieldLabel label="Signed Name" />
                    <input value={d.commitmentSignedName} onChange={(e) => set({ commitmentSignedName: e.target.value })} className="input-luxury w-full px-3.5 py-2 text-sm font-display text-lg" />
                  </div>
                  <div>
                    <FieldLabel label="Date" />
                    <input type="date" value={d.commitmentDate} onChange={(e) => set({ commitmentDate: e.target.value })} className="input-luxury w-full px-3.5 py-2 text-sm" />
                  </div>
                </div>
              </div>
            </EditorialSection>
          </>
        );
      })()}

      {/* ===================== WORKSHEET 4 ===================== */}
      {wsId === 'ws4' && (() => {
        const d = draft as unknown as Ws4Data;
        const set = (patch: Partial<Ws4Data>) => updateDraft({ ...d, ...patch });
        const skills = d.skillRatings || [];

        return (
          <>
            <EditorialSection number="1" title="What You Already Have">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextAreaField label="Experiences & Projects" value={d.experiencesInventory} onChange={(v) => set({ experiencesInventory: v })} />
                <TextAreaField label="Knowledge Domains" value={d.knowledgeDomains} onChange={(v) => set({ knowledgeDomains: v })} />
                <TextAreaField label="Natural Strengths" value={d.naturalStrengths} onChange={(v) => set({ naturalStrengths: v })} />
                <TextAreaField label="Interests & Deep Curiosities" value={d.interestsObsessions} onChange={(v) => set({ interestsObsessions: v })} />
              </div>
            </EditorialSection>

            <EditorialSection
              number="2"
              title="Rate Each Skill"
              subtitle="Rate every skill as Beginner, Intermediate, or Advanced and track whether you have verified proof."
              action={
                <button
                  type="button"
                  onClick={() =>
                    set({
                      skillRatings: [
                        ...skills,
                        { id: createBlankId(), skill: '', domain: '', level: '', evidence: '', verifiedProof: false },
                      ],
                    })
                  }
                  className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add skill</span>
                </button>
              }
            >
              <div className="overflow-x-auto border border-[#D4AF37]/18 rounded-lg bg-[#151515]">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="border-b border-[#D4AF37]/18 text-[#A5A5A5]">
                    <tr>
                      <th className="py-3 px-3 font-medium">Skill</th>
                      <th className="py-3 px-3 font-medium">Domain</th>
                      <th className="py-3 px-3 font-medium w-40">Rating</th>
                      <th className="py-3 px-3 font-medium">Evidence / Proof</th>
                      <th className="py-3 px-3 font-medium text-center w-24">Verified</th>
                      <th className="py-3 px-2 w-10 no-print" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F3ED]/8">
                    {skills.map((row) => {
                      const up = (patch: Partial<typeof row>) =>
                        set({ skillRatings: skills.map((s) => (s.id === row.id ? { ...s, ...patch } : s)) });
                      return (
                        <tr key={row.id}>
                          <td className="p-2"><input value={row.skill} onChange={(e) => up({ skill: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.domain} onChange={(e) => up({ domain: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2">
                            <select value={row.level} onChange={(e) => up({ level: e.target.value as SkillLevel })} className="input-luxury w-full px-2 py-2 text-xs">
                              <option value="">Unrated</option>
                              <option value="Beginner">Beginner</option>
                              <option value="Intermediate">Intermediate</option>
                              <option value="Advanced">Advanced</option>
                            </select>
                          </td>
                          <td className="p-2"><input value={row.evidence} onChange={(e) => up({ evidence: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2 text-center">
                            <button
                              type="button"
                              onClick={() => up({ verifiedProof: !row.verifiedProof })}
                              className={`w-5 h-5 mx-auto rounded border flex items-center justify-center cursor-pointer ${
                                row.verifiedProof ? 'bg-[#D4AF37] border-[#D4AF37] text-[#0B0B0B]' : 'border-[#D4AF37]/40'
                              }`}
                              aria-label="Toggle verified proof"
                            >
                              {row.verifiedProof && <Check className="w-3.5 h-3.5" />}
                            </button>
                          </td>
                          <td className="p-2 text-center no-print">
                            <button type="button" onClick={() => set({ skillRatings: skills.filter((s) => s.id !== row.id) })} className="p-1.5 text-[#767676] hover:text-[#E59B9B] cursor-pointer" aria-label="Remove skill">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </EditorialSection>

            <EditorialSection number="3" title="Find Your Unique Combination">
              <div className="space-y-5">
                <TextAreaField label="Where Your Skills Intersect" value={d.combinationIntersection} onChange={(v) => set({ combinationIntersection: v })} />
                <TextAreaField label="Who Needs This Combination Most" value={d.whoNeedsThis} onChange={(v) => set({ whoNeedsThis: v })} rows={3} />
                <TextAreaField label="Your Unfair Advantage Statement" value={d.unfairAdvantageStatement} onChange={(v) => set({ unfairAdvantageStatement: v })} rows={3} />
              </div>
            </EditorialSection>

            <EditorialSection number="4" title="The 90-Day Skill Add">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextAreaField label="Skill to Add" value={d.skillToAdd} onChange={(v) => set({ skillToAdd: v })} rows={3} />
                <TextAreaField label="Why This Multiplies Your Value" value={d.whyThisMultipliesValue} onChange={(v) => set({ whyThisMultipliesValue: v })} rows={3} />
                <TextAreaField label="How You Will Prove It in 90 Days" value={d.howToProveIn90Days} onChange={(v) => set({ howToProveIn90Days: v })} rows={3} />
                <TextAreaField label="90-Day Completion Milestone" value={d.ninetyDayMilestone} onChange={(v) => set({ ninetyDayMilestone: v })} rows={3} />
              </div>
            </EditorialSection>
          </>
        );
      })()}

      {/* ===================== WORKSHEET 5 ===================== */}
      {wsId === 'ws5' && (() => {
        const d = draft as unknown as Ws5Data;
        const set = (patch: Partial<Ws5Data>) => updateDraft({ ...d, ...patch });
        const rows = d.projects12 || [];

        return (
          <>
            <EditorialSection
              number="1"
              title="Bring Everything Forward"
              action={
                <button type="button" onClick={pullIntoWs5} className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print">
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                  <span>Pull from Worksheets 1, 2 &amp; 4</span>
                </button>
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextAreaField label="Target Direction" value={d.targetDirection} onChange={(v) => set({ targetDirection: v })} rows={3} />
                <TextAreaField label="Core Gaps to Close" value={d.coreGapsToClose} onChange={(v) => set({ coreGapsToClose: v })} rows={3} />
                <TextAreaField label="Your Unfair Combination" value={d.unfairCombination} onChange={(v) => set({ unfairCombination: v })} rows={3} />
                <TextAreaField label="90-Day Skill Add" value={d.skillAdd90Day} onChange={(v) => set({ skillAdd90Day: v })} rows={3} />
              </div>
            </EditorialSection>

            <EditorialSection
              number="2"
              title="The 12-Month Shipping Calendar"
              subtitle="Twelve monthly project slots with editable statuses. Sync any edited rows straight into the Project Shipping dashboard."
              action={
                <button type="button" onClick={syncWs5ToProjects} className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer no-print">
                  <span>Sync to Project Dashboard</span>
                </button>
              }
            >
              <div className="overflow-x-auto border border-[#D4AF37]/18 rounded-lg bg-[#151515]">
                <table className="w-full text-left text-xs min-w-[820px]">
                  <thead className="border-b border-[#D4AF37]/18 text-[#A5A5A5]">
                    <tr>
                      <th className="py-3 px-3 font-medium w-24">Month</th>
                      <th className="py-3 px-3 font-medium">Project Title</th>
                      <th className="py-3 px-3 font-medium">Problem Solved</th>
                      <th className="py-3 px-3 font-medium">Skills Proven</th>
                      <th className="py-3 px-3 font-medium w-36">Status</th>
                      <th className="py-3 px-3 font-medium">Ship URL</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F3ED]/8">
                    {rows.map((row) => {
                      const up = (patch: Partial<typeof row>) =>
                        set({ projects12: rows.map((p) => (p.id === row.id ? { ...p, ...patch } : p)) });
                      return (
                        <tr key={row.id}>
                          <td className="px-3 py-2 text-[#D4AF37] font-mono tabular-nums whitespace-nowrap">{row.monthLabel}</td>
                          <td className="p-2"><input value={row.projectTitle} onChange={(e) => up({ projectTitle: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.problemSolved} onChange={(e) => up({ problemSolved: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.skillsProven} onChange={(e) => up({ skillsProven: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2">
                            <select value={row.status} onChange={(e) => up({ status: e.target.value as ProjectStatus })} className="input-luxury w-full px-2 py-2 text-xs">
                              {PROJECT_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                          <td className="p-2"><input value={row.shipUrl} onChange={(e) => up({ shipUrl: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </EditorialSection>

            <EditorialSection number="3" title="Sharing Commitment">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <TextAreaField label="Platforms" value={d.sharingPlatforms} onChange={(v) => set({ sharingPlatforms: v })} rows={2} />
                <TextAreaField label="Publishing Cadence" value={d.sharingCadence} onChange={(v) => set({ sharingCadence: v })} rows={2} />
                <TextAreaField label="Format & Content Style" value={d.sharingFormat} onChange={(v) => set({ sharingFormat: v })} rows={3} />
                <TextAreaField label="Commitment Statement" value={d.sharingCommitmentStatement} onChange={(v) => set({ sharingCommitmentStatement: v })} rows={3} />
              </div>
            </EditorialSection>

            <EditorialSection number="4" title="12-Month Review">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <FieldLabel label="Total Projects Shipped" />
                  <input value={d.reviewShippedCount} onChange={(e) => set({ reviewShippedCount: e.target.value })} className="input-luxury w-full px-3.5 py-2 text-sm tabular-nums" />
                </div>
                <TextAreaField label="Biggest Growth Area" value={d.reviewBiggestGrowth} onChange={(v) => set({ reviewBiggestGrowth: v })} rows={2} />
                <TextAreaField label="What Worked Best" value={d.reviewWhatWorked} onChange={(v) => set({ reviewWhatWorked: v })} rows={3} />
                <TextAreaField label="Focus for Next Year" value={d.reviewNextYearFocus} onChange={(v) => set({ reviewNextYearFocus: v })} rows={3} />
              </div>
            </EditorialSection>
          </>
        );
      })()}

      {/* ===================== WORKSHEET 6 ===================== */}
      {wsId === 'ws6' && (() => {
        const d = draft as unknown as Ws6Data;
        const set = (patch: Partial<Ws6Data>) => updateDraft({ ...d, ...patch });
        const sched = d.idealSchedule || [];

        return (
          <>
            <EditorialSection number="1" title="Your Current Reality">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <FieldLabel label="Realistic Weekly Hours Available" />
                  <input value={d.currentWeeklyHours} onChange={(e) => set({ currentWeeklyHours: e.target.value })} className="input-luxury w-full px-3.5 py-2 text-sm tabular-nums" />
                </div>
                <TextAreaField label="Fixed Commitments" value={d.currentCommitments} onChange={(v) => set({ currentCommitments: v })} rows={2} />
                <TextAreaField label="Biggest Energy Drains" value={d.currentEnergyDrains} onChange={(v) => set({ currentEnergyDrains: v })} rows={3} />
                <TextAreaField label="Recurring Time Leaks" value={d.currentTimeLeaks} onChange={(v) => set({ currentTimeLeaks: v })} rows={3} />
              </div>
            </EditorialSection>

            <EditorialSection number="2" title="Design Your Ideal Week" subtitle="Editable Monday to Sunday rhythm across Deep Work, Learning, Project, Sharing, and Recovery.">
              <div className="overflow-x-auto border border-[#D4AF37]/18 rounded-lg bg-[#151515]">
                <table className="w-full text-left text-xs min-w-[780px]">
                  <thead className="border-b border-[#D4AF37]/18 text-[#A5A5A5]">
                    <tr>
                      <th className="py-3 px-3 font-medium w-28">Day</th>
                      <th className="py-3 px-3 font-medium">Deep Work</th>
                      <th className="py-3 px-3 font-medium">Learning</th>
                      <th className="py-3 px-3 font-medium">Project</th>
                      <th className="py-3 px-3 font-medium">Sharing</th>
                      <th className="py-3 px-3 font-medium">Recovery</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F5F3ED]/8">
                    {sched.map((row) => {
                      const up = (patch: Partial<typeof row>) =>
                        set({ idealSchedule: sched.map((r) => (r.id === row.id ? { ...r, ...patch } : r)) });
                      return (
                        <tr key={row.id}>
                          <td className="px-3 py-2 text-[#F0D98A] font-medium whitespace-nowrap">{row.day}</td>
                          <td className="p-2"><input value={row.deepWork} onChange={(e) => up({ deepWork: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.learning} onChange={(e) => up({ learning: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.project} onChange={(e) => up({ project: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.sharing} onChange={(e) => up({ sharing: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                          <td className="p-2"><input value={row.recovery} onChange={(e) => up({ recovery: e.target.value })} className="input-luxury w-full px-2.5 py-2 text-xs" /></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </EditorialSection>

            <EditorialSection number="3" title="The 3 Non-Negotiables">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <TextAreaField label="Non-Negotiable 1" value={d.nonNegotiable1} onChange={(v) => set({ nonNegotiable1: v })} rows={3} />
                <TextAreaField label="Non-Negotiable 2" value={d.nonNegotiable2} onChange={(v) => set({ nonNegotiable2: v })} rows={3} />
                <TextAreaField label="Non-Negotiable 3" value={d.nonNegotiable3} onChange={(v) => set({ nonNegotiable3: v })} rows={3} />
              </div>
            </EditorialSection>

            <EditorialSection number="4" title="Your Decision Filter">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <TextAreaField label="Automatic Yes" value={d.decisionFilterYes} onChange={(v) => set({ decisionFilterYes: v })} rows={3} />
                <TextAreaField label="Automatic No" value={d.decisionFilterNo} onChange={(v) => set({ decisionFilterNo: v })} rows={3} />
                <TextAreaField label="Core Filter Question" value={d.decisionFilterQuestion} onChange={(v) => set({ decisionFilterQuestion: v })} rows={3} />
              </div>
            </EditorialSection>

            <EditorialSection number="5" title="The 1-Week Test">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <FieldLabel label="Start Date" />
                  <input type="date" value={d.weekTestStartDate} onChange={(e) => set({ weekTestStartDate: e.target.value })} className="input-luxury w-full px-3.5 py-2 text-sm" />
                </div>
                <div>
                  <FieldLabel label="Success Metric" />
                  <input value={d.weekTestSuccessMetric} onChange={(e) => set({ weekTestSuccessMetric: e.target.value })} className="input-luxury w-full px-3.5 py-2 text-sm" />
                </div>
                <TextAreaField label="Actual Result" value={d.weekTestResult} onChange={(v) => set({ weekTestResult: v })} rows={3} />
                <TextAreaField label="Adjustment for Next Week" value={d.weekTestAdjustment} onChange={(v) => set({ weekTestAdjustment: v })} rows={3} />
              </div>
            </EditorialSection>
          </>
        );
      })()}
    </WorksheetShell>
  );
};
