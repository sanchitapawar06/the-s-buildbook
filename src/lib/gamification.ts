import type {
  DailyReflection,
  DailyTask,
  FocusSession,
  ProjectDoc,
  WeeklyReview,
  WorksheetRecord,
  XpConfig,
} from '../types';
import { getISOWeekId, getTodayISO } from '../types';

export interface LevelDefinition {
  name: string;
  minXp: number;
  maxXp: number;
}

export const LEVELS: LevelDefinition[] = [
  { name: 'Beginner', minXp: 0, maxXp: 249 },
  { name: 'Explorer', minXp: 250, maxXp: 599 },
  { name: 'Builder', minXp: 600, maxXp: 1199 },
  { name: 'Practitioner', minXp: 1200, maxXp: 2199 },
  { name: 'Creator', minXp: 2200, maxXp: 3699 },
  { name: 'Innovator', minXp: 3700, maxXp: 5999 },
  { name: 'Master Builder', minXp: 6000, maxXp: 100000 },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  progressLabel: string;
}

export interface GamificationSummary {
  totalXp: number;
  xpBreakdown: {
    tasks: number;
    deepWork: number;
    learning: number;
    milestones: number;
    weeklyReviews: number;
    monthlyProjects: number;
  };
  currentLevel: LevelDefinition;
  nextLevel: LevelDefinition | null;
  levelProgressPct: number;
  currentDailyStreak: number;
  longestDailyStreak: number;
  currentWeeklyStreak: number;
  longestWeeklyStreak: number;
  projectShippingStreak: number;
  activeDatesSet: Set<string>;
  achievements: AchievementDef[];
}

function addDaysISO(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + delta);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function computeGamification(params: {
  tasks: DailyTask[];
  sessions: FocusSession[];
  projects: ProjectDoc[];
  reviews: WeeklyReview[];
  reflections: DailyReflection[];
  worksheets: WorksheetRecord[];
  restDays: string[];
  xpConfig: XpConfig;
}): GamificationSummary {
  const { tasks, sessions, projects, reviews, reflections, worksheets, restDays, xpConfig } = params;

  const completedTasks = tasks.filter((t) => t.status === 'completed');
  const deepWorkSessions = sessions.filter((s) => s.mode !== 'shortBreak' && s.mode !== 'longBreak' && (s.category === 'Deep Work' || s.category === 'Project'));
  const learningSessions = sessions.filter((s) => s.mode !== 'shortBreak' && s.mode !== 'longBreak' && s.category === 'Learning');
  const doneMilestones = projects.reduce(
    (sum, p) => sum + (Array.isArray(p.milestones) ? p.milestones.filter((m) => m.done).length : 0),
    0,
  );
  const shippedProjects = projects.filter((p) => p.status === 'Shipped');

  const xpBreakdown = {
    tasks: completedTasks.length * xpConfig.taskCompleted,
    deepWork: deepWorkSessions.length * xpConfig.deepWorkSession,
    learning: learningSessions.length * xpConfig.learningSession,
    milestones: doneMilestones * xpConfig.projectMilestone,
    weeklyReviews: reviews.length * xpConfig.weeklyReview,
    monthlyProjects: shippedProjects.length * xpConfig.monthlyProject,
  };

  const totalXp =
    xpBreakdown.tasks +
    xpBreakdown.deepWork +
    xpBreakdown.learning +
    xpBreakdown.milestones +
    xpBreakdown.weeklyReviews +
    xpBreakdown.monthlyProjects;

  let levelIdx = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    if (totalXp >= LEVELS[i].minXp) levelIdx = i;
  }
  const currentLevel = LEVELS[levelIdx];
  const nextLevel = levelIdx < LEVELS.length - 1 ? LEVELS[levelIdx + 1] : null;
  const levelProgressPct = nextLevel
    ? Math.min(100, Math.round(((totalXp - currentLevel.minXp) / (nextLevel.minXp - currentLevel.minXp)) * 100))
    : 100;

  // Build real active dates (only actual completed tasks, focus sessions, or written reflections)
  const activeDatesSet = new Set<string>();
  completedTasks.forEach((t) => activeDatesSet.add(t.date));
  sessions
    .filter((s) => s.mode === 'focus' || s.mode === 'custom')
    .forEach((s) => activeDatesSet.add(s.date));
  reflections.forEach((r) => {
    const hasContent = [r.learned, r.built, r.struggled, r.accomplished, r.improveTomorrow].some(
      (x) => typeof x === 'string' && x.trim().length > 0,
    );
    if (hasContent) activeDatesSet.add(r.date);
  });

  const restSet = new Set<string>(restDays);
  reflections.forEach((r) => {
    if (r.isRestDay) restSet.add(r.date);
  });

  // Daily streak (rest days bridge without incrementing or breaking!)
  const today = getTodayISO();
  let currentDailyStreak = 0;
  if (activeDatesSet.size > 0) {
    let cursor = today;
    // Allow today to not yet have an entry if yesterday was active or rest
    if (!activeDatesSet.has(cursor) && !restSet.has(cursor)) {
      cursor = addDaysISO(cursor, -1);
    }
    for (let guard = 0; guard < 730; guard++) {
      if (activeDatesSet.has(cursor)) {
        currentDailyStreak++;
        cursor = addDaysISO(cursor, -1);
      } else if (restSet.has(cursor)) {
        // Rest day bridges streak without unfairly penalizing
        cursor = addDaysISO(cursor, -1);
      } else {
        break;
      }
    }
  }

  // Longest daily streak
  const sortedActive = Array.from(activeDatesSet).sort();
  let longestDailyStreak = 0;
  if (sortedActive.length > 0) {
    let running = 1;
    longestDailyStreak = 1;
    for (let i = 1; i < sortedActive.length; i++) {
      let prev = addDaysISO(sortedActive[i - 1], 1);
      let bridged = false;
      while (prev < sortedActive[i]) {
        if (restSet.has(prev)) {
          prev = addDaysISO(prev, 1);
          bridged = true;
        } else {
          bridged = false;
          break;
        }
      }
      if (prev === sortedActive[i] && (bridged || addDaysISO(sortedActive[i - 1], 1) === sortedActive[i])) {
        running++;
      } else {
        running = 1;
      }
      if (running > longestDailyStreak) longestDailyStreak = running;
    }
  }

  // Weekly consistency streak (based on weeks with >= 1 active day or review)
  const activeWeeks = new Set<string>();
  activeDatesSet.forEach((ds) => {
    const [y, m, d] = ds.split('-').map(Number);
    activeWeeks.add(getISOWeekId(new Date(y, m - 1, d)));
  });
  reviews.forEach((rv) => activeWeeks.add(rv.weekId));

  let currentWeeklyStreak = 0;
  if (activeWeeks.size > 0) {
    const d = new Date();
    const thisWeek = getISOWeekId(d);
    if (!activeWeeks.has(thisWeek)) {
      d.setDate(d.getDate() - 7);
    }
    for (let guard = 0; guard < 104; guard++) {
      const wId = getISOWeekId(d);
      if (activeWeeks.has(wId)) {
        currentWeeklyStreak++;
        d.setDate(d.getDate() - 7);
      } else {
        break;
      }
    }
  }

  const sortedWeeks = Array.from(activeWeeks).sort();
  let longestWeeklyStreak = 0;
  if (sortedWeeks.length > 0) {
    let run = 1;
    longestWeeklyStreak = 1;
    for (let i = 1; i < sortedWeeks.length; i++) {
      const [y1, w1] = sortedWeeks[i - 1].split('-W').map(Number);
      const [y2, w2] = sortedWeeks[i].split('-W').map(Number);
      const isConsec = (y1 === y2 && w2 === w1 + 1) || (y2 === y1 + 1 && w1 >= 52 && w2 === 1);
      run = isConsec ? run + 1 : 1;
      if (run > longestWeeklyStreak) longestWeeklyStreak = run;
    }
  }

  // Project shipping streak (consecutive monthIndex marked Shipped starting from earliest shipped or latest shipped)
  const shippedMonths = new Set(shippedProjects.map((p) => p.monthIndex));
  let projectShippingStreak = 0;
  let maxShipRun = 0;
  for (let m = 1; m <= 12; m++) {
    if (shippedMonths.has(m)) {
      projectShippingStreak++;
      if (projectShippingStreak > maxShipRun) maxShipRun = projectShippingStreak;
    } else {
      projectShippingStreak = 0;
    }
  }
  projectShippingStreak = maxShipRun;

  // Real achievement unlocks — zero fake awards
  const completedWorksheetsCount = worksheets.filter((w) => w.completionPct >= 100).length;
  const indepCodingCount = sessions.filter((s) => s.isIndependentCoding).length;

  const achievements: AchievementDef[] = [
    {
      id: 'first-task',
      title: 'First Completed Task',
      description: 'Mark your first planned daily task as completed.',
      unlocked: completedTasks.length >= 1,
      progressLabel: `${Math.min(completedTasks.length, 1)} / 1`,
    },
    {
      id: 'seven-day-streak',
      title: 'First Seven-Day Streak',
      description: 'Maintain seven consecutive days of real recorded activity.',
      unlocked: longestDailyStreak >= 7,
      progressLabel: `${Math.min(longestDailyStreak, 7)} / 7 days`,
    },
    {
      id: 'independent-coding',
      title: 'First Independent Coding Session',
      description: 'Log a focus session flagged as independent coding.',
      unlocked: indepCodingCount >= 1,
      progressLabel: `${Math.min(indepCodingCount, 1)} / 1`,
    },
    {
      id: 'first-milestone',
      title: 'First Project Milestone',
      description: 'Complete your first milestone on any monthly project.',
      unlocked: doneMilestones >= 1,
      progressLabel: `${Math.min(doneMilestones, 1)} / 1`,
    },
    {
      id: 'first-worksheet',
      title: 'First Completed Worksheet',
      description: 'Reach 100% completion on any of the six worksheets.',
      unlocked: completedWorksheetsCount >= 1,
      progressLabel: `${Math.min(completedWorksheetsCount, 1)} / 1`,
    },
    {
      id: 'first-shipped',
      title: 'First Shipped Project',
      description: 'Move a project in your 12-month calendar to Shipped status.',
      unlocked: shippedProjects.length >= 1,
      progressLabel: `${Math.min(shippedProjects.length, 1)} / 1`,
    },
    {
      id: 'thirty-day-consistency',
      title: '30-Day Consistency Milestone',
      description: 'Record 30 days of authentic execution (total active days or streak).',
      unlocked: longestDailyStreak >= 30 || activeDatesSet.size >= 30,
      progressLabel: `${Math.min(Math.max(longestDailyStreak, activeDatesSet.size), 30)} / 30 days`,
    },
    {
      id: 'all-worksheets',
      title: 'All Six Worksheets Completed',
      description: 'Complete every section across Worksheets 1 through 6.',
      unlocked: completedWorksheetsCount >= 6,
      progressLabel: `${completedWorksheetsCount} / 6`,
    },
    {
      id: 'twelve-projects',
      title: 'Twelve Monthly Projects Shipped',
      description: 'Ship all 12 projects across your annual building calendar.',
      unlocked: shippedProjects.length >= 12,
      progressLabel: `${shippedProjects.length} / 12`,
    },
  ];

  return {
    totalXp,
    xpBreakdown,
    currentLevel,
    nextLevel,
    levelProgressPct,
    currentDailyStreak,
    longestDailyStreak,
    currentWeeklyStreak,
    longestWeeklyStreak,
    projectShippingStreak,
    activeDatesSet,
    achievements,
  };
}
