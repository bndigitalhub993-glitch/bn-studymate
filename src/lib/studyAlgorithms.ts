import { GRADING_SCALES } from '../config/appConfig';
import { ScheduleSession, UniversityCourse } from '../types/academic';

export const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function clampString(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

export function clampNumber(val: number, min: number, max: number): number {
  if (!Number.isFinite(val)) return min;
  return Math.max(min, Math.min(max, val));
}

export function formatMinutes(totalMinutes: number): string {
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function daysUntil(dateString: string): number | null {
  if (!dateString) return null;
  const target = new Date(dateString + 'T00:00:00');
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function scoreToGrade(score: number, scaleId: string): { letter: string; points: number } {
  const scale = GRADING_SCALES.find((s) => s.id === scaleId) || GRADING_SCALES[0];
  const clamped = clampNumber(score, 0, 100);
  const matched = scale.grades.find((g) => clamped >= g.minScore);
  return matched ? { letter: matched.letter, points: matched.points } : { letter: 'F', points: 0 };
}

export function calculateGPA(courses: UniversityCourse[], scaleId: string): {
  gpa: number;
  maxScale: number;
  totalUnits: number;
  totalPoints: number;
} {
  const scale = GRADING_SCALES.find((s) => s.id === scaleId) || GRADING_SCALES[0];
  if (courses.length === 0) {
    return { gpa: 0, maxScale: scale.maxScale, totalUnits: 0, totalPoints: 0 };
  }
  let totalUnits = 0;
  let totalPoints = 0;
  for (const c of courses) {
    const units = Math.max(1, c.creditUnits);
    const { points } = scoreToGrade(c.totalScore, scaleId);
    totalUnits += units;
    totalPoints += units * points;
  }
  return {
    gpa: totalUnits > 0 ? Number((totalPoints / totalUnits).toFixed(2)) : 0,
    maxScale: scale.maxScale,
    totalUnits,
    totalPoints,
  };
}

export interface SmartScheduleInput {
  subjects: string[];
  availableHoursPerDay: number;
  preferredStartHour: number; // e.g. 7 or 16
  highPrioritySubjects?: string[];
  includeRestDay?: boolean;
}

export function generateBalancedTimetable(
  input: SmartScheduleInput
): Omit<ScheduleSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] {
  const cleanSubjects = input.subjects.map((s) => s.trim()).filter(Boolean);
  if (cleanSubjects.length === 0) return [];

  // Never generate burnout schedules: cap auto-generated sessions at 6 hours/day
  const safeDailyHours = clampNumber(input.availableHoursPerDay, 1, 6);
  const studyBlockMinutes = safeDailyHours >= 4 ? 50 : 45;
  const breakMinutes = 15;
  const blocksPerDay = Math.max(1, Math.min(5, Math.floor((safeDailyHours * 60) / (studyBlockMinutes + breakMinutes))));

  const highSet = new Set((input.highPrioritySubjects || []).map((s) => s.toLowerCase()));
  // Weight high-priority subjects slightly more in rotation
  const weightedQueue: string[] = [];
  for (const subj of cleanSubjects) {
    weightedQueue.push(subj);
    if (highSet.has(subj.toLowerCase())) {
      weightedQueue.push(subj);
    }
  }

  const sessions: Omit<ScheduleSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] = [];
  let cursor = 0;

  DAYS_OF_WEEK.forEach((day, dayIndex) => {
    if (input.includeRestDay && day === 'Sun') {
      sessions.push({
        title: 'Weekly Review & Recovery Rest',
        subject: 'Planning & Rest',
        dayOfWeek: day,
        startTime: '10:00',
        durationMinutes: 45,
        type: 'rest',
        priority: 'low',
        completed: false,
        missed: false,
      });
      return;
    }

    let currentMinutes = clampNumber(input.preferredStartHour, 5, 20) * 60;
    for (let i = 0; i < blocksPerDay; i++) {
      const subject = weightedQueue[cursor % weightedQueue.length];
      cursor += 1;

      const hh = String(Math.floor(currentMinutes / 60)).padStart(2, '0');
      const mm = String(currentMinutes % 60).padStart(2, '0');
      const isRevision = (dayIndex + i) % 3 === 2;

      sessions.push({
        title: isRevision ? `${subject} Active Recall Revision` : `${subject} Focused Study`,
        subject: subject.slice(0, 80),
        dayOfWeek: day,
        startTime: `${hh}:${mm}`,
        durationMinutes: studyBlockMinutes,
        type: isRevision ? 'revision' : 'study',
        priority: highSet.has(subject.toLowerCase()) ? 'high' : 'medium',
        completed: false,
        missed: false,
      });

      currentMinutes += studyBlockMinutes + breakMinutes;
    }
  });

  return sessions;
}

export function extractSafeErrorMessage(err: unknown): string {
  if (err instanceof Error) {
    try {
      const parsed = JSON.parse(err.message);
      if (parsed?.error) {
        if (String(parsed.error).includes('Quota exceeded')) {
          return 'Database daily free-tier quota exceeded. Quota resets daily at midnight Pacific.';
        }
        return String(parsed.error);
      }
    } catch {
      return err.message;
    }
    return err.message;
  }
  return 'An unexpected error occurred. Please try again.';
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url.trim()) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
