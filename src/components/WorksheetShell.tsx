import React, { useState } from 'react';
import { Download, Printer, RotateCcw, ArrowLeft, ArrowRight, Save } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { exportWorksheetPdf } from '../lib/exportUtils';
import type { WorksheetId } from '../types';
import { WORKSHEET_META } from '../types';
import { ConfirmDialog } from './ConfirmDialog';

interface WorksheetShellProps {
  wsId: WorksheetId;
  data: Record<string, unknown>;
  completionPct: number;
  dirty: boolean;
  onSaveNow: () => void;
  onReset: () => void;
  children: React.ReactNode;
}

const WS_ORDER: WorksheetId[] = ['ws1', 'ws2', 'ws3', 'ws4', 'ws5', 'ws6'];

export const WorksheetShell: React.FC<WorksheetShellProps> = ({
  wsId,
  data,
  completionPct,
  dirty,
  onSaveNow,
  onReset,
  children,
}) => {
  const { setActivePage, savingState, notify } = useWorkspace();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const meta = WORKSHEET_META[wsId];
  const idx = WS_ORDER.indexOf(wsId);
  const prevWs = idx > 0 ? WS_ORDER[idx - 1] : null;
  const nextWs = idx < WS_ORDER.length - 1 ? WS_ORDER[idx + 1] : null;

  const handleExport = () => {
    exportWorksheetPdf(wsId, data, completionPct);
    notify(`Exported Worksheet ${meta.number} as PDF.`);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-10 animate-gold-in">
      {/* Editorial Worksheet Header */}
      <header className="pb-8 border-b border-[#D4AF37]/25 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#D4AF37] tabular-nums tracking-wide">
            Worksheet {meta.number} of 6 · {completionPct}% complete
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <span className="text-xs text-[#767676] mr-2">
              {savingState === 'saving' ? 'Saving...' : dirty ? 'Unsaved changes' : 'Saved'}
            </span>
            <button
              type="button"
              onClick={onSaveNow}
              className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save</span>
            </button>
            <button
              type="button"
              onClick={handleExport}
              className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="btn-ghost-gold inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer text-[#A5A5A5]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold text-[#F5F3ED] leading-tight">
            {meta.title}
          </h1>
          <p className="text-sm text-[#A5A5A5] mt-2">{meta.subtitle}</p>
        </div>

        <div className="space-y-2">
          <div className="h-1 w-full bg-[#1D1D1D] rounded-full overflow-hidden">
            <div className="h-full bg-[#D4AF37] transition-all duration-300" style={{ width: `${completionPct}%` }} />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#767676]">
            {meta.sections.map((s, i) => (
              <span key={s} className="tabular-nums">
                {i + 1}. {s}
              </span>
            ))}
          </div>
        </div>
      </header>

      {/* Worksheet Body */}
      <div className="space-y-12">{children}</div>

      {/* Bottom Navigation */}
      <footer className="pt-8 border-t border-[#D4AF37]/16 flex items-center justify-between gap-4 no-print">
        {prevWs ? (
          <button
            type="button"
            onClick={() => setActivePage(prevWs)}
            className="btn-ghost-gold inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Worksheet {WORKSHEET_META[prevWs].number}: {WORKSHEET_META[prevWs].title}</span>
          </button>
        ) : (
          <span />
        )}
        {nextWs ? (
          <button
            type="button"
            onClick={() => setActivePage(nextWs)}
            className="btn-gold inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
          >
            <span>Worksheet {WORKSHEET_META[nextWs].number}: {WORKSHEET_META[nextWs].title}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setActivePage('daily')}
            className="btn-gold inline-flex items-center gap-2 px-4 py-2 text-xs cursor-pointer"
          >
            <span>Open Daily Tracker</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </footer>

      <ConfirmDialog
        open={confirmOpen}
        title={`Reset Worksheet ${meta.number}?`}
        description="This permanently clears every entry in this worksheet and restores it to blank. Your other worksheets and daily records will remain untouched."
        confirmLabel="Reset to blank"
        destructive
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onReset();
        }}
      />
    </div>
  );
};
