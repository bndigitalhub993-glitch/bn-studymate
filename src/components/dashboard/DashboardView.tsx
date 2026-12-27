import React from 'react';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  Flame,
  GraduationCap,
  Megaphone,
  MessageSquareText,
  Target,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { APP_CONFIG } from '../../config/appConfig';
import { useAuth } from '../../contexts/AuthContext';
import { NavRoute } from '../layout/AppShell';
import {
  AcademicGoal,
  AssignmentItem,
  CbtAttempt,
  DailyCheckin,
  FocusSessionRecord,
  PlatformAnnouncement,
  ScheduleSession,
  UniversityCourse,
} from '../../types/academic';
import { calculateGPA, DAYS_OF_WEEK, daysUntil, formatMinutes } from '../../lib/studyAlgorithms';

interface DashboardProps {
  loading: boolean;
  schedules: ScheduleSession[];
  goals: AcademicGoal[];
  checkins: DailyCheckin[];
  focusSessions: FocusSessionRecord[];
  courses: UniversityCourse[];
  assignments: AssignmentItem[];
  cbtAttempts: CbtAttempt[];
  announcements: PlatformAnnouncement[];
  onNavigate: (route: NavRoute) => void;
  onToggleSchedule: (s: ScheduleSession) => void;
}

export const DashboardView: React.FC<DashboardProps> = ({
  loading,
  schedules,
  goals,
  checkins,
  focusSessions,
  courses,
  assignments,
  cbtAttempts,
  announcements,
  onNavigate,
  onToggleSchedule,
}) => {
  const { profile } = useAuth();
  const isJamb = profile?.category === 'jamb';

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const todayDay = dayNames[new Date().getDay()];
  const todaySessions = schedules
    .filter((s) => s.dayOfWeek === todayDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const completedGoals = goals.filter((g) => g.completed).length;
  const pendingGoals = goals.length - completedGoals;

  const recentHours = checkins
    .slice(0, 7)
    .reduce((acc, c) => acc + (Number(c.hoursStudied) || 0), 0);

  const avgCompletion = checkins.length
    ? Math.round(
        checkins.slice(0, 7).reduce((acc, c) => acc + (Number(c.completionRate) || 0), 0) /
          Math.min(7, checkins.length)
      )
    : 0;

  const weeklyChartData = DAYS_OF_WEEK.map((d) => {
    const mins = schedules
      .filter((s) => s.dayOfWeek === d && s.completed)
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    const plannedMins = schedules
      .filter((s) => s.dayOfWeek === d && s.type !== 'rest')
      .reduce((acc, s) => acc + s.durationMinutes, 0);
    return {
      day: d,
      completed: Number((mins / 60).toFixed(1)),
      planned: Number((plannedMins / 60).toFixed(1)),
    };
  });

  const examDays = isJamb ? daysUntil(profile?.jamb?.examDate || '') : null;
  const avgCbt = cbtAttempts.length
    ? Math.round(cbtAttempts.reduce((sum, a) => sum + a.percentage, 0) / cbtAttempts.length)
    : 0;

  const gpaStats = !isJamb
    ? calculateGPA(courses, profile?.university?.gradingScaleId || 'ng-5')
    : null;

  const upcomingAssignments = assignments.filter((a) => a.status !== 'submitted').slice(0, 4);
  const upcomingUniExams = courses
    .filter((c) => Boolean(c.examDate))
    .sort((a, b) => a.examDate.localeCompare(b.examDate))
    .slice(0, 3);

  const latestCheckin = checkins[0];

  const greetingHour = new Date().getHours();
  const greeting =
    greetingHour < 12 ? 'Good morning' : greetingHour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6">
      {/* Branded Dashboard Welcome Banner */}
      <div className="rounded-2xl border border-[#E9E1F2] bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#6D28D9]">
            {greeting}, {profile?.displayName?.split(' ')[0] || 'Student'} ·{' '}
            {isJamb
              ? `JAMB ${profile?.jamb?.examYear || ''} · ${profile?.jamb?.intendedCourse || 'UTME Preparation'}`
              : `${profile?.university?.institution || 'University'} · ${profile?.university?.academicLevel || ''}`}
          </p>
          <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-[#241B35]">
            {APP_CONFIG.dashboardWelcome}
          </h2>
          <p className="mt-1 text-sm text-[#756B82]">
            {APP_CONFIG.dashboardSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('checkin')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#4C1D95] transition-colors whitespace-nowrap"
          >
            Daily Check-In
          </button>
          <button
            type="button"
            onClick={() => onNavigate('timer')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E9E1F2] bg-[#F5F0FF] text-[#4C1D95] text-xs font-semibold hover:bg-[#EDE6FF] transition-colors whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5 text-[#6D28D9]" />
            Focus Timer
          </button>
        </div>
      </div>

      {/* Announcements */}
      {announcements.length > 0 && (
        <div className="rounded-xl border border-[#A78BFA]/60 bg-white px-4 py-3 flex items-start gap-3">
          <Megaphone className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#4C1D95]">{announcements[0].title}</p>
            <p className="text-xs text-[#756B82] mt-0.5">{announcements[0].body}</p>
          </div>
        </div>
      )}

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-zinc-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Current Streak</span>
            <Flame className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-zinc-900">
            {profile?.streakDays || 0} <span className="text-sm font-sans font-normal text-zinc-500">days</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500">Longest: {profile?.longestStreak || 0} days</p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Logged Focus Time</span>
            <Clock className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-zinc-900">
            {formatMinutes(profile?.totalStudyMinutes || 0)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {recentHours.toFixed(1)} hrs in recent check-ins
          </p>
        </div>

        <div className="p-5">
          <div className="flex items-center justify-between text-xs text-zinc-500">
            <span>Goals Progress</span>
            <CheckCircle2 className="w-4 h-4 text-[#6D28D9]" />
          </div>
          <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-zinc-900">
            {completedGoals}/{goals.length}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {pendingGoals} pending · {avgCompletion}% weekly rate
          </p>
        </div>

        {isJamb ? (
          <div className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>UTME Countdown</span>
              <Target className="w-4 h-4 text-[#6D28D9]" />
            </div>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-zinc-900">
              {examDays !== null ? (examDays > 0 ? `${examDays}d` : 'Today') : 'Set date'}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Target: {profile?.jamb?.targetScore || 300}/400 · Avg CBT {avgCbt}%
            </p>
          </div>
        ) : (
          <div className="p-5">
            <div className="flex items-center justify-between text-xs text-zinc-500">
              <span>Current GPA</span>
              <GraduationCap className="w-4 h-4 text-[#6D28D9]" />
            </div>
            <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-zinc-900">
              {gpaStats ? gpaStats.gpa.toFixed(2) : '0.00'}
              <span className="text-sm font-sans font-normal text-zinc-500">
                {' '}/ {gpaStats?.maxScale.toFixed(1)}
              </span>
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              {courses.length} courses · {gpaStats?.totalUnits || 0} units
            </p>
          </div>
        )}
      </div>

      {/* Main 2-Column Content */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Today's Timetable */}
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
            <div>
              <h3 className="text-base font-semibold text-zinc-900">
                Today’s Timetable ({todayDay})
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Mark blocks completed as you progress through your study day.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#6D28D9] hover:text-[#4C1D95] whitespace-nowrap"
            >
              Open Planner
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading ? (
            <div className="py-10 text-center text-sm text-zinc-400">Loading timetable...</div>
          ) : todaySessions.length === 0 ? (
            <div className="py-10 text-center">
              <CalendarDays className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-zinc-700">No sessions scheduled for {todayDay}</p>
              <p className="text-xs text-zinc-500 mt-1">
                Use the Smart Timetable Generator to build a burnout-free weekly plan.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('planner')}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-medium hover:bg-[#4C1D95]"
              >
                Plan Today
              </button>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {todaySessions.map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <input
                      type="checkbox"
                      checked={s.completed}
                      onChange={() => onToggleSchedule(s)}
                      aria-label={`Mark ${s.title} completed`}
                      className="w-4 h-4 accent-[#6D28D9] rounded shrink-0 cursor-pointer"
                    />
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          s.completed ? 'line-through text-zinc-400' : 'text-zinc-900'
                        }`}
                      >
                        {s.title}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {s.subject} · {s.type} · {s.durationMinutes} min
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-zinc-600 shrink-0">
                    {s.startTime}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right Track-Specific Panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-zinc-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100">
              <h3 className="text-base font-semibold text-zinc-900">
                {isJamb ? 'UTME Subject Combination' : 'Upcoming Deadlines & Exams'}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate(isJamb ? 'jamb' : 'university')}
                className="text-xs font-medium text-[#6D28D9] hover:text-[#4C1D95]"
              >
                Manage
              </button>
            </div>

            {isJamb ? (
              <div className="mt-4 divide-y divide-zinc-100">
                {(profile?.jamb?.subjects || []).map((subj) => {
                  const attempts = cbtAttempts.filter((a) => a.subject === subj);
                  const latestScore = attempts[0]?.percentage;
                  return (
                    <div key={subj} className="py-2.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-zinc-800">{subj}</span>
                      <span className="text-xs font-mono tabular-nums text-zinc-500">
                        {latestScore !== undefined ? `Last CBT: ${Math.round(latestScore)}%` : 'No CBT yet'}
                      </span>
                    </div>
                  );
                })}
                {(profile?.jamb?.subjects || []).length === 0 && (
                  <p className="text-xs text-zinc-500 py-3">Update your profile to add 4 UTME subjects.</p>
                )}
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {upcomingAssignments.length === 0 && upcomingUniExams.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-2">
                    No upcoming assignments or exam dates logged yet.
                  </p>
                ) : (
                  <>
                    {upcomingAssignments.map((a) => (
                      <div key={a.id} className="flex items-center justify-between text-sm gap-2">
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-800 truncate">{a.title}</p>
                          <p className="text-xs text-zinc-500">
                            {a.courseCode || 'Assignment'} · {a.status}
                          </p>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-zinc-600 shrink-0">
                          {a.dueDate}
                        </span>
                      </div>
                    ))}
                    {upcomingUniExams.map((c) => (
                      <div key={c.id} className="flex items-center justify-between text-sm gap-2 pt-2 border-t border-zinc-100">
                        <div className="min-w-0">
                          <p className="font-medium text-zinc-800 truncate">{c.code} Exam</p>
                          <p className="text-xs text-zinc-500 truncate">{c.title}</p>
                        </div>
                        <span className="text-xs font-mono tabular-nums text-[#6D28D9] shrink-0">
                          {c.examDate}
                        </span>
                      </div>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl p-6">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-sm font-semibold text-zinc-900">AI Study Suggestion</h3>
              <MessageSquareText className="w-4 h-4 text-[#6D28D9]" />
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              {latestCheckin?.recoveryMode
                ? 'Your last check-in activated recovery mode. Start with one 25-minute Pomodoro block on your highest-priority topic today to rebuild momentum safely.'
                : focusSessions.length === 0
                ? 'Begin with a focused 25-minute session and ask the AI Study Assistant to quiz you on one core concept afterward.'
                : 'Review topics where your confidence or CBT scores dipped, then generate 5 active-recall flashcards to strengthen retention.'}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:text-[#4C1D95]"
            >
              Open AI Study Assistant
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Weekly Progress Chart */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-base font-semibold text-zinc-900">Weekly Study Consistency</h3>
            <p className="text-xs text-zinc-500">Planned vs. completed hours from your timetable</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('analytics')}
            className="text-xs font-medium text-[#6D28D9] hover:text-[#4C1D95]"
          >
            Full Analytics
          </button>
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={weeklyChartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E9E1F2" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#756B82' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 12, fill: '#756B82' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E9E1F2',
                  borderRadius: '10px',
                  fontSize: '12px',
                  color: '#241B35',
                }}
              />
              <Bar dataKey="planned" name="Planned (hrs)" fill="#A78BFA" radius={[4, 4, 0, 0]} />
              <Bar dataKey="completed" name="Completed (hrs)" fill="#6D28D9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
