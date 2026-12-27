import React, { useState } from 'react';
import { CalendarDays, CheckCircle2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { AcademicGoal, ScheduleSession, UniversityCourse } from '../../types/academic';
import { DAYS_OF_WEEK, generateBalancedTimetable } from '../../lib/studyAlgorithms';

interface StudyPlannerProps {
  schedules: ScheduleSession[];
  goals: AcademicGoal[];
  courses: UniversityCourse[];
  onAddSchedule: (s: Omit<ScheduleSession, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateSchedule: (id: string, patch: Partial<ScheduleSession>) => Promise<void>;
  onRemoveSchedule: (id: string) => Promise<void>;
  onAddGoal: (g: Omit<AcademicGoal, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateGoal: (id: string, patch: Partial<AcademicGoal>) => Promise<void>;
  onRemoveGoal: (id: string) => Promise<void>;
}

export const StudyPlannerView: React.FC<StudyPlannerProps> = ({
  schedules,
  goals,
  courses,
  onAddSchedule,
  onUpdateSchedule,
  onRemoveSchedule,
  onAddGoal,
  onUpdateGoal,
  onRemoveGoal,
}) => {
  const { profile } = useAuth();
  const [selectedDay, setSelectedDay] = useState<string>('Mon');
  const [tab, setTab] = useState<'timetable' | 'goals'>('timetable');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Add Session form
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [startTime, setStartTime] = useState('08:00');
  const [durationMinutes, setDurationMinutes] = useState(50);
  const [type, setType] = useState<ScheduleSession['type']>('study');
  const [priority, setPriority] = useState<ScheduleSession['priority']>('medium');

  // Smart generator controls
  const [genHours, setGenHours] = useState(
    profile?.category === 'jamb'
      ? Math.min(6, profile.jamb?.availableHoursPerDay || 3)
      : Math.min(6, profile?.university?.availableHoursPerDay || 3)
  );
  const [genStartHour, setGenStartHour] = useState(8);

  // Goal form
  const [goalTitle, setGoalTitle] = useState('');
  const [goalSubject, setGoalSubject] = useState('');
  const [goalTarget, setGoalTarget] = useState(5);
  const [goalUnit, setGoalUnit] = useState('hours');
  const [goalDue, setGoalDue] = useState('');

  const availableSubjects =
    profile?.category === 'jamb'
      ? profile?.jamb?.subjects || ['Use of English', 'Mathematics']
      : courses.length > 0
      ? courses.map((c) => `${c.code} ${c.title}`.trim())
      : [profile?.university?.courseOfStudy || 'Core Course'];

  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim()) return;
    setBusy(true);
    setMessage('');
    try {
      await onAddSchedule({
        title,
        subject,
        dayOfWeek: selectedDay,
        startTime,
        durationMinutes: Number(durationMinutes),
        type,
        priority,
        completed: false,
        missed: false,
      });
      setTitle('');
      setMessage('Study block added to your timetable.');
    } finally {
      setBusy(false);
    }
  };

  const handleGenerate = async () => {
    setBusy(true);
    setMessage('');
    try {
      const generated = generateBalancedTimetable({
        subjects: availableSubjects,
        availableHoursPerDay: genHours,
        preferredStartHour: genStartHour,
        includeRestDay: true,
      });
      // Save generated weekly blocks (limit to 18 blocks to stay concise & quota-friendly)
      for (const s of generated.slice(0, 18)) {
        await onAddSchedule(s);
      }
      setMessage(`Generated ${Math.min(18, generated.length)} balanced study blocks with rest periods included.`);
    } finally {
      setBusy(false);
    }
  };

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    setBusy(true);
    try {
      await onAddGoal({
        title: goalTitle,
        subject: goalSubject || 'General',
        targetValue: Number(goalTarget) || 1,
        currentValue: 0,
        unit: goalUnit || 'tasks',
        dueDate: goalDue,
        completed: false,
      });
      setGoalTitle('');
      setGoalSubject('');
      setMessage('Academic goal saved.');
    } finally {
      setBusy(false);
    }
  };

  const daySessions = schedules
    .filter((s) => s.dayOfWeek === selectedDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Study Planner & Timetable</h2>
          <p className="text-sm text-zinc-600">
            Schedule realistic blocks with breaks to stay consistent without burning out.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('timetable')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'timetable' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Weekly Timetable
          </button>
          <button
            type="button"
            onClick={() => setTab('goals')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'goals' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
            }`}
          >
            Academic Goals ({goals.length})
          </button>
        </div>
      </div>

      {message && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
          {message}
        </div>
      )}

      {tab === 'timetable' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-4">
            {/* Day selector */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {DAYS_OF_WEEK.map((d) => {
                const count = schedules.filter((s) => s.dayOfWeek === d).length;
                const active = selectedDay === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDay(d)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                        : 'bg-white text-zinc-700 border-zinc-200 hover:bg-zinc-50'
                    }`}
                  >
                    {d} {count > 0 ? `(${count})` : ''}
                  </button>
                );
              })}
            </div>

            <div className="bg-white border border-zinc-200 rounded-xl p-6">
              <div className="flex items-center justify-between pb-4 border-b border-zinc-100">
                <h3 className="text-base font-semibold text-zinc-900">{selectedDay} Schedule</h3>
                <span className="text-xs font-mono tabular-nums text-zinc-500">
                  {daySessions.reduce((acc, s) => acc + s.durationMinutes, 0)} min total
                </span>
              </div>

              {daySessions.length === 0 ? (
                <div className="py-10 text-center">
                  <CalendarDays className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-zinc-700">No blocks on {selectedDay}</p>
                  <p className="text-xs text-zinc-500 mt-1">Add a study block or run the smart generator.</p>
                </div>
              ) : (
                <div className="divide-y divide-zinc-100">
                  {daySessions.map((s) => (
                    <div key={s.id} className="py-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-start gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={s.completed}
                          onChange={() => onUpdateSchedule(s.id, { completed: !s.completed, missed: false })}
                          className="mt-1 w-4 h-4 accent-[#6D28D9] shrink-0 cursor-pointer"
                        />
                        <div className="min-w-0">
                          <p className={`text-sm font-medium ${s.completed ? 'line-through text-zinc-400' : 'text-zinc-900'}`}>
                            {s.title}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {s.subject} · {s.type} · {s.priority} priority · {s.durationMinutes} min
                            {s.missed ? ' · Missed' : ''}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-mono tabular-nums text-zinc-700">{s.startTime}</span>
                        <button
                          type="button"
                          onClick={() => onUpdateSchedule(s.id, { missed: !s.missed, completed: false })}
                          className="text-xs text-zinc-500 hover:text-amber-700"
                        >
                          {s.missed ? 'Undo missed' : 'Missed'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveSchedule(s.id)}
                          aria-label={`Delete ${s.title}`}
                          className="p-1 text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-5">
            {/* Add session */}
            <form onSubmit={handleAddSession} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-[#6D28D9]" />
                Add block to {selectedDay}
              </h3>
              <input
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Session title (e.g. Organic Chemistry notes)"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <input
                type="text"
                required
                maxLength={80}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject or course code"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-mono"
                />
                <input
                  type="number"
                  min={5}
                  max={480}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  placeholder="Minutes"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-mono"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as ScheduleSession['type'])}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-xs bg-white"
                >
                  <option value="study">Study</option>
                  <option value="revision">Revision</option>
                  <option value="assignment">Assignment</option>
                  <option value="exam-prep">Exam prep</option>
                  <option value="lecture">Lecture</option>
                  <option value="rest">Rest break</option>
                </select>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as ScheduleSession['priority'])}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-2 text-xs bg-white"
                >
                  <option value="high">High priority</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95] transition-colors disabled:opacity-60"
              >
                Add Session
              </button>
            </form>

            {/* Smart timetable generator */}
            <div className="bg-[#F5F0FF] border border-[#E9E1F2] rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-semibold text-[#4C1D95] flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                Smart Timetable Generator
              </h3>
              <p className="text-xs text-zinc-600 leading-relaxed">
                Automatically distributes your {availableSubjects.length} subjects across the week with 15-minute breaks and a Sunday recovery block (capped at 6 hrs/day to prevent burnout).
              </p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">Hours / day</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={genHours}
                    onChange={(e) => setGenHours(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E9E1F2] bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-zinc-600 mb-1">Start hour (24h)</label>
                  <input
                    type="number"
                    min={5}
                    max={20}
                    value={genStartHour}
                    onChange={(e) => setGenStartHour(Number(e.target.value))}
                    className="w-full rounded-lg border border-[#E9E1F2] bg-white px-2.5 py-1.5 text-xs font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerate}
                className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95] transition-colors disabled:opacity-60"
              >
                Generate Balanced Week
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-zinc-900 pb-4 border-b border-zinc-100">
              Active Academic Goals
            </h3>
            {goals.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-zinc-700">No goals created yet</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Set concrete, realistic targets such as “Complete 50 Physics questions”.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {goals.map((g) => {
                  const pct = Math.min(100, Math.round((g.currentValue / Math.max(1, g.targetValue)) * 100));
                  return (
                    <div key={g.id} className="py-4 space-y-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className={`text-sm font-semibold ${g.completed ? 'line-through text-zinc-400' : 'text-zinc-900'}`}>
                            {g.title}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {g.subject} · {g.currentValue}/{g.targetValue} {g.unit}
                            {g.dueDate ? ` · Due ${g.dueDate}` : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              const next = Math.min(g.targetValue, g.currentValue + 1);
                              onUpdateGoal(g.id, { currentValue: next, completed: next >= g.targetValue });
                            }}
                            className="px-2.5 py-1 rounded border border-zinc-300 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateGoal(g.id, { completed: !g.completed })}
                            className="px-2.5 py-1 rounded border border-[#E9E1F2] bg-[#F5F0FF] text-xs font-medium text-[#4C1D95]"
                          >
                            {g.completed ? 'Reopen' : 'Done'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveGoal(g.id)}
                            aria-label={`Delete ${g.title}`}
                            className="p-1 text-zinc-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 w-full bg-zinc-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#6D28D9] transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <form onSubmit={handleAddGoal} className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 space-y-3 h-fit">
            <h3 className="text-sm font-semibold text-zinc-900">Create New Goal</h3>
            <input
              type="text"
              required
              maxLength={160}
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="e.g. Solve 100 Chemistry questions"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              maxLength={80}
              value={goalSubject}
              onChange={(e) => setGoalSubject(e.target.value)}
              placeholder="Subject or course"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={1}
                value={goalTarget}
                onChange={(e) => setGoalTarget(Number(e.target.value))}
                placeholder="Target"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-mono"
              />
              <input
                type="text"
                maxLength={32}
                value={goalUnit}
                onChange={(e) => setGoalUnit(e.target.value)}
                placeholder="Unit (hrs, pages)"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
              />
            </div>
            <input
              type="date"
              value={goalDue}
              onChange={(e) => setGoalDue(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95]"
            >
              Save Goal
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
