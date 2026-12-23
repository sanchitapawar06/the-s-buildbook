import React, { useEffect, useRef, useState } from 'react';
import { Download, LogOut, RotateCcw, Upload } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { signOutUser } from '../lib/firebase';
import {
  downloadJsonBackup,
  exportAllWorksheetsPdf,
  exportProjectsCalendarPdf,
} from '../lib/exportUtils';
import type { WorksheetId, XpConfig } from '../types';
import { DEFAULT_XP_CONFIG, WORKSHEET_META } from '../types';

export const SettingsView: React.FC = () => {
  const {
    user,
    profile,
    saveProfile,
    worksheets,
    projects,
    resetWorksheet,
    resetEntireWorkspace,
    buildBackupPayload,
    importWorkspaceBackup,
    notify,
  } = useWorkspace();

  const [displayName, setDisplayName] = useState(profile.displayName);
  const [xpDraft, setXpDraft] = useState<XpConfig>(profile.xpConfig);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [confirmResetWs, setConfirmResetWs] = useState<WorksheetId | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setXpDraft(profile.xpConfig);
  }, [profile.displayName, profile.xpConfig]);

  const handleSaveSettings = async () => {
    await saveProfile({ displayName: displayName.trim(), xpConfig: xpDraft });
    notify('Settings saved.');
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown>;
      await importWorkspaceBackup(parsed);
    } catch {
      notify('Could not read backup JSON file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-10 animate-gold-in">
      <header className="pb-6 border-b border-[#D4AF37]/20 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs text-[#D4AF37] mb-1">Preferences, Backup &amp; Privacy</div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED]">
            Settings
          </h1>
        </div>
        <button
          type="button"
          onClick={() => signOutUser()}
          className="btn-ghost-gold inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign out</span>
        </button>
      </header>

      {/* Personal Profile */}
      <section className="surface-panel rounded-lg p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Personal Profile</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1.5">Display Name (used for dashboard greeting)</label>
            <input
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Leave blank or enter your name"
              maxLength={100}
              className="input-luxury w-full px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs text-[#A5A5A5] mb-1.5">Connected Account</label>
            <div className="px-3.5 py-2.5 text-sm text-[#A5A5A5] bg-[#111111] border border-[#F5F3ED]/8 rounded-md truncate">
              {user?.email || 'Signed in'}
            </div>
          </div>
        </div>
      </section>

      {/* Configurable XP Values */}
      <section className="surface-panel rounded-lg p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">XP Values</h2>
            <p className="text-xs text-[#767676] mt-0.5">Configure how much XP each completed action awards.</p>
          </div>
          <button
            type="button"
            onClick={() => setXpDraft({ ...DEFAULT_XP_CONFIG })}
            className="text-xs text-[#A5A5A5] hover:text-[#F0D98A] cursor-pointer"
          >
            Restore defaults
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {([
            ['taskCompleted', 'Completed Task'],
            ['deepWorkSession', 'Deep Work Session'],
            ['learningSession', 'Learning Session'],
            ['projectMilestone', 'Project Milestone'],
            ['weeklyReview', 'Weekly Review'],
            ['monthlyProject', 'Shipped Monthly Project'],
          ] as [keyof XpConfig, string][]).map(([key, label]) => (
            <div key={key}>
              <label className="block text-xs text-[#A5A5A5] mb-1">{label}</label>
              <input
                type="number"
                min={0}
                max={key === 'monthlyProject' ? 10000 : 5000}
                value={xpDraft[key]}
                onChange={(e) => setXpDraft({ ...xpDraft, [key]: Math.max(0, Number(e.target.value) || 0) })}
                className="input-luxury w-full px-3 py-2 text-xs tabular-nums"
              />
            </div>
          ))}
        </div>
        <div className="flex justify-end">
          <button type="button" onClick={handleSaveSettings} className="btn-gold px-5 py-2 text-xs cursor-pointer">
            Save preferences
          </button>
        </div>
      </section>

      {/* Export & Backup Center */}
      <section className="surface-panel rounded-lg p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Export &amp; Backup</h2>
        <p className="text-xs text-[#A5A5A5] leading-relaxed">
          Your personal data is isolated under your private account and is never sent to third-party services. Export readable PDFs or a complete JSON backup at any time.
        </p>
        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              exportAllWorksheetsPdf(worksheets);
              notify('Exported all six worksheets as one PDF.');
            }}
            className="btn-gold inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export All 6 Worksheets (PDF)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              exportProjectsCalendarPdf(projects);
              notify('Exported 12-month project calendar PDF.');
            }}
            className="btn-ghost-gold inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export 12-Month Projects (PDF)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              downloadJsonBackup(buildBackupPayload());
              notify('Downloaded workspace JSON backup.');
            }}
            className="btn-ghost-gold inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download JSON Backup</span>
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="btn-ghost-gold inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import JSON Backup</span>
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
        </div>
      </section>

      {/* Individual Worksheet Resets */}
      <section className="surface-panel rounded-lg p-6 space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Individual Worksheet Resets</h2>
        <div className="divide-y divide-[#F5F3ED]/8">
          {(['ws1', 'ws2', 'ws3', 'ws4', 'ws5', 'ws6'] as WorksheetId[]).map((id) => {
            const meta = WORKSHEET_META[id];
            const pct = worksheets.find((w) => w.id === id)?.completionPct || 0;
            return (
              <div key={id} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <span className="text-[#F5F3ED]">Worksheet {meta.number}: {meta.title}</span>
                  <span className="text-[#767676] ml-2 tabular-nums">{pct}%</span>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmResetWs(id)}
                  className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Complete Workspace Reset */}
      <section className="border border-[#8B2E2E]/40 bg-[#151515] rounded-lg p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#F5F3ED]">Reset Entire Workspace</h2>
          <p className="text-xs text-[#A5A5A5] mt-1">Permanently erase all worksheets, tasks, reflections, sessions, reviews, posts, and projects.</p>
        </div>
        <button
          type="button"
          onClick={() => setConfirmResetAll(true)}
          className="px-4 py-2 text-xs font-semibold rounded-md bg-[#8B2E2E] text-[#F5F3ED] hover:bg-[#A63A3A] transition-colors cursor-pointer"
        >
          Reset Everything
        </button>
      </section>

      <ConfirmDialog
        open={Boolean(confirmResetWs)}
        title={`Reset ${confirmResetWs ? WORKSHEET_META[confirmResetWs].title : ''}?`}
        description="This permanently clears all answers inside this worksheet and returns it to blank."
        confirmLabel="Reset worksheet"
        destructive
        onCancel={() => setConfirmResetWs(null)}
        onConfirm={() => {
          if (confirmResetWs) resetWorksheet(confirmResetWs);
          setConfirmResetWs(null);
        }}
      />

      <ConfirmDialog
        open={confirmResetAll}
        title="Erase entire workspace?"
        description="This permanently deletes all saved worksheets, daily tasks, reflections, focus sessions, reviews, content items, and project records. Consider downloading a JSON backup first."
        confirmLabel="Erase everything"
        destructive
        onCancel={() => setConfirmResetAll(false)}
        onConfirm={() => {
          setConfirmResetAll(false);
          resetEntireWorkspace();
        }}
      />
    </div>
  );
};
