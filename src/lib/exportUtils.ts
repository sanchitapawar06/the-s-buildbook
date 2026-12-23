import { jsPDF } from 'jspdf';
import type {
  DailyReflection,
  DailyTask,
  FocusSession,
  ProjectDoc,
  WeeklyReview,
  WorksheetId,
  WorksheetRecord,
  Ws1Data,
  Ws2Data,
  Ws3Data,
  Ws4Data,
  Ws5Data,
  Ws6Data,
} from '../types';
import { WORKSHEET_META } from '../types';

function createPdfDoc() {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 48;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  const addHeader = (kicker: string, title: string, subtitle?: string) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(154, 123, 28);
    doc.text(kicker.toUpperCase(), margin, y);
    y += 18;

    doc.setFont('times', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(20, 20, 20);
    doc.text(title, margin, y);
    y += 16;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(95, 95, 95);
      doc.text(subtitle, margin, y);
      y += 12;
    }

    doc.setDrawColor(212, 175, 55);
    doc.setLineWidth(1.2);
    doc.line(margin, y, pageWidth - margin, y);
    y += 20;
  };

  const addSectionTitle = (title: string) => {
    ensureSpace(40);
    doc.setFont('times', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(25, 25, 25);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(225, 210, 165);
    doc.setLineWidth(0.7);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  const addField = (label: string, value: string | undefined) => {
    const text = value && value.trim().length > 0 ? value.trim() : '(Blank)';
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(70, 70, 70);
    ensureSpace(28);
    doc.text(label, margin, y);
    y += 13;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(text === '(Blank)' ? 150 : 25, text === '(Blank)' ? 150 : 25, text === '(Blank)' ? 150 : 25);
    const lines = doc.splitTextToSize(text, maxWidth) as string[];
    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 13;
    }
    y += 8;
  };

  return { doc, addHeader, addSectionTitle, addField, addPage: () => { doc.addPage(); y = margin; } };
}

function renderWorksheetToPdf(
  pdf: ReturnType<typeof createPdfDoc>,
  wsId: WorksheetId,
  data: Record<string, unknown>,
  completionPct: number,
) {
  const meta = WORKSHEET_META[wsId];
  pdf.addHeader(
    `Signature S Workbook · Worksheet ${meta.number} · ${completionPct}% Complete`,
    meta.title,
    meta.subtitle,
  );

  if (wsId === 'ws1') {
    const d = data as unknown as Ws1Data;
    pdf.addSectionTitle('1. Job Market Intelligence');
    pdf.addField('Target Roles', d.targetRoles);
    pdf.addField('Target Industries', d.targetIndustries);
    pdf.addField('Target Locations / Mode', d.targetLocations);
    if (Array.isArray(d.jobListings)) {
      d.jobListings.forEach((j, i) => {
        pdf.addField(
          `Role #${i + 1}: ${j.roleTitle || 'Untitled'} ${j.company ? `— ${j.company}` : ''}`,
          `Skills: ${j.mustHaveSkills || '—'} | Tools: ${j.toolsStack || '—'} | Proof Required: ${j.proofRequired || '—'} | Notes: ${j.notes || '—'}`,
        );
      });
    }
    pdf.addSectionTitle('2. Pattern Spotting');
    pdf.addField('Recurring Skills', d.recurringSkills);
    pdf.addField('Recurring Tools & Stack', d.recurringTools);
    pdf.addField('Recurring Signals & Proof', d.recurringSignals);
    pdf.addField('Surprising Patterns', d.surprisingPatterns);
    pdf.addSectionTitle('3. The Honest Mirror');
    pdf.addField('Genuine Strengths', d.honestStrengths);
    pdf.addField('Clear Gaps', d.honestGaps);
    pdf.addField('What I Have Been Avoiding', d.avoidingTasks);
    pdf.addField('Market Reality Check', d.marketRealityCheck);
    pdf.addSectionTitle("4. What You're Taking Forward");
    pdf.addField('Top 3 Takeaways', d.takeForwardTop3);
    pdf.addField('Chosen Direction', d.takeForwardDirection);
    pdf.addField('Open Questions', d.takeForwardQuestions);
  } else if (wsId === 'ws2') {
    const d = data as unknown as Ws2Data;
    pdf.addSectionTitle('1. Bring Forward from Worksheet 1');
    pdf.addField('Key Findings Carried Forward', d.broughtFromWs1);
    pdf.addSectionTitle('2. The Gap Test & Ranking');
    if (Array.isArray(d.gapTestRows)) {
      d.gapTestRows.forEach((g, i) => {
        pdf.addField(
          `Gap #${i + 1}: ${g.skillOrGap || 'Untitled'}`,
          `Appears in jobs: ${g.appearsInJobs || '—'} | Evidence: ${g.currentEvidence || '—'} | Passes Gap Test: ${g.passesGapTest || '—'} | Impact: ${g.impactScore || '—'} | Urgency: ${g.urgencyScore || '—'} | Rank: ${g.rank || '—'}`,
        );
      });
    }
    pdf.addSectionTitle('3. Rank Your Gaps');
    pdf.addField('Top Ranked Gaps', d.topRankedGaps);
    pdf.addField('Deprioritized Gaps', d.deprioritizedGaps);
    pdf.addSectionTitle('4. The Root Cause');
    if (Array.isArray(d.rootCauseRows)) {
      d.rootCauseRows.forEach((r, i) => {
        pdf.addField(
          `Root Cause #${i + 1}: ${r.gapName || 'Untitled'} (${r.rootCauseCategory || 'Unspecified'})`,
          `Explanation: ${r.explanation || '—'} | Evidence Missing: ${r.evidenceMissing || '—'}`,
        );
      });
    }
    pdf.addField('Pattern Across Root Causes', d.patternAcrossCauses);
    pdf.addField('Single Highest-Leverage Gap', d.singleHighestLeverageGap);
  } else if (wsId === 'ws3') {
    const d = data as unknown as Ws3Data;
    pdf.addSectionTitle('1. Bring Forward from Worksheet 2');
    pdf.addField('Priority Gaps Carried Forward', d.broughtFromWs2);
    pdf.addSectionTitle('2. Define the Proof for Each Gap');
    if (Array.isArray(d.proofItems)) {
      d.proofItems.forEach((p, i) => {
        const subs = Array.isArray(p.subtopics)
          ? p.subtopics.map((s) => `[${s.done ? 'x' : ' '}] ${s.label || 'Subtopic'}`).join('; ')
          : '';
        pdf.addField(
          `Gap Proof #${i + 1}: ${p.gapTitle || 'Untitled'} (Deadline: ${p.deadline || '—'})`,
          `Artifact: ${p.proofArtifact || '—'} | Success Criteria: ${p.successCriteria || '—'}\nSubtopics: ${subs || '—'}`,
        );
      });
    }
    pdf.addSectionTitle('3. The 90-Day Calendar');
    if (Array.isArray(d.calendar90Day)) {
      d.calendar90Day.forEach((c) => {
        pdf.addField(
          `${c.period} — ${c.status}`,
          `Milestone: ${c.milestone || '—'} | Deliverable: ${c.deliverable || '—'}`,
        );
      });
    }
    pdf.addSectionTitle('4. The Anti-Tutorial Commitment');
    pdf.addField('Anti-Tutorial Rules', d.antiTutorialRules);
    pdf.addField('Stop Consuming List', d.stopConsumingList);
    pdf.addField('Build-First Commitment', d.buildFirstCommitment);
    pdf.addField('Signed', `${d.commitmentSignedName || '—'} · ${d.commitmentDate || '—'}`);
  } else if (wsId === 'ws4') {
    const d = data as unknown as Ws4Data;
    pdf.addSectionTitle('1. What You Already Have');
    pdf.addField('Experiences & Projects', d.experiencesInventory);
    pdf.addField('Knowledge Domains', d.knowledgeDomains);
    pdf.addField('Natural Strengths', d.naturalStrengths);
    pdf.addField('Interests & Obsessions', d.interestsObsessions);
    pdf.addSectionTitle('2. Rate Each Skill');
    if (Array.isArray(d.skillRatings)) {
      d.skillRatings.forEach((s, i) => {
        pdf.addField(
          `Skill #${i + 1}: ${s.skill || 'Untitled'} (${s.level || 'Unrated'})`,
          `Domain: ${s.domain || '—'} | Proof Verified: ${s.verifiedProof ? 'Yes' : 'No'} | Evidence: ${s.evidence || '—'}`,
        );
      });
    }
    pdf.addSectionTitle('3. Find Your Unique Combination');
    pdf.addField('Skill Intersection', d.combinationIntersection);
    pdf.addField('Who Needs This Most', d.whoNeedsThis);
    pdf.addField('Unfair Advantage Statement', d.unfairAdvantageStatement);
    pdf.addSectionTitle('4. The 90-Day Skill Add');
    pdf.addField('Skill to Add', d.skillToAdd);
    pdf.addField('Why It Multiplies Value', d.whyThisMultipliesValue);
    pdf.addField('How to Prove It in 90 Days', d.howToProveIn90Days);
    pdf.addField('90-Day Milestone', d.ninetyDayMilestone);
  } else if (wsId === 'ws5') {
    const d = data as unknown as Ws5Data;
    pdf.addSectionTitle('1. Bring Everything Forward');
    pdf.addField('Target Direction', d.targetDirection);
    pdf.addField('Core Gaps to Close', d.coreGapsToClose);
    pdf.addField('Unfair Combination', d.unfairCombination);
    pdf.addField('90-Day Skill Add', d.skillAdd90Day);
    pdf.addSectionTitle('2. The 12-Month Shipping Calendar');
    if (Array.isArray(d.projects12)) {
      d.projects12.forEach((p) => {
        pdf.addField(
          `${p.monthLabel}: ${p.projectTitle || '(Blank)'} — ${p.status}`,
          `Problem: ${p.problemSolved || '—'} | Skills: ${p.skillsProven || '—'} | Link: ${p.shipUrl || '—'}`,
        );
      });
    }
    pdf.addSectionTitle('3. Sharing Commitment');
    pdf.addField('Platforms', d.sharingPlatforms);
    pdf.addField('Cadence', d.sharingCadence);
    pdf.addField('Format', d.sharingFormat);
    pdf.addField('Commitment Statement', d.sharingCommitmentStatement);
    pdf.addSectionTitle('4. 12-Month Review');
    pdf.addField('Total Projects Shipped', d.reviewShippedCount);
    pdf.addField('Biggest Growth Area', d.reviewBiggestGrowth);
    pdf.addField('What Worked Best', d.reviewWhatWorked);
    pdf.addField('Next Year Focus', d.reviewNextYearFocus);
  } else if (wsId === 'ws6') {
    const d = data as unknown as Ws6Data;
    pdf.addSectionTitle('1. Your Current Reality');
    pdf.addField('Current Weekly Hours Available', d.currentWeeklyHours);
    pdf.addField('Energy Drains', d.currentEnergyDrains);
    pdf.addField('Time Leaks', d.currentTimeLeaks);
    pdf.addField('Fixed Commitments', d.currentCommitments);
    pdf.addSectionTitle('2. Design Your Ideal Week');
    if (Array.isArray(d.idealSchedule)) {
      d.idealSchedule.forEach((r) => {
        pdf.addField(
          r.day,
          `Deep Work: ${r.deepWork || '—'} | Learning: ${r.learning || '—'} | Project: ${r.project || '—'} | Sharing: ${r.sharing || '—'} | Recovery: ${r.recovery || '—'}`,
        );
      });
    }
    pdf.addSectionTitle('3. The 3 Non-Negotiables');
    pdf.addField('Non-Negotiable 1', d.nonNegotiable1);
    pdf.addField('Non-Negotiable 2', d.nonNegotiable2);
    pdf.addField('Non-Negotiable 3', d.nonNegotiable3);
    pdf.addSectionTitle('4. Your Decision Filter');
    pdf.addField('Automatic Yes Criteria', d.decisionFilterYes);
    pdf.addField('Automatic No Criteria', d.decisionFilterNo);
    pdf.addField('Key Filter Question', d.decisionFilterQuestion);
    pdf.addSectionTitle('5. The 1-Week Test');
    pdf.addField('Start Date', d.weekTestStartDate);
    pdf.addField('Success Metric', d.weekTestSuccessMetric);
    pdf.addField('Result', d.weekTestResult);
    pdf.addField('Adjustment', d.weekTestAdjustment);
  }
}

export function exportWorksheetPdf(wsId: WorksheetId, data: Record<string, unknown>, completionPct: number) {
  const pdf = createPdfDoc();
  renderWorksheetToPdf(pdf, wsId, data, completionPct);
  pdf.doc.save(`signature-s-worksheet-${WORKSHEET_META[wsId].number}.pdf`);
}

export function exportAllWorksheetsPdf(worksheets: WorksheetRecord[]) {
  const pdf = createPdfDoc();
  const ids: WorksheetId[] = ['ws1', 'ws2', 'ws3', 'ws4', 'ws5', 'ws6'];
  ids.forEach((id, idx) => {
    if (idx > 0) pdf.addPage();
    const record = worksheets.find((w) => w.id === id);
    renderWorksheetToPdf(pdf, id, record?.data || {}, record?.completionPct || 0);
  });
  pdf.doc.save('signature-s-complete-workbook.pdf');
}

export function exportProjectsCalendarPdf(projects: ProjectDoc[]) {
  const pdf = createPdfDoc();
  pdf.addHeader('Signature S Workspace', '12-Month Project Shipping Calendar', 'Complete project roadmap, URLs, milestones, and user-testing notes');
  const sorted = [...projects].sort((a, b) => a.monthIndex - b.monthIndex);
  sorted.forEach((p) => {
    pdf.addSectionTitle(`Month ${p.monthIndex}: ${p.title || 'Untitled Project'} — ${p.status}`);
    pdf.addField('Problem Being Solved', p.problem);
    pdf.addField('Target Users', p.targetUsers);
    pdf.addField('Skills Demonstrated', p.skillsDemonstrated);
    pdf.addField('Deadline', p.deadline || '—');
    pdf.addField('Links', `GitHub: ${p.githubUrl || '—'} | Live: ${p.liveUrl || '—'} | Docs: ${p.docsUrl || '—'}`);
    const ms = p.milestones.map((m) => `[${m.done ? 'x' : ' '}] ${m.title}`).join('; ');
    pdf.addField('Milestones', ms || '—');
    pdf.addField('Feedback & Testing Notes', p.feedbackNotes);
  });
  pdf.doc.save('signature-s-12-month-projects.pdf');
}

export function exportDailyReportPdf(
  date: string,
  tasks: DailyTask[],
  sessions: FocusSession[],
  reflection?: DailyReflection,
) {
  const pdf = createPdfDoc();
  pdf.addHeader('Signature S Daily Report', date, 'Actual tasks, focus sessions, and daily reflection');
  pdf.addSectionTitle('Daily Tasks');
  if (tasks.length === 0) {
    pdf.addField('Tasks', 'No tasks recorded for this date.');
  } else {
    tasks.forEach((t, i) => {
      pdf.addField(
        `${i + 1}. [${t.status.toUpperCase()}] ${t.title} · ${t.category} · ${t.priority}`,
        `${t.description || '—'} (Est: ${t.estimatedMinutes}m / Actual: ${t.actualMinutes}m)`,
      );
    });
  }
  pdf.addSectionTitle('Focus Sessions');
  if (sessions.length === 0) {
    pdf.addField('Sessions', 'No focus sessions recorded for this date.');
  } else {
    sessions.forEach((s, i) => {
      pdf.addField(`${i + 1}. ${s.label || s.category} · ${s.durationMinutes} min`, s.notes || '—');
    });
  }
  pdf.addSectionTitle('Daily Reflection');
  pdf.addField('What did I learn today?', reflection?.learned);
  pdf.addField('What did I build today?', reflection?.built);
  pdf.addField('What did I struggle with?', reflection?.struggled);
  pdf.addField('What did I accomplish?', reflection?.accomplished);
  pdf.addField('What should I improve tomorrow?', reflection?.improveTomorrow);
  pdf.doc.save(`signature-s-daily-${date}.pdf`);
}

export function exportWeeklyReportPdf(review: WeeklyReview) {
  const pdf = createPdfDoc();
  pdf.addHeader('Signature S Weekly Review', review.weekId, `Planned: ${review.plannedCount} · Completed: ${review.completedCount}`);
  pdf.addSectionTitle('Weekly Reflection');
  pdf.addField('What worked?', review.whatWorked);
  pdf.addField("What didn't work?", review.whatDidntWork);
  pdf.addField('What did I complete?', review.completedSummary);
  pdf.addField('What will I change next week?', review.changeNextWeek);
  pdf.addField('Did I ship something?', review.shippedSomething ? `Yes — ${review.shippedDetail || ''}` : 'No');
  pdf.doc.save(`signature-s-weekly-${review.weekId}.pdf`);
}

export function downloadJsonBackup(payload: unknown, filename = 'signature-s-workspace-backup.json') {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
