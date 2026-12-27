export type AcademicCategory = 'jamb' | 'university';
export type UserRole = 'student' | 'admin';
export type SubscriptionPlan = 'free' | 'premium';

export interface JambProfile {
  examYear: number;
  examDate: string;
  preferredInstitution: string;
  intendedCourse: string;
  subjects: string[];
  targetScore: number;
  availableHoursPerDay: number;
  preferredPeriods: string[];
  preparationLevel: 'starting' | 'intermediate' | 'intensive';
}

export interface UniversityProfile {
  institution: string;
  faculty: string;
  department: string;
  courseOfStudy: string;
  academicLevel: string;
  academicSession: string;
  availableHoursPerDay: number;
  academicGoals: string;
  gradingScaleId: string;
}

export interface PrivacySettings {
  discoverableForPartners: boolean;
  showOnLeaderboards: boolean;
  shareStreakWithPartners: boolean;
  browserNotifications: boolean;
  dailyCheckinReminder: boolean;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  category: AcademicCategory | null;
  role: UserRole;
  plan: SubscriptionPlan;
  onboardingComplete: boolean;
  jamb?: JambProfile | null;
  university?: UniversityProfile | null;
  privacy: PrivacySettings;
  streakDays: number;
  longestStreak: number;
  lastCheckinDate: string;
  totalStudyMinutes: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicProfile {
  uid: string;
  displayName: string;
  category: AcademicCategory;
  institution: string;
  courseOfStudy: string;
  examYearOrLevel: string;
  studyInterests: string[];
  availableHoursPerDay: number;
  discoverable: boolean;
  showOnLeaderboards: boolean;
  streakDays: number;
  totalStudyMinutes: number;
  updatedAt?: unknown;
}

export interface ScheduleSession {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  dayOfWeek: string; // 'Mon'..'Sun'
  startTime: string; // '08:00'
  durationMinutes: number;
  type: 'study' | 'revision' | 'assignment' | 'exam-prep' | 'lecture' | 'rest';
  priority: 'low' | 'medium' | 'high';
  completed: boolean;
  missed: boolean;
  date?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AcademicGoal {
  id: string;
  ownerId: string;
  title: string;
  subject: string;
  targetValue: number;
  currentValue: number;
  unit: string;
  dueDate: string;
  completed: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyCheckin {
  id: string;
  ownerId: string;
  date: string; // YYYY-MM-DD
  plannedWork: string;
  completedWork: string;
  hoursStudied: number;
  goalsAchieved: string;
  blockers: string;
  tomorrowPlan: string;
  completionRate: number; // 0-100
  recoveryMode: boolean;
  recoveryNote: string;
  createdAt?: unknown;
}

export interface FocusSessionRecord {
  id: string;
  ownerId: string;
  subject: string;
  mode: 'pomodoro-25' | 'deep-50' | 'custom';
  durationMinutes: number;
  completedAtDate: string;
  createdAt?: unknown;
}

export interface UniversityCourse {
  id: string;
  ownerId: string;
  code: string;
  title: string;
  creditUnits: number;
  semester: string;
  caScore: number;
  examScore: number;
  totalScore: number;
  gradeLetter: string;
  examDate: string;
  lectureSchedule: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssignmentItem {
  id: string;
  ownerId: string;
  courseCode: string;
  title: string;
  dueDate: string;
  status: 'pending' | 'in-progress' | 'submitted';
  priority: 'low' | 'medium' | 'high';
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AcademicNote {
  id: string;
  ownerId: string;
  subject: string;
  title: string;
  content: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface JambTopic {
  id: string;
  ownerId: string;
  subject: string;
  topic: string;
  status: 'not-started' | 'in-progress' | 'mastered' | 'needs-review';
  confidence: number; // 0-100
  updatedAt?: unknown;
}

export type QuestionSourceType = 'verified-past' | 'original-practice' | 'ai-generated';

export interface CbtQuestion {
  id: string;
  subject: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  sourceType: QuestionSourceType;
  yearLabel: string;
  createdBy: string;
  createdAt?: unknown;
}

export interface CbtAttempt {
  id: string;
  ownerId: string;
  subject: string;
  mode: 'subject-practice' | 'mock-exam';
  score: number;
  totalQuestions: number;
  percentage: number;
  durationSeconds: number;
  weakTopics: string[];
  date: string;
  createdAt?: unknown;
}

export interface Partnership {
  id: string;
  requesterId: string;
  recipientId: string;
  requesterName: string;
  recipientName: string;
  category: AcademicCategory;
  sharedGoal: string;
  status: 'pending' | 'accepted' | 'rejected' | 'ended';
  lastEncouragement: string;
  lastCheckinNote: string;
  memberIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudyGroup {
  id: string;
  name: string;
  description: string;
  category: AcademicCategory | 'both';
  subject: string;
  institution: string;
  ownerId: string;
  memberCount: number;
  weeklyTargetHours: number;
  createdAt?: unknown;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  displayName: string;
  role: 'admin' | 'moderator' | 'member';
  hoursThisWeek: number;
  joinedAt?: unknown;
}

export interface GroupMessage {
  id: string;
  groupId: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt?: unknown;
}

export interface GroupChallenge {
  id: string;
  groupId: string;
  title: string;
  targetDescription: string;
  endDate: string;
  completedByCount: number;
  createdBy: string;
  createdAt?: unknown;
}

export interface LearningResource {
  id: string;
  title: string;
  description: string;
  category: AcademicCategory | 'both';
  subject: string;
  institution: string;
  topic: string;
  format: string;
  externalUrl: string;
  sourceAttribution: string;
  rightsConfirmed: boolean;
  uploadedBy: string;
  uploaderName: string;
  createdAt?: unknown;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  kind: 'reminder' | 'partner' | 'group' | 'challenge' | 'ai' | 'system';
  read: boolean;
  createdAt?: unknown;
}

export interface ModerationReport {
  id: string;
  reporterId: string;
  targetType: 'user' | 'group' | 'message' | 'resource' | 'question';
  targetId: string;
  reason: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt?: unknown;
}

export interface PlatformAnnouncement {
  id: string;
  title: string;
  body: string;
  audience: 'all' | 'jamb' | 'university';
  authorId: string;
  createdAt?: unknown;
}
