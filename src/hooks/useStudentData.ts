import { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import {
  AcademicGoal,
  AcademicNote,
  AppNotification,
  AssignmentItem,
  CbtAttempt,
  DailyCheckin,
  FocusSessionRecord,
  JambTopic,
  PlatformAnnouncement,
  ScheduleSession,
  UniversityCourse,
} from '../types/academic';
import { clampNumber, clampString, todayIsoDate } from '../lib/studyAlgorithms';

export function useStudentData() {
  const { firebaseUser, profile, authReady, saveProfileUpdate } = useAuth();
  const uid = firebaseUser?.emailVerified ? firebaseUser.uid : null;

  const [loading, setLoading] = useState(false);
  const [schedules, setSchedules] = useState<ScheduleSession[]>([]);
  const [goals, setGoals] = useState<AcademicGoal[]>([]);
  const [checkins, setCheckins] = useState<DailyCheckin[]>([]);
  const [focusSessions, setFocusSessions] = useState<FocusSessionRecord[]>([]);
  const [courses, setCourses] = useState<UniversityCourse[]>([]);
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [notes, setNotes] = useState<AcademicNote[]>([]);
  const [jambTopics, setJambTopics] = useState<JambTopic[]>([]);
  const [cbtAttempts, setCbtAttempts] = useState<CbtAttempt[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([]);

  const loadAll = useCallback(async () => {
    if (!uid || !profile?.onboardingComplete) return;
    setLoading(true);
    try {
      const fetchOwnerCol = async <T,>(colName: string, maxRows = 60): Promise<T[]> => {
        try {
          const q = query(collection(db, colName), where('ownerId', '==', uid), limit(maxRows));
          const snap = await getDocs(q);
          return snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as T));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, colName);
        }
      };

      const [sch, gl, chk, foc, crs, asg, nts, jbt, cbt, notifSnap, annSnap] = await Promise.all([
        fetchOwnerCol<ScheduleSession>('schedules', 80),
        fetchOwnerCol<AcademicGoal>('goals', 50),
        fetchOwnerCol<DailyCheckin>('checkins', 45),
        fetchOwnerCol<FocusSessionRecord>('focusSessions', 60),
        fetchOwnerCol<UniversityCourse>('courses', 40),
        fetchOwnerCol<AssignmentItem>('assignments', 50),
        fetchOwnerCol<AcademicNote>('notes', 50),
        fetchOwnerCol<JambTopic>('jambTopics', 60),
        fetchOwnerCol<CbtAttempt>('cbtAttempts', 40),
        getDocs(query(collection(db, 'notifications'), where('userId', '==', uid), limit(40))).catch((err) =>
          handleFirestoreError(err, OperationType.LIST, 'notifications')
        ),
        getDocs(
          query(
            collection(db, 'announcements'),
            where('audience', 'in', ['all', profile.category || 'jamb']),
            limit(10)
          )
        ).catch((err) => handleFirestoreError(err, OperationType.LIST, 'announcements')),
      ]);

      setSchedules(sch);
      setGoals(gl);
      setCheckins(chk.sort((a, b) => b.date.localeCompare(a.date)));
      setFocusSessions(foc.sort((a, b) => b.completedAtDate.localeCompare(a.completedAtDate)));
      setCourses(crs);
      setAssignments(asg.sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
      setNotes(nts);
      setJambTopics(jbt);
      setCbtAttempts(cbt.sort((a, b) => b.date.localeCompare(a.date)));
      setNotifications(notifSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as AppNotification)));
      setAnnouncements(annSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as PlatformAnnouncement)));
    } finally {
      setLoading(false);
    }
  }, [uid, profile?.onboardingComplete, profile?.category]);

  useEffect(() => {
    if (authReady && uid && profile?.onboardingComplete) {
      loadAll();
    }
  }, [authReady, uid, profile?.onboardingComplete, loadAll]);

  // --- Schedule CRUD ---
  const addSchedule = async (item: Omit<ScheduleSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
    if (!uid) return;
    const id = makeSafeId('sch');
    const payload = {
      ownerId: uid,
      title: clampString(item.title, 140),
      subject: clampString(item.subject, 80),
      dayOfWeek: item.dayOfWeek,
      startTime: clampString(item.startTime, 8),
      durationMinutes: Math.round(clampNumber(item.durationMinutes, 5, 480)),
      type: item.type,
      priority: item.priority,
      completed: Boolean(item.completed),
      missed: Boolean(item.missed),
      date: item.date || '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'schedules', id), payload);
      setSchedules((prev) => [...prev, { ...payload, id } as ScheduleSession]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `schedules/${id}`);
    }
  };

  const updateSchedule = async (id: string, patch: Partial<ScheduleSession>) => {
    if (!uid) return;
    const allowed: Record<string, unknown> = { updatedAt: serverTimestamp() };
    (['title', 'subject', 'dayOfWeek', 'startTime', 'durationMinutes', 'type', 'priority', 'completed', 'missed', 'date'] as const).forEach((k) => {
      if (k in patch) allowed[k] = patch[k];
    });
    try {
      await updateDoc(doc(db, 'schedules', id), allowed);
      setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `schedules/${id}`);
    }
  };

  const removeSchedule = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'schedules', id));
      setSchedules((prev) => prev.filter((s) => s.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `schedules/${id}`);
    }
  };

  // --- Goals CRUD ---
  const addGoal = async (item: Omit<AcademicGoal, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
    if (!uid) return;
    const id = makeSafeId('goal');
    const payload = {
      ownerId: uid,
      title: clampString(item.title, 160),
      subject: clampString(item.subject, 80),
      targetValue: clampNumber(item.targetValue, 1, 100000),
      currentValue: clampNumber(item.currentValue, 0, 100000),
      unit: clampString(item.unit || 'tasks', 32),
      dueDate: clampString(item.dueDate || '', 16),
      completed: Boolean(item.completed),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'goals', id), payload);
      setGoals((prev) => [...prev, { ...payload, id } as AcademicGoal]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `goals/${id}`);
    }
  };

  const updateGoal = async (id: string, patch: Partial<AcademicGoal>) => {
    if (!uid) return;
    const allowed: Record<string, unknown> = { updatedAt: serverTimestamp() };
    (['title', 'subject', 'targetValue', 'currentValue', 'unit', 'dueDate', 'completed'] as const).forEach((k) => {
      if (k in patch) allowed[k] = patch[k];
    });
    try {
      await updateDoc(doc(db, 'goals', id), allowed);
      setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `goals/${id}`);
    }
  };

  const removeGoal = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'goals', id));
      setGoals((prev) => prev.filter((g) => g.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `goals/${id}`);
    }
  };

  // --- Check-in Create (updates streak + study minutes) ---
  const addCheckin = async (item: Omit<DailyCheckin, 'id' | 'ownerId' | 'createdAt'>) => {
    if (!uid || !profile) return;
    const id = makeSafeId('chk');
    const payload = {
      ownerId: uid,
      date: clampString(item.date || todayIsoDate(), 16),
      plannedWork: clampString(item.plannedWork, 1200),
      completedWork: clampString(item.completedWork, 1200),
      hoursStudied: clampNumber(item.hoursStudied, 0, 24),
      goalsAchieved: clampString(item.goalsAchieved, 800),
      blockers: clampString(item.blockers, 800),
      tomorrowPlan: clampString(item.tomorrowPlan, 800),
      completionRate: clampNumber(item.completionRate, 0, 100),
      recoveryMode: Boolean(item.recoveryMode),
      recoveryNote: clampString(item.recoveryNote, 800),
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'checkins', id), payload);
      setCheckins((prev) => [{ ...payload, id } as DailyCheckin, ...prev]);

      // Update streak logic
      const today = payload.date;
      const yesterday = new Date(today + 'T00:00:00');
      yesterday.setDate(yesterday.getDate() - 1);
      const yStr = yesterday.toISOString().slice(0, 10);
      let nextStreak = profile.streakDays || 0;
      if (profile.lastCheckinDate === yStr) {
        nextStreak += 1;
      } else if (profile.lastCheckinDate !== today) {
        nextStreak = 1;
      }
      const nextLongest = Math.max(profile.longestStreak || 0, nextStreak);
      await saveProfileUpdate({
        streakDays: nextStreak,
        longestStreak: nextLongest,
        lastCheckinDate: today,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `checkins/${id}`);
    }
  };

  // --- Focus session Create ---
  const addFocusSession = async (subject: string, mode: 'pomodoro-25' | 'deep-50' | 'custom', durationMinutes: number) => {
    if (!uid || !profile) return;
    const id = makeSafeId('foc');
    const safeDuration = Math.round(clampNumber(durationMinutes, 1, 360));
    const payload = {
      ownerId: uid,
      subject: clampString(subject || 'General Study', 80),
      mode,
      durationMinutes: safeDuration,
      completedAtDate: todayIsoDate(),
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'focusSessions', id), payload);
      setFocusSessions((prev) => [{ ...payload, id } as FocusSessionRecord, ...prev]);
      await saveProfileUpdate({
        totalStudyMinutes: Math.max(0, Math.floor((profile.totalStudyMinutes || 0) + safeDuration)),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `focusSessions/${id}`);
    }
  };

  // --- University Courses CRUD ---
  const addCourse = async (item: Omit<UniversityCourse, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
    if (!uid) return;
    const id = makeSafeId('crs');
    const payload = {
      ownerId: uid,
      code: clampString(item.code.toUpperCase(), 24),
      title: clampString(item.title, 140),
      creditUnits: Math.round(clampNumber(item.creditUnits, 1, 12)),
      semester: clampString(item.semester || 'First Semester', 40),
      caScore: clampNumber(item.caScore, 0, 100),
      examScore: clampNumber(item.examScore, 0, 100),
      totalScore: clampNumber(item.totalScore, 0, 100),
      gradeLetter: clampString(item.gradeLetter || 'A', 6),
      examDate: clampString(item.examDate || '', 16),
      lectureSchedule: clampString(item.lectureSchedule || '', 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'courses', id), payload);
      setCourses((prev) => [...prev, { ...payload, id } as UniversityCourse]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `courses/${id}`);
    }
  };

  const updateCourse = async (id: string, patch: Partial<UniversityCourse>) => {
    if (!uid) return;
    const allowed: Record<string, unknown> = { updatedAt: serverTimestamp() };
    (['code', 'title', 'creditUnits', 'semester', 'caScore', 'examScore', 'totalScore', 'gradeLetter', 'examDate', 'lectureSchedule'] as const).forEach((k) => {
      if (k in patch) allowed[k] = patch[k];
    });
    try {
      await updateDoc(doc(db, 'courses', id), allowed);
      setCourses((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `courses/${id}`);
    }
  };

  const removeCourse = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'courses', id));
      setCourses((prev) => prev.filter((c) => c.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `courses/${id}`);
    }
  };

  // --- Assignments CRUD ---
  const addAssignment = async (item: Omit<AssignmentItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => {
    if (!uid) return;
    const id = makeSafeId('asg');
    const payload = {
      ownerId: uid,
      courseCode: clampString(item.courseCode, 24),
      title: clampString(item.title, 160),
      dueDate: clampString(item.dueDate || todayIsoDate(), 16),
      status: item.status,
      priority: item.priority,
      notes: clampString(item.notes || '', 1200),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'assignments', id), payload);
      setAssignments((prev) => [...prev, { ...payload, id } as AssignmentItem].sort((a, b) => a.dueDate.localeCompare(b.dueDate)));
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `assignments/${id}`);
    }
  };

  const updateAssignment = async (id: string, patch: Partial<AssignmentItem>) => {
    if (!uid) return;
    const allowed: Record<string, unknown> = { updatedAt: serverTimestamp() };
    (['courseCode', 'title', 'dueDate', 'status', 'priority', 'notes'] as const).forEach((k) => {
      if (k in patch) allowed[k] = patch[k];
    });
    try {
      await updateDoc(doc(db, 'assignments', id), allowed);
      setAssignments((prev) => prev.map((a) => (a.id === id ? { ...a, ...patch } : a)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `assignments/${id}`);
    }
  };

  const removeAssignment = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'assignments', id));
      setAssignments((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `assignments/${id}`);
    }
  };

  // --- Notes CRUD ---
  const addNote = async (subject: string, title: string, content: string) => {
    if (!uid) return;
    const id = makeSafeId('note');
    const payload = {
      ownerId: uid,
      subject: clampString(subject || 'General', 80),
      title: clampString(title, 160),
      content: clampString(content, 12000),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'notes', id), payload);
      setNotes((prev) => [{ ...payload, id } as AcademicNote, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `notes/${id}`);
    }
  };

  const removeNote = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'notes', id));
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `notes/${id}`);
    }
  };

  // --- JAMB Topics CRUD ---
  const addJambTopic = async (subject: string, topic: string) => {
    if (!uid) return;
    const id = makeSafeId('top');
    const payload = {
      ownerId: uid,
      subject: clampString(subject, 80),
      topic: clampString(topic, 160),
      status: 'not-started' as const,
      confidence: 0,
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'jambTopics', id), payload);
      setJambTopics((prev) => [...prev, { ...payload, id } as JambTopic]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `jambTopics/${id}`);
    }
  };

  const updateJambTopic = async (id: string, patch: Partial<JambTopic>) => {
    if (!uid) return;
    const allowed: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if ('status' in patch) allowed.status = patch.status;
    if ('confidence' in patch) allowed.confidence = Math.round(clampNumber(Number(patch.confidence), 0, 100));
    try {
      await updateDoc(doc(db, 'jambTopics', id), allowed);
      setJambTopics((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `jambTopics/${id}`);
    }
  };

  const removeJambTopic = async (id: string) => {
    if (!uid) return;
    try {
      await deleteDoc(doc(db, 'jambTopics', id));
      setJambTopics((prev) => prev.filter((t) => t.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `jambTopics/${id}`);
    }
  };

  // --- CBT Attempt Create ---
  const addCbtAttempt = async (attempt: Omit<CbtAttempt, 'id' | 'ownerId' | 'createdAt'>) => {
    if (!uid) return;
    const id = makeSafeId('cbt');
    const payload = {
      ownerId: uid,
      subject: clampString(attempt.subject, 80),
      mode: attempt.mode,
      score: Math.round(clampNumber(attempt.score, 0, 400)),
      totalQuestions: Math.round(clampNumber(attempt.totalQuestions, 1, 400)),
      percentage: clampNumber(attempt.percentage, 0, 100),
      durationSeconds: Math.round(clampNumber(attempt.durationSeconds, 0, 28800)),
      weakTopics: attempt.weakTopics.slice(0, 20).map((t) => clampString(t, 80)),
      date: clampString(attempt.date || todayIsoDate(), 16),
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'cbtAttempts', id), payload);
      setCbtAttempts((prev) => [{ ...payload, id } as CbtAttempt, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cbtAttempts/${id}`);
    }
  };

  // --- Notifications ---
  const addNotification = async (title: string, message: string, kind: AppNotification['kind'] = 'reminder') => {
    if (!uid) return;
    const id = makeSafeId('ntf');
    const payload = {
      userId: uid,
      title: clampString(title, 120),
      message: clampString(message, 500),
      kind,
      read: false,
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'notifications', id), payload);
      setNotifications((prev) => [{ ...payload, id } as AppNotification, ...prev]);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
    }
  };

  const markNotificationRead = async (id: string) => {
    if (!uid) return;
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
    }
  };

  return {
    loading,
    schedules,
    goals,
    checkins,
    focusSessions,
    courses,
    assignments,
    notes,
    jambTopics,
    cbtAttempts,
    notifications,
    announcements,
    unreadNotifications: notifications.filter((n) => !n.read).length,
    reload: loadAll,
    addSchedule,
    updateSchedule,
    removeSchedule,
    addGoal,
    updateGoal,
    removeGoal,
    addCheckin,
    addFocusSession,
    addCourse,
    updateCourse,
    removeCourse,
    addAssignment,
    updateAssignment,
    removeAssignment,
    addNote,
    removeNote,
    addJambTopic,
    updateJambTopic,
    removeJambTopic,
    addCbtAttempt,
    addNotification,
    markNotificationRead,
  };
}
