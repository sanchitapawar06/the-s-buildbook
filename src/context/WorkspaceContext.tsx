import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { computeGamification, GamificationSummary } from '../lib/gamification';
import type {
  ContentPost,
  DailyReflection,
  DailyTask,
  FocusSession,
  NavPageId,
  ProjectDoc,
  UserProfile,
  WeeklyBlock,
  WeeklyReview,
  WorksheetId,
  WorksheetRecord,
  XpConfig,
} from '../types';
import {
  computeWorksheetCompletion,
  createBlankId,
  createBlankWs1,
  createBlankWs2,
  createBlankWs3,
  createBlankWs4,
  createBlankWs5,
  createBlankWs6,
  DEFAULT_XP_CONFIG,
  normalizeUrl,
} from '../types';

const STORAGE_KEY = 'signature-s-career-os-v1';
const LOCAL_OWNER_ID = 'local';

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'gold' | 'neutral' | 'error';
}

export function getBlankWorksheetData(wsId: WorksheetId): Record<string, unknown> {
  switch (wsId) {
    case 'ws1':
      return createBlankWs1() as unknown as Record<string, unknown>;
    case 'ws2':
      return createBlankWs2() as unknown as Record<string, unknown>;
    case 'ws3':
      return createBlankWs3() as unknown as Record<string, unknown>;
    case 'ws4':
      return createBlankWs4() as unknown as Record<string, unknown>;
    case 'ws5':
      return createBlankWs5() as unknown as Record<string, unknown>;
    case 'ws6':
      return createBlankWs6() as unknown as Record<string, unknown>;
  }
}

export function makeBlankProject(monthIndex: number): ProjectDoc {
  return {
    id: `month-${String(monthIndex).padStart(2, '0')}`,
    ownerId: LOCAL_OWNER_ID,
    monthIndex,
    title: '',
    problem: '',
    targetUsers: '',
    skillsDemonstrated: '',
    deadline: '',
    status: 'Not Started',
    githubUrl: '',
    liveUrl: '',
    docsUrl: '',
    feedbackNotes: '',
    milestones: [],
  };
}

interface StoredWorkspaceState {
  profile: UserProfile;
  worksheets: WorksheetRecord[];
  tasks: DailyTask[];
  reflections: DailyReflection[];
  projects: ProjectDoc[];
  sessions: FocusSession[];
  reviews: WeeklyReview[];
  contentPosts: ContentPost[];
  weeklyBlocks: WeeklyBlock[];
}

function createEmptyState(): StoredWorkspaceState {
  return {
    profile: {
      ownerId: LOCAL_OWNER_ID,
      displayName: '',
      dailyFocus: '',
      xpConfig: { ...DEFAULT_XP_CONFIG },
      restDays: [],
    },
    worksheets: [],
    tasks: [],
    reflections: [],
    projects: [],
    sessions: [],
    reviews: [],
    contentPosts: [],
    weeklyBlocks: [],
  };
}

function loadStateFromStorage(): StoredWorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createEmptyState();
    const parsed = JSON.parse(raw) as Partial<StoredWorkspaceState>;
    const empty = createEmptyState();
    return {
      profile: {
        ownerId: LOCAL_OWNER_ID,
        displayName: typeof parsed.profile?.displayName === 'string' ? parsed.profile.displayName : '',
        dailyFocus: typeof parsed.profile?.dailyFocus === 'string' ? parsed.profile.dailyFocus : '',
        xpConfig: { ...DEFAULT_XP_CONFIG, ...(parsed.profile?.xpConfig || {}) },
        restDays: Array.isArray(parsed.profile?.restDays) ? parsed.profile.restDays : [],
      },
      worksheets: Array.isArray(parsed.worksheets) ? parsed.worksheets : empty.worksheets,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : empty.tasks,
      reflections: Array.isArray(parsed.reflections) ? parsed.reflections : empty.reflections,
      projects: Array.isArray(parsed.projects) ? parsed.projects : empty.projects,
      sessions: Array.isArray(parsed.sessions) ? parsed.sessions : empty.sessions,
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : empty.reviews,
      contentPosts: Array.isArray(parsed.contentPosts) ? parsed.contentPosts : empty.contentPosts,
      weeklyBlocks: Array.isArray(parsed.weeklyBlocks) ? parsed.weeklyBlocks : empty.weeklyBlocks,
    };
  } catch {
    return createEmptyState();
  }
}

interface WorkspaceContextValue {
  dataLoading: boolean;
  activePage: NavPageId;
  setActivePage: (p: NavPageId) => void;
  selectedProjectId: string | null;
  setSelectedProjectId: (id: string | null) => void;
  profile: UserProfile;
  worksheets: WorksheetRecord[];
  getWorksheetData: (wsId: WorksheetId) => { data: Record<string, unknown>; completionPct: number };
  tasks: DailyTask[];
  reflections: DailyReflection[];
  projects: ProjectDoc[];
  sessions: FocusSession[];
  reviews: WeeklyReview[];
  contentPosts: ContentPost[];
  weeklyBlocks: WeeklyBlock[];
  gamification: GamificationSummary;
  savingState: 'idle' | 'saving' | 'saved';
  toasts: ToastNotice[];
  dismissToast: (id: string) => void;
  notify: (message: string, tone?: ToastNotice['tone']) => void;
  // Mutations
  saveProfile: (partial: Partial<Pick<UserProfile, 'displayName' | 'dailyFocus' | 'xpConfig' | 'restDays'>>) => Promise<void>;
  saveWorksheet: (wsId: WorksheetId, data: Record<string, unknown>) => Promise<void>;
  resetWorksheet: (wsId: WorksheetId) => Promise<void>;
  addTask: (task: Omit<DailyTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string | undefined>;
  updateTask: (taskId: string, patch: Partial<Omit<DailyTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  saveReflection: (date: string, patch: Omit<DailyReflection, 'id' | 'ownerId' | 'date' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  toggleRestDay: (date: string) => Promise<void>;
  saveProject: (project: ProjectDoc) => Promise<void>;
  logFocusSession: (session: Omit<FocusSession, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
  deleteFocusSession: (sessionId: string) => Promise<void>;
  saveWeeklyReview: (review: Omit<WeeklyReview, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  saveContentPost: (post: Omit<ContentPost, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteContentPost: (postId: string) => Promise<void>;
  saveWeeklyBlock: (block: Omit<WeeklyBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<void>;
  deleteWeeklyBlock: (blockId: string) => Promise<void>;
  resetEntireWorkspace: () => Promise<void>;
  importWorkspaceBackup: (json: Record<string, unknown>) => Promise<void>;
  buildBackupPayload: () => Record<string, unknown>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<StoredWorkspaceState>(() => loadStateFromStorage());
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const saveTimerRef = useRef<number | null>(null);
  const hydratedRef = useRef(false);

  const notify = useCallback((message: string, tone: ToastNotice['tone'] = 'gold') => {
    const id = createBlankId();
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const markSaved = useCallback(() => {
    setSavingState('saved');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => setSavingState('idle'), 2000);
  }, []);

  // Persist every state change automatically to localStorage
  useEffect(() => {
    if (!hydratedRef.current) {
      hydratedRef.current = true;
      return;
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      markSaved();
    } catch {
      notify('Browser storage is full or unavailable. Export a JSON backup.', 'error');
    }
  }, [state, markSaved, notify]);

  const profile = state.profile;

  // Always expose 12 monthly project slots
  const projects: ProjectDoc[] = useMemo(() => {
    const byMonth = new Map<number, ProjectDoc>();
    state.projects.forEach((p) => byMonth.set(p.monthIndex, p));
    return Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      return byMonth.get(m) || makeBlankProject(m);
    });
  }, [state.projects]);

  const getWorksheetData = useCallback(
    (wsId: WorksheetId) => {
      const existing = state.worksheets.find((w) => w.id === wsId);
      if (!existing) {
        return { data: getBlankWorksheetData(wsId), completionPct: 0 };
      }
      return {
        data: { ...getBlankWorksheetData(wsId), ...(existing.data || {}) },
        completionPct: existing.completionPct ?? 0,
      };
    },
    [state.worksheets],
  );

  const worksheets: WorksheetRecord[] = useMemo(() => {
    const ids: WorksheetId[] = ['ws1', 'ws2', 'ws3', 'ws4', 'ws5', 'ws6'];
    return ids.map((id) => {
      const existing = state.worksheets.find((w) => w.id === id);
      if (existing) return existing;
      return {
        id,
        ownerId: LOCAL_OWNER_ID,
        worksheetId: id,
        data: getBlankWorksheetData(id),
        completionPct: 0,
      };
    });
  }, [state.worksheets]);

  const gamification = useMemo(
    () =>
      computeGamification({
        tasks: state.tasks,
        sessions: state.sessions,
        projects,
        reviews: state.reviews,
        reflections: state.reflections,
        worksheets,
        restDays: profile.restDays,
        xpConfig: profile.xpConfig,
      }),
    [state.tasks, state.sessions, projects, state.reviews, state.reflections, worksheets, profile.restDays, profile.xpConfig],
  );

  // ---------- Mutations ----------

  const saveProfile = useCallback(
    async (partial: Partial<Pick<UserProfile, 'displayName' | 'dailyFocus' | 'xpConfig' | 'restDays'>>) => {
      setState((prev) => {
        const sanitizedXp: XpConfig = {
          taskCompleted: Math.min(5000, Math.max(0, Number(partial.xpConfig?.taskCompleted ?? prev.profile.xpConfig.taskCompleted))),
          deepWorkSession: Math.min(5000, Math.max(0, Number(partial.xpConfig?.deepWorkSession ?? prev.profile.xpConfig.deepWorkSession))),
          learningSession: Math.min(5000, Math.max(0, Number(partial.xpConfig?.learningSession ?? prev.profile.xpConfig.learningSession))),
          projectMilestone: Math.min(5000, Math.max(0, Number(partial.xpConfig?.projectMilestone ?? prev.profile.xpConfig.projectMilestone))),
          weeklyReview: Math.min(5000, Math.max(0, Number(partial.xpConfig?.weeklyReview ?? prev.profile.xpConfig.weeklyReview))),
          monthlyProject: Math.min(10000, Math.max(0, Number(partial.xpConfig?.monthlyProject ?? prev.profile.xpConfig.monthlyProject))),
        };
        return {
          ...prev,
          profile: {
            ownerId: LOCAL_OWNER_ID,
            displayName: (partial.displayName ?? prev.profile.displayName).slice(0, 100),
            dailyFocus: (partial.dailyFocus ?? prev.profile.dailyFocus).slice(0, 300),
            xpConfig: sanitizedXp,
            restDays: (partial.restDays ?? prev.profile.restDays).slice(0, 400),
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    [],
  );

  const saveWorksheet = useCallback(async (wsId: WorksheetId, data: Record<string, unknown>) => {
    const completionPct = computeWorksheetCompletion(wsId, data);
    setState((prev) => {
      const rest = prev.worksheets.filter((w) => w.id !== wsId);
      const record: WorksheetRecord = {
        id: wsId,
        ownerId: LOCAL_OWNER_ID,
        worksheetId: wsId,
        data,
        completionPct,
        updatedAt: new Date().toISOString(),
      };
      return { ...prev, worksheets: [...rest, record] };
    });
  }, []);

  const resetWorksheet = useCallback(
    async (wsId: WorksheetId) => {
      setState((prev) => ({
        ...prev,
        worksheets: prev.worksheets.filter((w) => w.id !== wsId),
      }));
      notify(`Worksheet ${wsId.replace('ws', '')} reset to blank.`, 'neutral');
    },
    [notify],
  );

  const addTask = useCallback(
    async (task: Omit<DailyTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const id = createBlankId();
      const now = new Date().toISOString();
      const nextTask: DailyTask = {
        id,
        ownerId: LOCAL_OWNER_ID,
        date: task.date,
        title: task.title.trim().slice(0, 200),
        description: task.description.slice(0, 2000),
        category: task.category,
        priority: task.priority,
        estimatedMinutes: Math.min(1440, Math.max(0, Number(task.estimatedMinutes) || 0)),
        actualMinutes: Math.min(1440, Math.max(0, Number(task.actualMinutes) || 0)),
        status: task.status,
        projectId: (task.projectId || '').slice(0, 128),
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => {
        const list = [nextTask, ...prev.tasks];
        list.sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : b.date.localeCompare(a.date)));
        return { ...prev, tasks: list };
      });
      notify('Task added.');
      return id;
    },
    [notify],
  );

  const updateTask = useCallback(
    async (taskId: string, patch: Partial<Omit<DailyTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                ...patch,
                title: (patch.title ?? t.title).trim().slice(0, 200),
                description: (patch.description ?? t.description).slice(0, 2000),
                estimatedMinutes: Math.min(1440, Math.max(0, Number(patch.estimatedMinutes ?? t.estimatedMinutes) || 0)),
                actualMinutes: Math.min(1440, Math.max(0, Number(patch.actualMinutes ?? t.actualMinutes) || 0)),
                projectId: (patch.projectId ?? t.projectId ?? '').slice(0, 128),
                updatedAt: new Date().toISOString(),
              }
            : t,
        ),
      }));
    },
    [],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      setState((prev) => ({ ...prev, tasks: prev.tasks.filter((t) => t.id !== taskId) }));
      notify('Task removed.', 'neutral');
    },
    [notify],
  );

  const saveReflection = useCallback(
    async (date: string, patch: Omit<DailyReflection, 'id' | 'ownerId' | 'date' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const rest = prev.reflections.filter((r) => r.date !== date);
        const rec: DailyReflection = {
          id: date,
          ownerId: LOCAL_OWNER_ID,
          date,
          learned: patch.learned.slice(0, 3000),
          built: patch.built.slice(0, 3000),
          struggled: patch.struggled.slice(0, 3000),
          accomplished: patch.accomplished.slice(0, 3000),
          improveTomorrow: patch.improveTomorrow.slice(0, 3000),
          isRestDay: Boolean(patch.isRestDay),
          updatedAt: now,
        };
        return { ...prev, reflections: [...rest, rec] };
      });
    },
    [],
  );

  const toggleRestDay = useCallback(
    async (date: string) => {
      let added = false;
      setState((prev) => {
        const current = prev.profile.restDays || [];
        const exists = current.includes(date);
        added = !exists;
        const next = exists ? current.filter((d) => d !== date) : [...current, date];
        return {
          ...prev,
          profile: { ...prev.profile, restDays: next, updatedAt: new Date().toISOString() },
        };
      });
      notify(added ? 'Marked as recovery day — streak protected.' : 'Recovery day removed.', 'neutral');
    },
    [notify],
  );

  const saveProject = useCallback(
    async (project: ProjectDoc) => {
      const docId = project.id || `month-${String(project.monthIndex).padStart(2, '0')}`;
      const normalized: ProjectDoc = {
        ...project,
        id: docId,
        ownerId: LOCAL_OWNER_ID,
        monthIndex: Math.min(12, Math.max(1, Number(project.monthIndex) || 1)),
        title: (project.title || '').slice(0, 200),
        problem: (project.problem || '').slice(0, 2000),
        targetUsers: (project.targetUsers || '').slice(0, 1000),
        skillsDemonstrated: (project.skillsDemonstrated || '').slice(0, 1000),
        deadline: (project.deadline || '').slice(0, 20),
        githubUrl: normalizeUrl(project.githubUrl || '').slice(0, 500),
        liveUrl: normalizeUrl(project.liveUrl || '').slice(0, 500),
        docsUrl: normalizeUrl(project.docsUrl || '').slice(0, 500),
        feedbackNotes: (project.feedbackNotes || '').slice(0, 4000),
        milestones: (project.milestones || []).slice(0, 50).map((m) => ({
          id: String(m.id || createBlankId()).slice(0, 80),
          title: String(m.title || '').slice(0, 200),
          done: Boolean(m.done),
        })),
        updatedAt: new Date().toISOString(),
      };
      let newlyShipped = false;
      setState((prev) => {
        const existing = prev.projects.find((p) => p.monthIndex === normalized.monthIndex || p.id === docId);
        newlyShipped = existing?.status !== 'Shipped' && normalized.status === 'Shipped';
        const rest = prev.projects.filter((p) => p.monthIndex !== normalized.monthIndex && p.id !== docId);
        return { ...prev, projects: [...rest, normalized] };
      });
      if (newlyShipped) {
        notify(`Shipped: ${normalized.title || `Month ${normalized.monthIndex} Project`}. Major achievement unlocked.`, 'gold');
      }
    },
    [notify],
  );

  const logFocusSession = useCallback(
    async (session: Omit<FocusSession, 'id' | 'ownerId' | 'createdAt'>) => {
      const id = createBlankId();
      const mins = Math.min(480, Math.max(1, Math.round(Number(session.durationMinutes) || 1)));
      const rec: FocusSession = {
        id,
        ownerId: LOCAL_OWNER_ID,
        date: session.date,
        mode: session.mode,
        category: session.category,
        durationMinutes: mins,
        taskId: (session.taskId || '').slice(0, 128),
        projectId: (session.projectId || '').slice(0, 128),
        label: (session.label || '').slice(0, 200),
        notes: (session.notes || '').slice(0, 2000),
        isIndependentCoding: Boolean(session.isIndependentCoding),
        createdAt: new Date().toISOString(),
      };
      setState((prev) => {
        const updatedTasks =
          session.taskId && session.mode !== 'shortBreak' && session.mode !== 'longBreak'
            ? prev.tasks.map((t) =>
                t.id === session.taskId
                  ? { ...t, actualMinutes: Math.min(1440, (t.actualMinutes || 0) + mins) }
                  : t,
              )
            : prev.tasks;
        const sessions = [rec, ...prev.sessions].sort((a, b) => b.date.localeCompare(a.date));
        return { ...prev, sessions, tasks: updatedTasks };
      });
      notify(`Session logged (${mins} min).`);
    },
    [notify],
  );

  const deleteFocusSession = useCallback(
    async (sessionId: string) => {
      setState((prev) => ({ ...prev, sessions: prev.sessions.filter((s) => s.id !== sessionId) }));
      notify('Session deleted.', 'neutral');
    },
    [notify],
  );

  const saveWeeklyReview = useCallback(
    async (review: Omit<WeeklyReview, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      const rec: WeeklyReview = {
        ...review,
        id: review.weekId,
        ownerId: LOCAL_OWNER_ID,
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => {
        const rest = prev.reviews.filter((r) => r.weekId !== review.weekId);
        return { ...prev, reviews: [rec, ...rest].sort((a, b) => b.weekId.localeCompare(a.weekId)) };
      });
      notify(`Weekly review saved for ${review.weekId}.`);
    },
    [notify],
  );

  const saveContentPost = useCallback(
    async (post: Omit<ContentPost, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const id = post.id || createBlankId();
      const rec: ContentPost = {
        id,
        ownerId: LOCAL_OWNER_ID,
        platform: post.platform,
        title: post.title.trim().slice(0, 200),
        idea: post.idea.slice(0, 3000),
        publishDate: (post.publishDate || '').slice(0, 20),
        status: post.status,
        postUrl: normalizeUrl(post.postUrl || '').slice(0, 500),
        projectId: (post.projectId || '').slice(0, 128),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => {
        const rest = prev.contentPosts.filter((c) => c.id !== id);
        return {
          ...prev,
          contentPosts: [rec, ...rest].sort((a, b) => (b.publishDate || '').localeCompare(a.publishDate || '')),
        };
      });
      notify('Content item saved.');
    },
    [notify],
  );

  const deleteContentPost = useCallback(
    async (postId: string) => {
      setState((prev) => ({ ...prev, contentPosts: prev.contentPosts.filter((c) => c.id !== postId) }));
      notify('Content item deleted.', 'neutral');
    },
    [notify],
  );

  const saveWeeklyBlock = useCallback(
    async (block: Omit<WeeklyBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const id = block.id || createBlankId();
      const rec: WeeklyBlock = {
        id,
        ownerId: LOCAL_OWNER_ID,
        day: block.day,
        startHour: Math.min(23.5, Math.max(0, Number(block.startHour) || 0)),
        durationHours: Math.min(16, Math.max(0.25, Number(block.durationHours) || 1)),
        category: block.category,
        title: block.title.trim().slice(0, 160),
        notes: (block.notes || '').slice(0, 1000),
        updatedAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        weeklyBlocks: [...prev.weeklyBlocks.filter((b) => b.id !== id), rec],
      }));
    },
    [],
  );

  const deleteWeeklyBlock = useCallback(
    async (blockId: string) => {
      setState((prev) => ({ ...prev, weeklyBlocks: prev.weeklyBlocks.filter((b) => b.id !== blockId) }));
      notify('Schedule block removed.', 'neutral');
    },
    [notify],
  );

  const resetEntireWorkspace = useCallback(async () => {
    const empty = createEmptyState();
    setState(empty);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    notify('Workspace reset completely blank.', 'neutral');
  }, [notify]);

  const buildBackupPayload = useCallback(() => {
    return {
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: {
        displayName: profile.displayName,
        dailyFocus: profile.dailyFocus,
        xpConfig: profile.xpConfig,
        restDays: profile.restDays,
      },
      worksheets: state.worksheets.map((w) => ({ id: w.id, data: w.data, completionPct: w.completionPct })),
      tasks: state.tasks,
      reflections: state.reflections,
      projects: state.projects,
      sessions: state.sessions,
      reviews: state.reviews,
      contentPosts: state.contentPosts,
      weeklyBlocks: state.weeklyBlocks,
    };
  }, [profile, state]);

  const importWorkspaceBackup = useCallback(
    async (json: Record<string, unknown>) => {
      setState((prev) => {
        const next: StoredWorkspaceState = { ...prev };
        if (json.profile && typeof json.profile === 'object') {
          const p = json.profile as Partial<UserProfile>;
          next.profile = {
            ownerId: LOCAL_OWNER_ID,
            displayName: typeof p.displayName === 'string' ? p.displayName : prev.profile.displayName,
            dailyFocus: typeof p.dailyFocus === 'string' ? p.dailyFocus : prev.profile.dailyFocus,
            xpConfig: { ...DEFAULT_XP_CONFIG, ...(p.xpConfig || prev.profile.xpConfig) },
            restDays: Array.isArray(p.restDays) ? p.restDays.filter((x): x is string => typeof x === 'string') : prev.profile.restDays,
          };
        }
        if (Array.isArray(json.worksheets)) {
          next.worksheets = json.worksheets
            .filter((w): w is { id: WorksheetId; data: Record<string, unknown>; completionPct?: number } =>
              Boolean(w && typeof w === 'object' && 'id' in w && 'data' in w && ['ws1', 'ws2', 'ws3', 'ws4', 'ws5', 'ws6'].includes((w as { id: string }).id)),
            )
            .map((w) => ({
              id: w.id,
              ownerId: LOCAL_OWNER_ID,
              worksheetId: w.id,
              data: w.data,
              completionPct: computeWorksheetCompletion(w.id, w.data),
            }));
        }
        if (Array.isArray(json.tasks)) next.tasks = json.tasks as DailyTask[];
        if (Array.isArray(json.reflections)) next.reflections = json.reflections as DailyReflection[];
        if (Array.isArray(json.projects)) next.projects = json.projects as ProjectDoc[];
        if (Array.isArray(json.sessions)) next.sessions = json.sessions as FocusSession[];
        if (Array.isArray(json.reviews)) next.reviews = json.reviews as WeeklyReview[];
        if (Array.isArray(json.contentPosts)) next.contentPosts = json.contentPosts as ContentPost[];
        if (Array.isArray(json.weeklyBlocks)) next.weeklyBlocks = json.weeklyBlocks as WeeklyBlock[];
        return next;
      });
      notify('Backup imported successfully.');
    },
    [notify],
  );

  const value: WorkspaceContextValue = {
    dataLoading: false,
    activePage,
    setActivePage,
    selectedProjectId,
    setSelectedProjectId,
    profile,
    worksheets,
    getWorksheetData,
    tasks: state.tasks,
    reflections: state.reflections,
    projects,
    sessions: state.sessions,
    reviews: state.reviews,
    contentPosts: state.contentPosts,
    weeklyBlocks: state.weeklyBlocks,
    gamification,
    savingState,
    toasts,
    dismissToast,
    notify,
    saveProfile,
    saveWorksheet,
    resetWorksheet,
    addTask,
    updateTask,
    deleteTask,
    saveReflection,
    toggleRestDay,
    saveProject,
    logFocusSession,
    deleteFocusSession,
    saveWeeklyReview,
    saveContentPost,
    deleteContentPost,
    saveWeeklyBlock,
    deleteWeeklyBlock,
    resetEntireWorkspace,
    importWorkspaceBackup,
    buildBackupPayload,
  };

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used inside WorkspaceProvider');
  return ctx;
}
