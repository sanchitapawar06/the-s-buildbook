import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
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

export function makeBlankProject(uid: string, monthIndex: number): ProjectDoc {
  return {
    id: `month-${String(monthIndex).padStart(2, '0')}`,
    ownerId: uid,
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

interface WorkspaceContextValue {
  user: User | null;
  authReady: boolean;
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
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [savingState, setSavingState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  const [profileDoc, setProfileDoc] = useState<UserProfile | null>(null);
  const [worksheetDocs, setWorksheetDocs] = useState<WorksheetRecord[]>([]);
  const [tasks, setTasks] = useState<DailyTask[]>([]);
  const [reflections, setReflections] = useState<DailyReflection[]>([]);
  const [projectDocs, setProjectDocs] = useState<ProjectDoc[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [reviews, setReviews] = useState<WeeklyReview[]>([]);
  const [contentPosts, setContentPosts] = useState<ContentPost[]>([]);
  const [weeklyBlocks, setWeeklyBlocks] = useState<WeeklyBlock[]>([]);

  const saveTimerRef = useRef<number | null>(null);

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
    saveTimerRef.current = window.setTimeout(() => setSavingState('idle'), 2200);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const uid = user?.uid ?? null;

  useEffect(() => {
    if (!authReady) return;
    if (!uid) {
      setProfileDoc(null);
      setWorksheetDocs([]);
      setTasks([]);
      setReflections([]);
      setProjectDocs([]);
      setSessions([]);
      setReviews([]);
      setContentPosts([]);
      setWeeklyBlocks([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    let readyCount = 0;
    const markLoaded = () => {
      readyCount++;
      if (readyCount >= 2) setDataLoading(false);
    };

    const unsubs: (() => void)[] = [];

    // Profile doc
    const profilePath = `users/${uid}/meta/profile`;
    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid, 'meta', 'profile'),
        (snap) => {
          if (snap.exists()) {
            setProfileDoc(snap.data() as UserProfile);
          } else {
            setProfileDoc(null);
          }
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.GET, profilePath),
      ),
    );

    // Worksheets
    const wsPath = `users/${uid}/worksheets`;
    unsubs.push(
      onSnapshot(
        query(collection(db, wsPath), where('ownerId', '==', uid), limit(10)),
        (snap) => {
          setWorksheetDocs(snap.docs.map((d) => ({ ...(d.data() as Omit<WorksheetRecord, 'id'>), id: d.id as WorksheetId })));
          markLoaded();
        },
        (err) => handleFirestoreError(err, OperationType.LIST, wsPath),
      ),
    );

    // Tasks
    const tasksPath = `users/${uid}/tasks`;
    unsubs.push(
      onSnapshot(
        query(collection(db, tasksPath), where('ownerId', '==', uid), limit(500)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...(d.data() as Omit<DailyTask, 'id'>), id: d.id }));
          list.sort((a, b) => (a.date === b.date ? a.title.localeCompare(b.title) : b.date.localeCompare(a.date)));
          setTasks(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, tasksPath),
      ),
    );

    // Reflections
    const reflPath = `users/${uid}/reflections`;
    unsubs.push(
      onSnapshot(
        query(collection(db, reflPath), where('ownerId', '==', uid), limit(400)),
        (snap) => {
          setReflections(snap.docs.map((d) => ({ ...(d.data() as Omit<DailyReflection, 'id'>), id: d.id })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, reflPath),
      ),
    );

    // Projects
    const projPath = `users/${uid}/projects`;
    unsubs.push(
      onSnapshot(
        query(collection(db, projPath), where('ownerId', '==', uid), limit(24)),
        (snap) => {
          setProjectDocs(snap.docs.map((d) => ({ ...(d.data() as Omit<ProjectDoc, 'id'>), id: d.id })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, projPath),
      ),
    );

    // Focus sessions
    const sessPath = `users/${uid}/sessions`;
    unsubs.push(
      onSnapshot(
        query(collection(db, sessPath), where('ownerId', '==', uid), limit(500)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...(d.data() as Omit<FocusSession, 'id'>), id: d.id }));
          list.sort((a, b) => b.date.localeCompare(a.date));
          setSessions(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, sessPath),
      ),
    );

    // Weekly reviews
    const revPath = `users/${uid}/reviews`;
    unsubs.push(
      onSnapshot(
        query(collection(db, revPath), where('ownerId', '==', uid), limit(104)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...(d.data() as Omit<WeeklyReview, 'id'>), id: d.id }));
          list.sort((a, b) => b.weekId.localeCompare(a.weekId));
          setReviews(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, revPath),
      ),
    );

    // Content posts
    const postPath = `users/${uid}/contentPosts`;
    unsubs.push(
      onSnapshot(
        query(collection(db, postPath), where('ownerId', '==', uid), limit(300)),
        (snap) => {
          const list = snap.docs.map((d) => ({ ...(d.data() as Omit<ContentPost, 'id'>), id: d.id }));
          list.sort((a, b) => (b.publishDate || '').localeCompare(a.publishDate || ''));
          setContentPosts(list);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, postPath),
      ),
    );

    // Weekly blocks
    const blockPath = `users/${uid}/weeklyBlocks`;
    unsubs.push(
      onSnapshot(
        query(collection(db, blockPath), where('ownerId', '==', uid), limit(120)),
        (snap) => {
          setWeeklyBlocks(snap.docs.map((d) => ({ ...(d.data() as Omit<WeeklyBlock, 'id'>), id: d.id })));
        },
        (err) => handleFirestoreError(err, OperationType.LIST, blockPath),
      ),
    );

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [authReady, uid]);

  const profile: UserProfile = useMemo(() => {
    if (profileDoc) {
      return {
        ...profileDoc,
        xpConfig: { ...DEFAULT_XP_CONFIG, ...(profileDoc.xpConfig || {}) },
        restDays: Array.isArray(profileDoc.restDays) ? profileDoc.restDays : [],
      };
    }
    return {
      ownerId: uid || '',
      displayName: '',
      dailyFocus: '',
      xpConfig: { ...DEFAULT_XP_CONFIG },
      restDays: [],
    };
  }, [profileDoc, uid]);

  // Always present all 12 blank project rows in UI (without writing blank docs to Firestore until user edits!)
  const projects: ProjectDoc[] = useMemo(() => {
    const byMonth = new Map<number, ProjectDoc>();
    projectDocs.forEach((p) => byMonth.set(p.monthIndex, p));
    return Array.from({ length: 12 }, (_, idx) => {
      const m = idx + 1;
      return byMonth.get(m) || makeBlankProject(uid || '', m);
    });
  }, [projectDocs, uid]);

  const getWorksheetData = useCallback(
    (wsId: WorksheetId) => {
      const existing = worksheetDocs.find((w) => w.id === wsId);
      if (!existing) {
        return { data: getBlankWorksheetData(wsId), completionPct: 0 };
      }
      return {
        data: { ...getBlankWorksheetData(wsId), ...(existing.data || {}) },
        completionPct: existing.completionPct ?? 0,
      };
    },
    [worksheetDocs],
  );

  const worksheets: WorksheetRecord[] = useMemo(() => {
    const ids: WorksheetId[] = ['ws1', 'ws2', 'ws3', 'ws4', 'ws5', 'ws6'];
    return ids.map((id) => {
      const existing = worksheetDocs.find((w) => w.id === id);
      if (existing) return existing;
      return {
        id,
        ownerId: uid || '',
        worksheetId: id,
        data: getBlankWorksheetData(id),
        completionPct: 0,
      };
    });
  }, [worksheetDocs, uid]);

  const gamification = useMemo(
    () =>
      computeGamification({
        tasks,
        sessions,
        projects,
        reviews,
        reflections,
        worksheets,
        restDays: profile.restDays,
        xpConfig: profile.xpConfig,
      }),
    [tasks, sessions, projects, reviews, reflections, worksheets, profile.restDays, profile.xpConfig],
  );

  // ---------- Mutations ----------

  const saveProfile = useCallback(
    async (partial: Partial<Pick<UserProfile, 'displayName' | 'dailyFocus' | 'xpConfig' | 'restDays'>>) => {
      if (!uid) return;
      const path = `users/${uid}/meta/profile`;
      setSavingState('saving');
      try {
        const ref = doc(db, 'users', uid, 'meta', 'profile');
        const snap = await getDoc(ref);
        const sanitizedXp: XpConfig = {
          taskCompleted: Math.min(5000, Math.max(0, Number(partial.xpConfig?.taskCompleted ?? profile.xpConfig.taskCompleted))),
          deepWorkSession: Math.min(5000, Math.max(0, Number(partial.xpConfig?.deepWorkSession ?? profile.xpConfig.deepWorkSession))),
          learningSession: Math.min(5000, Math.max(0, Number(partial.xpConfig?.learningSession ?? profile.xpConfig.learningSession))),
          projectMilestone: Math.min(5000, Math.max(0, Number(partial.xpConfig?.projectMilestone ?? profile.xpConfig.projectMilestone))),
          weeklyReview: Math.min(5000, Math.max(0, Number(partial.xpConfig?.weeklyReview ?? profile.xpConfig.weeklyReview))),
          monthlyProject: Math.min(10000, Math.max(0, Number(partial.xpConfig?.monthlyProject ?? profile.xpConfig.monthlyProject))),
        };
        const restDays = (partial.restDays ?? profile.restDays).slice(0, 400);
        const displayName = (partial.displayName ?? profile.displayName).slice(0, 100);
        const dailyFocus = (partial.dailyFocus ?? profile.dailyFocus).slice(0, 300);

        if (!snap.exists()) {
          await setDoc(ref, {
            ownerId: uid,
            displayName,
            dailyFocus,
            xpConfig: sanitizedXp,
            restDays,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            displayName,
            dailyFocus,
            xpConfig: sanitizedXp,
            restDays,
            updatedAt: serverTimestamp(),
          });
        }
        markSaved();
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, profile, markSaved],
  );

  const saveWorksheet = useCallback(
    async (wsId: WorksheetId, data: Record<string, unknown>) => {
      if (!uid) return;
      const path = `users/${uid}/worksheets/${wsId}`;
      const completionPct = computeWorksheetCompletion(wsId, data);
      setSavingState('saving');
      try {
        const ref = doc(db, 'users', uid, 'worksheets', wsId);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          await setDoc(ref, {
            ownerId: uid,
            worksheetId: wsId,
            data,
            completionPct,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, {
            data,
            completionPct,
            updatedAt: serverTimestamp(),
          });
        }
        markSaved();
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, markSaved],
  );

  const resetWorksheet = useCallback(
    async (wsId: WorksheetId) => {
      if (!uid) return;
      const path = `users/${uid}/worksheets/${wsId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'worksheets', wsId));
        notify(`Worksheet ${wsId.replace('ws', '')} reset to blank.`, 'neutral');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, notify],
  );

  const addTask = useCallback(
    async (task: Omit<DailyTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const id = createBlankId();
      const path = `users/${uid}/tasks/${id}`;
      setSavingState('saving');
      try {
        await setDoc(doc(db, 'users', uid, 'tasks', id), {
          ownerId: uid,
          date: task.date,
          title: task.title.trim().slice(0, 200),
          description: task.description.slice(0, 2000),
          category: task.category,
          priority: task.priority,
          estimatedMinutes: Math.min(1440, Math.max(0, Number(task.estimatedMinutes) || 0)),
          actualMinutes: Math.min(1440, Math.max(0, Number(task.actualMinutes) || 0)),
          status: task.status,
          projectId: (task.projectId || '').slice(0, 128),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        markSaved();
        notify('Task added.');
        return id;
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid, markSaved, notify],
  );

  const updateTask = useCallback(
    async (taskId: string, patch: Partial<Omit<DailyTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>>) => {
      if (!uid) return;
      const path = `users/${uid}/tasks/${taskId}`;
      const existing = tasks.find((t) => t.id === taskId);
      if (!existing) return;
      setSavingState('saving');
      try {
        await updateDoc(doc(db, 'users', uid, 'tasks', taskId), {
          date: patch.date ?? existing.date,
          title: (patch.title ?? existing.title).trim().slice(0, 200),
          description: (patch.description ?? existing.description).slice(0, 2000),
          category: patch.category ?? existing.category,
          priority: patch.priority ?? existing.priority,
          estimatedMinutes: Math.min(1440, Math.max(0, Number(patch.estimatedMinutes ?? existing.estimatedMinutes) || 0)),
          actualMinutes: Math.min(1440, Math.max(0, Number(patch.actualMinutes ?? existing.actualMinutes) || 0)),
          status: patch.status ?? existing.status,
          projectId: (patch.projectId ?? existing.projectId ?? '').slice(0, 128),
          updatedAt: serverTimestamp(),
        });
        markSaved();
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [uid, tasks, markSaved],
  );

  const deleteTask = useCallback(
    async (taskId: string) => {
      if (!uid) return;
      const path = `users/${uid}/tasks/${taskId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'tasks', taskId));
        notify('Task removed.', 'neutral');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, notify],
  );

  const saveReflection = useCallback(
    async (date: string, patch: Omit<DailyReflection, 'id' | 'ownerId' | 'date' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const path = `users/${uid}/reflections/${date}`;
      setSavingState('saving');
      try {
        const ref = doc(db, 'users', uid, 'reflections', date);
        const snap = await getDoc(ref);
        const payload = {
          learned: patch.learned.slice(0, 3000),
          built: patch.built.slice(0, 3000),
          struggled: patch.struggled.slice(0, 3000),
          accomplished: patch.accomplished.slice(0, 3000),
          improveTomorrow: patch.improveTomorrow.slice(0, 3000),
          isRestDay: Boolean(patch.isRestDay),
          updatedAt: serverTimestamp(),
        };
        if (!snap.exists()) {
          await setDoc(ref, {
            ownerId: uid,
            date,
            ...payload,
            createdAt: serverTimestamp(),
          });
        } else {
          await updateDoc(ref, payload);
        }
        markSaved();
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, markSaved],
  );

  const toggleRestDay = useCallback(
    async (date: string) => {
      const current = profile.restDays || [];
      const exists = current.includes(date);
      const next = exists ? current.filter((d) => d !== date) : [...current, date];
      await saveProfile({ restDays: next });
      notify(exists ? 'Recovery day removed.' : 'Marked as recovery day — streak protected.', 'neutral');
    },
    [profile.restDays, saveProfile, notify],
  );

  const saveProject = useCallback(
    async (project: ProjectDoc) => {
      if (!uid) return;
      const docId = project.id || `month-${String(project.monthIndex).padStart(2, '0')}`;
      const path = `users/${uid}/projects/${docId}`;
      setSavingState('saving');
      try {
        const ref = doc(db, 'users', uid, 'projects', docId);
        const snap = await getDoc(ref);
        const milestones = (project.milestones || []).slice(0, 50).map((m) => ({
          id: String(m.id || createBlankId()).slice(0, 80),
          title: String(m.title || '').slice(0, 200),
          done: Boolean(m.done),
        }));
        const fields = {
          monthIndex: Math.min(12, Math.max(1, Number(project.monthIndex) || 1)),
          title: (project.title || '').slice(0, 200),
          problem: (project.problem || '').slice(0, 2000),
          targetUsers: (project.targetUsers || '').slice(0, 1000),
          skillsDemonstrated: (project.skillsDemonstrated || '').slice(0, 1000),
          deadline: (project.deadline || '').slice(0, 20),
          status: project.status,
          githubUrl: normalizeUrl(project.githubUrl || '').slice(0, 500),
          liveUrl: normalizeUrl(project.liveUrl || '').slice(0, 500),
          docsUrl: normalizeUrl(project.docsUrl || '').slice(0, 500),
          feedbackNotes: (project.feedbackNotes || '').slice(0, 4000),
          milestones,
          updatedAt: serverTimestamp(),
        };
        const wasShipped = snap.exists() && snap.data()?.status === 'Shipped';
        if (!snap.exists()) {
          await setDoc(ref, { ownerId: uid, ...fields, createdAt: serverTimestamp() });
        } else {
          await updateDoc(ref, fields);
        }
        markSaved();
        if (!wasShipped && project.status === 'Shipped') {
          notify(`Shipped: ${project.title || `Month ${project.monthIndex} Project`}. Major achievement unlocked.`, 'gold');
        }
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, markSaved, notify],
  );

  const logFocusSession = useCallback(
    async (session: Omit<FocusSession, 'id' | 'ownerId' | 'createdAt'>) => {
      if (!uid) return;
      const id = createBlankId();
      const path = `users/${uid}/sessions/${id}`;
      setSavingState('saving');
      try {
        await setDoc(doc(db, 'users', uid, 'sessions', id), {
          ownerId: uid,
          date: session.date,
          mode: session.mode,
          category: session.category,
          durationMinutes: Math.min(480, Math.max(1, Math.round(Number(session.durationMinutes) || 1))),
          taskId: (session.taskId || '').slice(0, 128),
          projectId: (session.projectId || '').slice(0, 128),
          label: (session.label || '').slice(0, 200),
          notes: (session.notes || '').slice(0, 2000),
          isIndependentCoding: Boolean(session.isIndependentCoding),
          createdAt: serverTimestamp(),
        });
        // Auto-update linked task's actualMinutes!
        if (session.taskId && session.mode !== 'shortBreak' && session.mode !== 'longBreak') {
          const linked = tasks.find((t) => t.id === session.taskId);
          if (linked) {
            await updateTask(linked.id, {
              actualMinutes: Math.min(1440, (linked.actualMinutes || 0) + Math.round(session.durationMinutes)),
            });
          }
        }
        markSaved();
        notify(`Session logged (${Math.round(session.durationMinutes)} min).`);
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    },
    [uid, tasks, updateTask, markSaved, notify],
  );

  const deleteFocusSession = useCallback(
    async (sessionId: string) => {
      if (!uid) return;
      const path = `users/${uid}/sessions/${sessionId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'sessions', sessionId));
        notify('Session deleted.', 'neutral');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, notify],
  );

  const saveWeeklyReview = useCallback(
    async (review: Omit<WeeklyReview, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
      if (!uid) return;
      const path = `users/${uid}/reviews/${review.weekId}`;
      setSavingState('saving');
      try {
        const ref = doc(db, 'users', uid, 'reviews', review.weekId);
        const snap = await getDoc(ref);
        const fields = {
          whatWorked: review.whatWorked.slice(0, 3000),
          whatDidntWork: review.whatDidntWork.slice(0, 3000),
          completedSummary: review.completedSummary.slice(0, 3000),
          changeNextWeek: review.changeNextWeek.slice(0, 3000),
          shippedSomething: Boolean(review.shippedSomething),
          shippedDetail: review.shippedDetail.slice(0, 1000),
          plannedCount: Math.min(5000, Math.max(0, Number(review.plannedCount) || 0)),
          completedCount: Math.min(5000, Math.max(0, Number(review.completedCount) || 0)),
          updatedAt: serverTimestamp(),
        };
        if (!snap.exists()) {
          await setDoc(ref, { ownerId: uid, weekId: review.weekId, ...fields, createdAt: serverTimestamp() });
        } else {
          await updateDoc(ref, fields);
        }
        markSaved();
        notify(`Weekly review saved for ${review.weekId}.`);
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, markSaved, notify],
  );

  const saveContentPost = useCallback(
    async (post: Omit<ContentPost, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!uid) return;
      const id = post.id || createBlankId();
      const path = `users/${uid}/contentPosts/${id}`;
      setSavingState('saving');
      try {
        const ref = doc(db, 'users', uid, 'contentPosts', id);
        const snap = await getDoc(ref);
        const fields = {
          platform: post.platform,
          title: post.title.trim().slice(0, 200),
          idea: post.idea.slice(0, 3000),
          publishDate: (post.publishDate || '').slice(0, 20),
          status: post.status,
          postUrl: normalizeUrl(post.postUrl || '').slice(0, 500),
          projectId: (post.projectId || '').slice(0, 128),
          updatedAt: serverTimestamp(),
        };
        if (!snap.exists()) {
          await setDoc(ref, { ownerId: uid, ...fields, createdAt: serverTimestamp() });
        } else {
          await updateDoc(ref, fields);
        }
        markSaved();
        notify('Content item saved.');
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, markSaved, notify],
  );

  const deleteContentPost = useCallback(
    async (postId: string) => {
      if (!uid) return;
      const path = `users/${uid}/contentPosts/${postId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'contentPosts', postId));
        notify('Content item deleted.', 'neutral');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, notify],
  );

  const saveWeeklyBlock = useCallback(
    async (block: Omit<WeeklyBlock, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      if (!uid) return;
      const id = block.id || createBlankId();
      const path = `users/${uid}/weeklyBlocks/${id}`;
      setSavingState('saving');
      try {
        const ref = doc(db, 'users', uid, 'weeklyBlocks', id);
        const snap = await getDoc(ref);
        const fields = {
          day: block.day,
          startHour: Math.min(23.5, Math.max(0, Number(block.startHour) || 0)),
          durationHours: Math.min(16, Math.max(0.25, Number(block.durationHours) || 1)),
          category: block.category,
          title: block.title.trim().slice(0, 160),
          notes: (block.notes || '').slice(0, 1000),
          updatedAt: serverTimestamp(),
        };
        if (!snap.exists()) {
          await setDoc(ref, { ownerId: uid, ...fields, createdAt: serverTimestamp() });
        } else {
          await updateDoc(ref, fields);
        }
        markSaved();
      } catch (err) {
        setSavingState('idle');
        handleFirestoreError(err, OperationType.WRITE, path);
      }
    },
    [uid, markSaved],
  );

  const deleteWeeklyBlock = useCallback(
    async (blockId: string) => {
      if (!uid) return;
      const path = `users/${uid}/weeklyBlocks/${blockId}`;
      try {
        await deleteDoc(doc(db, 'users', uid, 'weeklyBlocks', blockId));
        notify('Schedule block removed.', 'neutral');
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [uid, notify],
  );

  const resetEntireWorkspace = useCallback(async () => {
    if (!uid) return;
    const refs: ReturnType<typeof doc>[] = [];
    if (profileDoc) refs.push(doc(db, 'users', uid, 'meta', 'profile'));
    worksheetDocs.forEach((w) => refs.push(doc(db, 'users', uid, 'worksheets', w.id)));
    tasks.forEach((t) => refs.push(doc(db, 'users', uid, 'tasks', t.id)));
    reflections.forEach((r) => refs.push(doc(db, 'users', uid, 'reflections', r.id)));
    projectDocs.forEach((p) => refs.push(doc(db, 'users', uid, 'projects', p.id)));
    sessions.forEach((s) => refs.push(doc(db, 'users', uid, 'sessions', s.id)));
    reviews.forEach((r) => refs.push(doc(db, 'users', uid, 'reviews', r.id)));
    contentPosts.forEach((c) => refs.push(doc(db, 'users', uid, 'contentPosts', c.id)));
    weeklyBlocks.forEach((b) => refs.push(doc(db, 'users', uid, 'weeklyBlocks', b.id)));

    try {
      for (let i = 0; i < refs.length; i += 400) {
        const batch = writeBatch(db);
        refs.slice(i, i + 400).forEach((r) => batch.delete(r));
        await batch.commit();
      }
      notify('Workspace reset completely blank.', 'neutral');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}`);
    }
  }, [uid, profileDoc, worksheetDocs, tasks, reflections, projectDocs, sessions, reviews, contentPosts, weeklyBlocks, notify]);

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
      worksheets: worksheetDocs.map((w) => ({ id: w.id, data: w.data, completionPct: w.completionPct })),
      tasks: tasks.map(({ id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => ({ id, ...rest })),
      reflections: reflections.map(({ id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => ({ id, ...rest })),
      projects: projectDocs.map(({ id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => ({ id, ...rest })),
      sessions: sessions.map(({ id, ownerId: _o, createdAt: _c, ...rest }) => ({ id, ...rest })),
      reviews: reviews.map(({ id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => ({ id, ...rest })),
      contentPosts: contentPosts.map(({ id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => ({ id, ...rest })),
      weeklyBlocks: weeklyBlocks.map(({ id, ownerId: _o, createdAt: _c, updatedAt: _u, ...rest }) => ({ id, ...rest })),
    };
  }, [profile, worksheetDocs, tasks, reflections, projectDocs, sessions, reviews, contentPosts, weeklyBlocks]);

  const importWorkspaceBackup = useCallback(
    async (json: Record<string, unknown>) => {
      if (!uid) return;
      if (json.profile && typeof json.profile === 'object') {
        const p = json.profile as Partial<UserProfile>;
        await saveProfile({
          displayName: typeof p.displayName === 'string' ? p.displayName : '',
          dailyFocus: typeof p.dailyFocus === 'string' ? p.dailyFocus : '',
          xpConfig: p.xpConfig,
          restDays: Array.isArray(p.restDays) ? p.restDays.filter((x): x is string => typeof x === 'string') : [],
        });
      }
      if (Array.isArray(json.worksheets)) {
        for (const ws of json.worksheets) {
          if (ws && typeof ws === 'object' && 'id' in ws && 'data' in ws) {
            const id = (ws as { id: string }).id as WorksheetId;
            if (['ws1', 'ws2', 'ws3', 'ws4', 'ws5', 'ws6'].includes(id)) {
              await saveWorksheet(id, (ws as { data: Record<string, unknown> }).data);
            }
          }
        }
      }
      if (Array.isArray(json.projects)) {
        for (const pr of json.projects) {
          if (pr && typeof pr === 'object') {
            await saveProject(pr as ProjectDoc);
          }
        }
      }
      notify('Backup imported successfully.');
    },
    [uid, saveProfile, saveWorksheet, saveProject, notify],
  );

  const value: WorkspaceContextValue = {
    user,
    authReady,
    dataLoading,
    activePage,
    setActivePage,
    selectedProjectId,
    setSelectedProjectId,
    profile,
    worksheets,
    getWorksheetData,
    tasks,
    reflections,
    projects,
    sessions,
    reviews,
    contentPosts,
    weeklyBlocks,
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
