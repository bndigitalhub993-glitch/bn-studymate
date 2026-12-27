import React, { useEffect, useState } from 'react';
import { Award, Flame, Trophy } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import {
  AcademicGoal,
  CbtAttempt,
  DailyCheckin,
  FocusSessionRecord,
  PublicProfile,
  ScheduleSession,
} from '../../types/academic';
import { formatMinutes } from '../../lib/studyAlgorithms';

interface AnalyticsProps {
  schedules: ScheduleSession[];
  goals: AcademicGoal[];
  checkins: DailyCheckin[];
  focusSessions: FocusSessionRecord[];
  cbtAttempts: CbtAttempt[];
}

export const AnalyticsView: React.FC<AnalyticsProps> = ({
  schedules,
  goals,
  checkins,
  focusSessions,
  cbtAttempts,
}) => {
  const { profile } = useAuth();
  const [leaderboard, setLeaderboard] = useState<PublicProfile[]>([]);

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        const q = query(
          collection(db, 'publicProfiles'),
          where('showOnLeaderboards', '==', true),
          limit(15)
        );
        const snap = await getDocs(q);
        const items = snap.docs
          .map((d) => d.data() as PublicProfile)
          .sort((a, b) => b.streakDays - a.streakDays || b.totalStudyMinutes - a.totalStudyMinutes)
          .slice(0, 10);
        setLeaderboard(items);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'publicProfiles');
      }
    };
    loadLeaderboard();
  }, []);

  // Subject hours breakdown
  const subjectMap = new Map<string, number>();
  focusSessions.forEach((f) => {
    subjectMap.set(f.subject, (subjectMap.get(f.subject) || 0) + f.durationMinutes);
  });
  schedules
    .filter((s) => s.completed)
    .forEach((s) => {
      subjectMap.set(s.subject, (subjectMap.get(s.subject) || 0) + s.durationMinutes);
    });
  const subjectData = Array.from(subjectMap.entries())
    .map(([name, mins]) => ({ name: name.slice(0, 16), hours: Number((mins / 60).toFixed(1)) }))
    .slice(0, 7);

  // Recent check-in trend
  const trendData = [...checkins]
    .slice(0, 14)
    .reverse()
    .map((c) => ({
      date: c.date.slice(5),
      hours: c.hoursStudied,
      completion: c.completionRate,
    }));

  const completedSchedules = schedules.filter((s) => s.completed).length;
  const taskCompletionRate = schedules.length
    ? Math.round((completedSchedules / schedules.length) * 100)
    : 0;

  const totalWeeklyMinutes = focusSessions.slice(0, 20).reduce((a, f) => a + f.durationMinutes, 0);

  const achievements = [
    {
      title: 'Seven-Day Consistency',
      detail: 'Submit check-ins for 7 consecutive days',
      unlocked: (profile?.longestStreak || 0) >= 7,
      progress: `${Math.min(7, profile?.longestStreak || 0)}/7 days`,
    },
    {
      title: '15-Hour Focus Week',
      detail: 'Accumulate 900 minutes of logged focus time',
      unlocked: (profile?.totalStudyMinutes || 0) >= 900,
      progress: `${formatMinutes(profile?.totalStudyMinutes || 0)} / 15h`,
    },
    {
      title: 'Goal Finisher',
      detail: 'Complete at least 5 academic goals',
      unlocked: goals.filter((g) => g.completed).length >= 5,
      progress: `${goals.filter((g) => g.completed).length}/5 goals`,
    },
    {
      title: 'Practice Momentum',
      detail: 'Complete 3 timed CBT practice sessions',
      unlocked: cbtAttempts.length >= 3,
      progress: `${Math.min(3, cbtAttempts.length)}/3 sessions`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Performance Analytics & Milestones</h2>
        <p className="text-sm text-zinc-600">
          Real progress measured from your completed sessions, check-ins, and academic targets.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-zinc-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
        <div className="p-5">
          <p className="text-xs text-zinc-500">Task Completion</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-zinc-900">{taskCompletionRate}%</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-500">Current Streak</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#6D28D9]">{profile?.streakDays || 0}d</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-500">Recent Focus</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-zinc-900">{formatMinutes(totalWeeklyMinutes)}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-500">Goals Achieved</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-zinc-900">
            {goals.filter((g) => g.completed).length}
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border border-zinc-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-zinc-900 mb-4">Check-In Hours Trend</h3>
          {trendData.length === 0 ? (
            <p className="text-xs text-zinc-500 py-14 text-center">Submit daily check-ins to visualize your study trend.</p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E1F2" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#756B82' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#756B82' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E9E1F2',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#241B35',
                    }}
                  />
                  <Area type="monotone" dataKey="hours" stroke="#6D28D9" fill="#A78BFA" fillOpacity={0.28} strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="bg-white border border-zinc-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-zinc-900 mb-4">Hours by Subject / Course</h3>
          {subjectData.length === 0 ? (
            <p className="text-xs text-zinc-500 py-14 text-center">Complete focus sessions or timetable blocks to see distribution.</p>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E1F2" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#756B82' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#756B82' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E9E1F2',
                      borderRadius: '10px',
                      fontSize: '12px',
                      color: '#241B35',
                    }}
                  />
                  <Bar dataKey="hours" fill="#6D28D9" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Achievements & Opt-in Leaderboard */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-2 pb-4 border-b border-zinc-100">
            <Award className="w-4 h-4 text-[#6D28D9]" />
            Achievements & Milestones
          </h3>
          <div className="grid sm:grid-cols-2 gap-4 mt-4">
            {achievements.map((a) => (
              <div
                key={a.title}
                className={`rounded-lg border p-4 ${
                  a.unlocked ? 'border-[#E9E1F2] bg-[#F5F0FF]' : 'border-zinc-200 bg-zinc-50/60'
                }`}
              >
                <p className="text-sm font-semibold text-zinc-900">{a.title}</p>
                <p className="text-xs text-zinc-600 mt-1">{a.detail}</p>
                <p className="text-xs font-mono tabular-nums mt-2 text-[#4C1D95]">
                  {a.unlocked ? 'Unlocked' : a.progress}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-2 pb-4 border-b border-zinc-100">
            <Trophy className="w-4 h-4 text-[#6D28D9]" />
            Consistency Leaderboard (Opt-in)
          </h3>
          {leaderboard.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6">No students have opted into the public leaderboard yet. You can toggle visibility in Settings.</p>
          ) : (
            <div className="divide-y divide-zinc-100">
              {leaderboard.map((u, idx) => (
                <div key={u.uid} className="py-2.5 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono tabular-nums text-zinc-400 w-4">{idx + 1}.</span>
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-900 truncate">{u.displayName}</p>
                      <p className="text-zinc-500 truncate">{u.category === 'jamb' ? 'JAMB' : u.institution || 'University'}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums font-semibold text-[#4C1D95] shrink-0">
                    <Flame className="w-3.5 h-3.5" />
                    {u.streakDays}d
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
