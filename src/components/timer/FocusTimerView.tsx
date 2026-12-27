import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { FocusSessionRecord, UniversityCourse } from '../../types/academic';
import { formatMinutes, todayIsoDate } from '../../lib/studyAlgorithms';

interface FocusTimerProps {
  sessions: FocusSessionRecord[];
  courses: UniversityCourse[];
  onSaveSession: (
    subject: string,
    mode: 'pomodoro-25' | 'deep-50' | 'custom',
    durationMinutes: number
  ) => Promise<void>;
}

export const FocusTimerView: React.FC<FocusTimerProps> = ({
  sessions,
  courses,
  onSaveSession,
}) => {
  const { profile } = useAuth();
  const [mode, setMode] = useState<'pomodoro-25' | 'deep-50' | 'custom' | 'short-break' | 'long-break'>('pomodoro-25');
  const [customMinutes, setCustomMinutes] = useState(35);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [distractionFree, setDistractionFree] = useState(false);
  const [dailyTargetHours, setDailyTargetHours] = useState(2);
  const [subject, setSubject] = useState(
    profile?.category === 'jamb'
      ? profile?.jamb?.subjects?.[0] || 'Use of English'
      : courses[0]?.code || 'General Study'
  );
  const [savedMsg, setSavedMsg] = useState('');
  const intervalRef = useRef<number | null>(null);

  const getModeMinutes = (m: typeof mode) => {
    if (m === 'pomodoro-25') return 25;
    if (m === 'deep-50') return 50;
    if (m === 'short-break') return 5;
    if (m === 'long-break') return 15;
    return Math.max(1, Math.min(180, customMinutes));
  };

  useEffect(() => {
    if (!running) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (mode === 'pomodoro-25' || mode === 'deep-50' || mode === 'custom') {
            onSaveSession(subject, mode, getModeMinutes(mode));
            setSavedMsg(`Completed and logged ${getModeMinutes(mode)} min for ${subject}.`);
          } else {
            setSavedMsg('Break complete. Ready to resume focused study.');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [running, mode, subject, customMinutes]);

  const selectMode = (m: typeof mode) => {
    setRunning(false);
    setMode(m);
    setSecondsLeft(getModeMinutes(m) * 60);
    setSavedMsg('');
  };

  const resetTimer = () => {
    setRunning(false);
    setSecondsLeft(getModeMinutes(mode) * 60);
  };

  const handleLogNow = async () => {
    const elapsed = Math.max(1, Math.round((getModeMinutes(mode) * 60 - secondsLeft) / 60));
    if (mode === 'short-break' || mode === 'long-break') return;
    await onSaveSession(subject, mode, elapsed);
    setSavedMsg(`Saved ${elapsed} minutes to your ${subject} history.`);
    resetTimer();
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const todayTotal = sessions
    .filter((s) => s.completedAtDate === todayIsoDate())
    .reduce((acc, s) => acc + s.durationMinutes, 0);
  const targetPct = Math.min(100, Math.round((todayTotal / (dailyTargetHours * 60)) * 100));

  const timerCard = (
    <div
      className={`bg-white border border-zinc-200 rounded-xl p-6 sm:p-10 text-center ${
        distractionFree ? 'fixed inset-0 z-50 rounded-none border-none flex flex-col items-center justify-center bg-[#F5F0FF]' : ''
      }`}
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5 mb-8">
        {[
          { id: 'pomodoro-25', label: '25m Pomodoro' },
          { id: 'deep-50', label: '50m Deep Focus' },
          { id: 'custom', label: 'Custom' },
          { id: 'short-break', label: '5m Break' },
          { id: 'long-break', label: '15m Break' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => selectMode(item.id as typeof mode)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
              mode === item.id
                ? 'bg-[#6D28D9] text-white'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {mode === 'custom' && (
        <div className="mb-4 flex items-center justify-center gap-2">
          <label className="text-xs text-zinc-600">Minutes:</label>
          <input
            type="number"
            min={1}
            max={180}
            value={customMinutes}
            onChange={(e) => {
              const v = Math.max(1, Math.min(180, Number(e.target.value) || 1));
              setCustomMinutes(v);
              if (!running) setSecondsLeft(v * 60);
            }}
            className="w-20 rounded-lg border border-zinc-300 px-2.5 py-1 text-center text-sm font-mono tabular-nums"
          />
        </div>
      )}

      <p className="text-xs font-medium text-[#6D28D9] mb-2">
        {mode === 'short-break' || mode === 'long-break' ? 'Rest & Recovery' : `Focusing on ${subject}`}
      </p>

      <div className="text-6xl sm:text-7xl font-bold font-mono tabular-nums tracking-tight text-zinc-900 my-4">
        {mm}:{ss}
      </div>

      <div className="max-w-xs mx-auto mb-6">
        <label className="block text-[11px] text-zinc-500 mb-1">Subject / Course</label>
        <input
          type="text"
          maxLength={80}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-center"
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setRunning((r) => !r)}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors"
        >
          {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          {running ? 'Pause' : 'Start Focus'}
        </button>
        <button
          type="button"
          onClick={resetTimer}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          <RotateCcw className="w-4 h-4" />
          Reset
        </button>
        {mode !== 'short-break' && mode !== 'long-break' && secondsLeft < getModeMinutes(mode) * 60 && (
          <button
            type="button"
            onClick={handleLogNow}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-[#E9E1F2] bg-[#F5F0FF] text-sm font-medium text-[#4C1D95] hover:bg-[#EDE6FF]"
          >
            <Save className="w-4 h-4" />
            Save Session
          </button>
        )}
        <button
          type="button"
          onClick={() => setDistractionFree((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-50"
        >
          {distractionFree ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          {distractionFree ? 'Exit Fullscreen' : 'Focus Mode'}
        </button>
      </div>

      {savedMsg && (
        <p role="status" className="mt-5 text-xs text-emerald-800 font-medium">
          {savedMsg}
        </p>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Focus Mode & Study Timer</h2>
        <p className="text-sm text-zinc-600">
          Track uninterrupted study blocks linked directly to your subjects and analytics.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8">{timerCard}</div>

        <div className="lg:col-span-4 space-y-5">
          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <div className="flex items-center justify-between text-xs text-zinc-600 mb-2">
              <span className="font-semibold text-zinc-900">Daily Focus Target</span>
              <span className="font-mono tabular-nums">{formatMinutes(todayTotal)} / {dailyTargetHours}h</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-100 overflow-hidden mb-3">
              <div className="h-full bg-[#6D28D9] transition-all" style={{ width: `${targetPct}%` }} />
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500">Adjust target (hours)</span>
              <input
                type="number"
                min={1}
                max={12}
                value={dailyTargetHours}
                onChange={(e) => setDailyTargetHours(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
                className="w-16 rounded border border-zinc-300 px-2 py-1 text-center font-mono"
              />
            </div>
          </div>

          <div className="bg-white border border-zinc-200 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
              Recent Focus History
            </h3>
            {sessions.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">No completed sessions recorded yet.</p>
            ) : (
              <div className="divide-y divide-zinc-100 max-h-72 overflow-y-auto">
                {sessions.slice(0, 12).map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div className="min-w-0">
                      <p className="font-medium text-zinc-800 truncate">{s.subject}</p>
                      <p className="text-zinc-500">{s.completedAtDate} · {s.mode}</p>
                    </div>
                    <span className="font-mono tabular-nums font-medium text-[#4C1D95] shrink-0">
                      {s.durationMinutes}m
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
