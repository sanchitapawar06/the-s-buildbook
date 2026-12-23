export type NavPageId =
  | 'dashboard'
  | 'ws1'
  | 'ws2'
  | 'ws3'
  | 'ws4'
  | 'ws5'
  | 'ws6'
  | 'daily'
  | 'projects'
  | 'sharing'
  | 'focus'
  | 'analytics'
  | 'achievements'
  | 'weekly-review'
  | 'settings';

export type TaskCategory =
  | 'Deep Work'
  | 'Learning'
  | 'Project'
  | 'Sharing'
  | 'Exercise'
  | 'Recovery'
  | 'Personal';

export const TASK_CATEGORIES: TaskCategory[] = [
  'Deep Work',
  'Learning',
  'Project',
  'Sharing',
  'Exercise',
  'Recovery',
  'Personal',
];

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export const TASK_PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Critical'];

export type TaskStatus = 'pending' | 'completed' | 'skipped';

export type ProjectStatus =
  | 'Not Started'
  | 'Planning'
  | 'In Progress'
  | 'Testing'
  | 'Shipped'
  | 'Delayed';

export const PROJECT_STATUSES: ProjectStatus[] = [
  'Not Started',
  'Planning',
  'In Progress',
  'Testing',
  'Shipped',
  'Delayed',
];

export type SkillLevel = '' | 'Beginner' | 'Intermediate' | 'Advanced';

export type ContentPlatform = 'LinkedIn' | 'Instagram' | 'Twitter / X' | 'GitHub';
export const CONTENT_PLATFORMS: ContentPlatform[] = [
  'LinkedIn',
  'Instagram',
  'Twitter / X',
  'GitHub',
];

export type ContentStatus = 'Idea' | 'Drafting' | 'Scheduled' | 'Published';
export const CONTENT_STATUSES: ContentStatus[] = ['Idea', 'Drafting', 'Scheduled', 'Published'];

export type DayOfWeek =
  | 'Monday'
  | 'Tuesday'
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday';

export const DAYS_OF_WEEK: DayOfWeek[] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export interface XpConfig {
  taskCompleted: number;
  deepWorkSession: number;
  learningSession: number;
  projectMilestone: number;
  weeklyReview: number;
  monthlyProject: number;
}

export const DEFAULT_XP_CONFIG: XpConfig = {
  taskCompleted: 20,
  deepWorkSession: 35,
  learningSession: 25,
  projectMilestone: 75,
  weeklyReview: 100,
  monthlyProject: 300,
};

export interface UserProfile {
  ownerId: string;
  displayName: string;
  dailyFocus: string;
  xpConfig: XpConfig;
  restDays: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyTask {
  id: string;
  ownerId: string;
  date: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  estimatedMinutes: number;
  actualMinutes: number;
  status: TaskStatus;
  projectId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyReflection {
  id: string;
  ownerId: string;
  date: string;
  learned: string;
  built: string;
  struggled: string;
  accomplished: string;
  improveTomorrow: string;
  isRestDay: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  done: boolean;
}

export interface ProjectDoc {
  id: string;
  ownerId: string;
  monthIndex: number;
  title: string;
  problem: string;
  targetUsers: string;
  skillsDemonstrated: string;
  deadline: string;
  status: ProjectStatus;
  githubUrl: string;
  liveUrl: string;
  docsUrl: string;
  feedbackNotes: string;
  milestones: ProjectMilestone[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FocusSession {
  id: string;
  ownerId: string;
  date: string;
  mode: 'focus' | 'shortBreak' | 'longBreak' | 'custom';
  category: TaskCategory;
  durationMinutes: number;
  taskId: string;
  projectId: string;
  label: string;
  notes: string;
  isIndependentCoding: boolean;
  createdAt?: unknown;
}

export interface WeeklyReview {
  id: string;
  ownerId: string;
  weekId: string;
  whatWorked: string;
  whatDidntWork: string;
  completedSummary: string;
  changeNextWeek: string;
  shippedSomething: boolean;
  shippedDetail: string;
  plannedCount: number;
  completedCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContentPost {
  id: string;
  ownerId: string;
  platform: ContentPlatform;
  title: string;
  idea: string;
  publishDate: string;
  status: ContentStatus;
  postUrl: string;
  projectId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeeklyBlock {
  id: string;
  ownerId: string;
  day: DayOfWeek;
  startHour: number;
  durationHours: number;
  category: TaskCategory;
  title: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type WorksheetId = 'ws1' | 'ws2' | 'ws3' | 'ws4' | 'ws5' | 'ws6';

export interface WorksheetRecord {
  id: WorksheetId;
  ownerId: string;
  worksheetId: WorksheetId;
  data: Record<string, unknown>;
  completionPct: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// ---------- Worksheet Blank Templates ----------

export interface Ws1JobRow {
  id: string;
  roleTitle: string;
  company: string;
  link: string;
  mustHaveSkills: string;
  toolsStack: string;
  proofRequired: string;
  notes: string;
}

export interface Ws1Data {
  targetRoles: string;
  targetIndustries: string;
  targetLocations: string;
  jobListings: Ws1JobRow[];
  recurringSkills: string;
  recurringTools: string;
  recurringSignals: string;
  surprisingPatterns: string;
  honestStrengths: string;
  honestGaps: string;
  avoidingTasks: string;
  marketRealityCheck: string;
  takeForwardTop3: string;
  takeForwardDirection: string;
  takeForwardQuestions: string;
}

export interface Ws2GapRow {
  id: string;
  skillOrGap: string;
  appearsInJobs: string;
  currentEvidence: string;
  passesGapTest: string;
  impactScore: string;
  urgencyScore: string;
  rank: string;
}

export interface Ws2RootCauseRow {
  id: string;
  gapName: string;
  rootCauseCategory: string;
  explanation: string;
  evidenceMissing: string;
}

export interface Ws2Data {
  broughtFromWs1: string;
  gapTestRows: Ws2GapRow[];
  topRankedGaps: string;
  deprioritizedGaps: string;
  rootCauseRows: Ws2RootCauseRow[];
  patternAcrossCauses: string;
  singleHighestLeverageGap: string;
}

export interface Ws3GapProofItem {
  id: string;
  gapTitle: string;
  proofArtifact: string;
  successCriteria: string;
  deadline: string;
  subtopics: { id: string; label: string; done: boolean }[];
}

export interface Ws3CalendarBlock {
  id: string;
  period: string;
  milestone: string;
  deliverable: string;
  status: string;
}

export interface Ws3Data {
  broughtFromWs2: string;
  proofItems: Ws3GapProofItem[];
  calendar90Day: Ws3CalendarBlock[];
  antiTutorialRules: string;
  stopConsumingList: string;
  buildFirstCommitment: string;
  commitmentSignedName: string;
  commitmentDate: string;
}

export interface Ws4SkillRow {
  id: string;
  skill: string;
  domain: string;
  level: SkillLevel;
  evidence: string;
  verifiedProof: boolean;
}

export interface Ws4Data {
  experiencesInventory: string;
  knowledgeDomains: string;
  naturalStrengths: string;
  interestsObsessions: string;
  skillRatings: Ws4SkillRow[];
  combinationIntersection: string;
  whoNeedsThis: string;
  unfairAdvantageStatement: string;
  skillToAdd: string;
  whyThisMultipliesValue: string;
  howToProveIn90Days: string;
  ninetyDayMilestone: string;
}

export interface Ws5ProjectRow {
  id: string;
  monthLabel: string;
  projectTitle: string;
  problemSolved: string;
  skillsProven: string;
  status: ProjectStatus;
  shipUrl: string;
}

export interface Ws5Data {
  targetDirection: string;
  coreGapsToClose: string;
  unfairCombination: string;
  skillAdd90Day: string;
  projects12: Ws5ProjectRow[];
  sharingPlatforms: string;
  sharingCadence: string;
  sharingFormat: string;
  sharingCommitmentStatement: string;
  reviewShippedCount: string;
  reviewBiggestGrowth: string;
  reviewWhatWorked: string;
  reviewNextYearFocus: string;
}

export interface Ws6ScheduleRow {
  id: string;
  day: DayOfWeek;
  deepWork: string;
  learning: string;
  project: string;
  sharing: string;
  recovery: string;
}

export interface Ws6Data {
  currentWeeklyHours: string;
  currentEnergyDrains: string;
  currentTimeLeaks: string;
  currentCommitments: string;
  idealSchedule: Ws6ScheduleRow[];
  nonNegotiable1: string;
  nonNegotiable2: string;
  nonNegotiable3: string;
  decisionFilterYes: string;
  decisionFilterNo: string;
  decisionFilterQuestion: string;
  weekTestStartDate: string;
  weekTestSuccessMetric: string;
  weekTestResult: string;
  weekTestAdjustment: string;
}

export function createBlankId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createBlankWs1(): Ws1Data {
  return {
    targetRoles: '',
    targetIndustries: '',
    targetLocations: '',
    jobListings: [
      { id: 'job-1', roleTitle: '', company: '', link: '', mustHaveSkills: '', toolsStack: '', proofRequired: '', notes: '' },
      { id: 'job-2', roleTitle: '', company: '', link: '', mustHaveSkills: '', toolsStack: '', proofRequired: '', notes: '' },
      { id: 'job-3', roleTitle: '', company: '', link: '', mustHaveSkills: '', toolsStack: '', proofRequired: '', notes: '' },
    ],
    recurringSkills: '',
    recurringTools: '',
    recurringSignals: '',
    surprisingPatterns: '',
    honestStrengths: '',
    honestGaps: '',
    avoidingTasks: '',
    marketRealityCheck: '',
    takeForwardTop3: '',
    takeForwardDirection: '',
    takeForwardQuestions: '',
  };
}

export function createBlankWs2(): Ws2Data {
  return {
    broughtFromWs1: '',
    gapTestRows: [
      { id: 'gap-1', skillOrGap: '', appearsInJobs: '', currentEvidence: '', passesGapTest: '', impactScore: '', urgencyScore: '', rank: '' },
      { id: 'gap-2', skillOrGap: '', appearsInJobs: '', currentEvidence: '', passesGapTest: '', impactScore: '', urgencyScore: '', rank: '' },
      { id: 'gap-3', skillOrGap: '', appearsInJobs: '', currentEvidence: '', passesGapTest: '', impactScore: '', urgencyScore: '', rank: '' },
    ],
    topRankedGaps: '',
    deprioritizedGaps: '',
    rootCauseRows: [
      { id: 'rc-1', gapName: '', rootCauseCategory: '', explanation: '', evidenceMissing: '' },
      { id: 'rc-2', gapName: '', rootCauseCategory: '', explanation: '', evidenceMissing: '' },
    ],
    patternAcrossCauses: '',
    singleHighestLeverageGap: '',
  };
}

export function createBlankWs3(): Ws3Data {
  return {
    broughtFromWs2: '',
    proofItems: [
      {
        id: 'proof-1',
        gapTitle: '',
        proofArtifact: '',
        successCriteria: '',
        deadline: '',
        subtopics: [{ id: 'sub-1', label: '', done: false }],
      },
    ],
    calendar90Day: [
      { id: 'cal-1', period: 'Days 1–15', milestone: '', deliverable: '', status: 'Not Started' },
      { id: 'cal-2', period: 'Days 16–30', milestone: '', deliverable: '', status: 'Not Started' },
      { id: 'cal-3', period: 'Days 31–45', milestone: '', deliverable: '', status: 'Not Started' },
      { id: 'cal-4', period: 'Days 46–60', milestone: '', deliverable: '', status: 'Not Started' },
      { id: 'cal-5', period: 'Days 61–75', milestone: '', deliverable: '', status: 'Not Started' },
      { id: 'cal-6', period: 'Days 76–90', milestone: '', deliverable: '', status: 'Not Started' },
    ],
    antiTutorialRules: '',
    stopConsumingList: '',
    buildFirstCommitment: '',
    commitmentSignedName: '',
    commitmentDate: '',
  };
}

export function createBlankWs4(): Ws4Data {
  return {
    experiencesInventory: '',
    knowledgeDomains: '',
    naturalStrengths: '',
    interestsObsessions: '',
    skillRatings: [
      { id: 'skill-1', skill: '', domain: '', level: '', evidence: '', verifiedProof: false },
      { id: 'skill-2', skill: '', domain: '', level: '', evidence: '', verifiedProof: false },
      { id: 'skill-3', skill: '', domain: '', level: '', evidence: '', verifiedProof: false },
    ],
    combinationIntersection: '',
    whoNeedsThis: '',
    unfairAdvantageStatement: '',
    skillToAdd: '',
    whyThisMultipliesValue: '',
    howToProveIn90Days: '',
    ninetyDayMilestone: '',
  };
}

export function createBlankWs5(): Ws5Data {
  return {
    targetDirection: '',
    coreGapsToClose: '',
    unfairCombination: '',
    skillAdd90Day: '',
    projects12: Array.from({ length: 12 }, (_, idx) => ({
      id: `month-${String(idx + 1).padStart(2, '0')}`,
      monthLabel: `Month ${idx + 1}`,
      projectTitle: '',
      problemSolved: '',
      skillsProven: '',
      status: 'Not Started' as ProjectStatus,
      shipUrl: '',
    })),
    sharingPlatforms: '',
    sharingCadence: '',
    sharingFormat: '',
    sharingCommitmentStatement: '',
    reviewShippedCount: '',
    reviewBiggestGrowth: '',
    reviewWhatWorked: '',
    reviewNextYearFocus: '',
  };
}

export function createBlankWs6(): Ws6Data {
  return {
    currentWeeklyHours: '',
    currentEnergyDrains: '',
    currentTimeLeaks: '',
    currentCommitments: '',
    idealSchedule: DAYS_OF_WEEK.map((day) => ({
      id: `sched-${day.toLowerCase()}`,
      day,
      deepWork: '',
      learning: '',
      project: '',
      sharing: '',
      recovery: '',
    })),
    nonNegotiable1: '',
    nonNegotiable2: '',
    nonNegotiable3: '',
    decisionFilterYes: '',
    decisionFilterNo: '',
    decisionFilterQuestion: '',
    weekTestStartDate: '',
    weekTestSuccessMetric: '',
    weekTestResult: '',
    weekTestAdjustment: '',
  };
}

export function computeWorksheetCompletion(wsId: WorksheetId, rawData: Record<string, unknown>): number {
  const filledStrings = (vals: unknown[]): [number, number] => {
    let filled = 0;
    for (const v of vals) {
      if (typeof v === 'string' && v.trim().length > 0) filled++;
    }
    return [filled, vals.length];
  };

  if (wsId === 'ws1') {
    const d = rawData as unknown as Ws1Data;
    const scalarChecks = [
      d.targetRoles, d.targetIndustries, d.targetLocations,
      d.recurringSkills, d.recurringTools, d.recurringSignals, d.surprisingPatterns,
      d.honestStrengths, d.honestGaps, d.avoidingTasks, d.marketRealityCheck,
      d.takeForwardTop3, d.takeForwardDirection, d.takeForwardQuestions,
    ];
    const [f1, t1] = filledStrings(scalarChecks);
    const hasJob = Array.isArray(d.jobListings) && d.jobListings.some((j) => j.roleTitle?.trim() || j.company?.trim());
    return Math.round(((f1 + (hasJob ? 1 : 0)) / (t1 + 1)) * 100);
  }
  if (wsId === 'ws2') {
    const d = rawData as unknown as Ws2Data;
    const [f1, t1] = filledStrings([
      d.broughtFromWs1, d.topRankedGaps, d.deprioritizedGaps,
      d.patternAcrossCauses, d.singleHighestLeverageGap,
    ]);
    const hasGap = Array.isArray(d.gapTestRows) && d.gapTestRows.some((g) => g.skillOrGap?.trim());
    const hasRoot = Array.isArray(d.rootCauseRows) && d.rootCauseRows.some((r) => r.gapName?.trim() || r.explanation?.trim());
    return Math.round(((f1 + (hasGap ? 1 : 0) + (hasRoot ? 1 : 0)) / (t1 + 2)) * 100);
  }
  if (wsId === 'ws3') {
    const d = rawData as unknown as Ws3Data;
    const [f1, t1] = filledStrings([
      d.broughtFromWs2, d.antiTutorialRules, d.stopConsumingList,
      d.buildFirstCommitment, d.commitmentSignedName, d.commitmentDate,
    ]);
    const hasProof = Array.isArray(d.proofItems) && d.proofItems.some((p) => p.gapTitle?.trim() || p.proofArtifact?.trim());
    const hasCal = Array.isArray(d.calendar90Day) && d.calendar90Day.some((c) => c.milestone?.trim() || c.deliverable?.trim());
    return Math.round(((f1 + (hasProof ? 1 : 0) + (hasCal ? 1 : 0)) / (t1 + 2)) * 100);
  }
  if (wsId === 'ws4') {
    const d = rawData as unknown as Ws4Data;
    const [f1, t1] = filledStrings([
      d.experiencesInventory, d.knowledgeDomains, d.naturalStrengths, d.interestsObsessions,
      d.combinationIntersection, d.whoNeedsThis, d.unfairAdvantageStatement,
      d.skillToAdd, d.whyThisMultipliesValue, d.howToProveIn90Days, d.ninetyDayMilestone,
    ]);
    const hasSkill = Array.isArray(d.skillRatings) && d.skillRatings.some((s) => s.skill?.trim() && s.level);
    return Math.round(((f1 + (hasSkill ? 1 : 0)) / (t1 + 1)) * 100);
  }
  if (wsId === 'ws5') {
    const d = rawData as unknown as Ws5Data;
    const [f1, t1] = filledStrings([
      d.targetDirection, d.coreGapsToClose, d.unfairCombination, d.skillAdd90Day,
      d.sharingPlatforms, d.sharingCadence, d.sharingFormat, d.sharingCommitmentStatement,
      d.reviewShippedCount, d.reviewBiggestGrowth, d.reviewWhatWorked, d.reviewNextYearFocus,
    ]);
    const projFilled = Array.isArray(d.projects12) ? d.projects12.filter((p) => p.projectTitle?.trim()).length : 0;
    const projPts = Math.min(projFilled, 12) / 12;
    return Math.round(((f1 + projPts * 4) / (t1 + 4)) * 100);
  }
  if (wsId === 'ws6') {
    const d = rawData as unknown as Ws6Data;
    const [f1, t1] = filledStrings([
      d.currentWeeklyHours, d.currentEnergyDrains, d.currentTimeLeaks, d.currentCommitments,
      d.nonNegotiable1, d.nonNegotiable2, d.nonNegotiable3,
      d.decisionFilterYes, d.decisionFilterNo, d.decisionFilterQuestion,
      d.weekTestStartDate, d.weekTestSuccessMetric, d.weekTestResult, d.weekTestAdjustment,
    ]);
    const schedFilled = Array.isArray(d.idealSchedule)
      ? d.idealSchedule.filter((r) => r.deepWork?.trim() || r.learning?.trim() || r.project?.trim()).length
      : 0;
    const schedPts = Math.min(schedFilled, 7) / 7;
    return Math.round(((f1 + schedPts * 3) / (t1 + 3)) * 100);
  }
  return 0;
}

export const WORKSHEET_META: Record<WorksheetId, { number: number; title: string; subtitle: string; sections: string[] }> = {
  ws1: {
    number: 1,
    title: 'Discover the Real World',
    subtitle: 'Market Intelligence & Honest Self-Assessment',
    sections: ['Job Market Intelligence', 'Pattern Spotting', 'The Honest Mirror', "What You're Taking Forward"],
  },
  ws2: {
    number: 2,
    title: 'Find Your Gaps',
    subtitle: 'Evidence-Backed Gap Identification & Root Cause',
    sections: ['Bring Forward from Worksheet 1', 'The Gap Test', 'Rank Your Gaps', 'The Root Cause'],
  },
  ws3: {
    number: 3,
    title: 'The 90-Day Proof Plan',
    subtitle: 'Tangible Proof Milestones & Execution Calendar',
    sections: ['Bring Forward from Worksheet 2', 'Define the Proof for Each Gap', 'The 90-Day Calendar', 'The Anti-Tutorial Commitment'],
  },
  ws4: {
    number: 4,
    title: 'Your Unfair Combination',
    subtitle: 'Skill Inventory, Ratings & Differentiating Edge',
    sections: ['What You Already Have', 'Rate Each Skill', 'Find Your Unique Combination', 'The 90-Day Skill Add'],
  },
  ws5: {
    number: 5,
    title: '12 Months of Building',
    subtitle: 'Annual Shipping Roadmap & Public Accountability',
    sections: ['Bring Everything Forward', 'The 12-Month Shipping Calendar', 'Sharing Commitment', '12-Month Review'],
  },
  ws6: {
    number: 6,
    title: 'Design Your Week',
    subtitle: 'Sustainable Weekly Architecture & Decision Filter',
    sections: ['Your Current Reality', 'Design Your Ideal Week', 'The 3 Non-Negotiables', 'Your Decision Filter', 'The 1-Week Test'],
  },
};

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getISOWeekId(date: Date = new Date()): string {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((tmp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function formatLongDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}
