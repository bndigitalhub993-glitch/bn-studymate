import React, { useState } from 'react';
import { CheckCircle2, HeartHandshake, History } from 'lucide-react';
import { DailyCheckin } from '../../types/academic';
import { todayIsoDate } from '../../lib/studyAlgorithms';

interface DailyCheckinProps {
  checkins: DailyCheckin[];
  onSubmitCheckin: (item: Omit<DailyCheckin, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
}

export const DailyCheckinView: React.FC<DailyCheckinProps> = ({ checkins, onSubmitCheckin }) => {
  const [date, setDate] = useState(todayIsoDate());
  const [plannedWork, setPlannedWork] = useState('');
  const [completedWork, setCompletedWork] = useState('');
  const [hoursStudied, setHoursStudied] = useState(2);
  const [goalsAchieved, setGoalsAchieved] = useState('');
  const [blockers, setBlockers] = useState('');
  const [tomorrowPlan, setTomorrowPlan] = useState('');
  const [completionRate, setCompletionRate] = useState(75);
  const [recoveryNote, setRecoveryNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  const recoveryMode = completionRate < 50;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setStatus('');
    try {
      await onSubmitCheckin({
        date,
        plannedWork,
        completedWork,
        hoursStudied: Number(hoursStudied),
        goalsAchieved,
        blockers,
        tomorrowPlan,
        completionRate: Number(completionRate),
        recoveryMode,
        recoveryNote: recoveryMode
          ? recoveryNote || 'Tomorrow starts small: one focused 25-minute block on the top priority.'
          : '',
      });
      setPlannedWork('');
      setCompletedWork('');
      setGoalsAchieved('');
      setBlockers('');
      setTomorrowPlan('');
      setRecoveryNote('');
      setStatus(
        recoveryMode
          ? 'Check-in saved. Recovery mode is active — restart tomorrow with one realistic priority block.'
          : 'Daily accountability check-in recorded and streak updated.'
      );
    } finally {
      setBusy(false);
    }
  };

  const weeklyAvg = checkins.length
    ? Math.round(
        checkins.slice(0, 7).reduce((acc, c) => acc + c.completionRate, 0) / Math.min(7, checkins.length)
      )
    : 0;
  const monthlyAvg = checkins.length
    ? Math.round(
        checkins.slice(0, 30).reduce((acc, c) => acc + c.completionRate, 0) / Math.min(30, checkins.length)
      )
    : 0;
  const totalHours = checkins.reduce((acc, c) => acc + c.hoursStudied, 0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Daily Accountability Check-In</h2>
        <p className="text-sm text-zinc-600">
          Honest reflection builds discipline faster than perfectionism. Missed goals trigger a calm restart plan.
        </p>
      </div>

      {/* Consistency summary */}
      <div className="grid grid-cols-3 border border-zinc-200 rounded-xl bg-white divide-x divide-zinc-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-zinc-500">Weekly Consistency</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-zinc-900">{weeklyAvg}%</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-zinc-500">Monthly Consistency</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-zinc-900">{monthlyAvg}%</p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-zinc-500">Total Logged Hours</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-zinc-900">{totalHours.toFixed(1)}h</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="chk-date" className="block text-xs font-medium text-zinc-700 mb-1">Report date</label>
              <input
                id="chk-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label htmlFor="chk-hrs" className="block text-xs font-medium text-zinc-700 mb-1">Hours studied</label>
              <input
                id="chk-hrs"
                type="number"
                step="0.5"
                min={0}
                max={24}
                value={hoursStudied}
                onChange={(e) => setHoursStudied(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label htmlFor="chk-rate" className="block text-xs font-medium text-zinc-700 mb-1">
                Completion: {completionRate}%
              </label>
              <input
                id="chk-rate"
                type="range"
                min={0}
                max={100}
                step={5}
                value={completionRate}
                onChange={(e) => setCompletionRate(Number(e.target.value))}
                className="w-full accent-[#6D28D9] mt-2"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">1. What did you plan to study?</label>
            <textarea
              required
              rows={2}
              maxLength={1200}
              value={plannedWork}
              onChange={(e) => setPlannedWork(e.target.value)}
              placeholder="List the subjects, topics, or tasks you planned for today."
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">2. What did you actually complete?</label>
            <textarea
              required
              rows={2}
              maxLength={1200}
              value={completedWork}
              onChange={(e) => setCompletedWork(e.target.value)}
              placeholder="Be honest about what was truly finished."
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">3. Which goals did you achieve?</label>
            <input
              type="text"
              maxLength={800}
              value={goalsAchieved}
              onChange={(e) => setGoalsAchieved(e.target.value)}
              placeholder="e.g. Finished 20 Use of English comprehension questions"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">4. What prevented you from completing unfinished tasks?</label>
            <input
              type="text"
              maxLength={800}
              value={blockers}
              onChange={(e) => setBlockers(e.target.value)}
              placeholder="e.g. Power outage, phone distraction, fatigue"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">5. What will you improve tomorrow?</label>
            <input
              type="text"
              maxLength={800}
              value={tomorrowPlan}
              onChange={(e) => setTomorrowPlan(e.target.value)}
              placeholder="e.g. Put phone in another room for morning study block"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>

          {recoveryMode && (
            <div className="rounded-xl border border-[#E9E1F2] bg-[#F5F0FF] p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#4C1D95]">
                <HeartHandshake className="w-4 h-4" />
                Missed-Goal Recovery Plan Active
              </div>
              <p className="text-xs text-zinc-600">
                One tough day does not undo your progress. Choose one realistic minimum win for tomorrow to rebuild rhythm safely.
              </p>
              <input
                type="text"
                maxLength={800}
                value={recoveryNote}
                onChange={(e) => setRecoveryNote(e.target.value)}
                placeholder="e.g. Restart with 25 min Mathematics review at 7:00 AM"
                className="w-full rounded-lg border border-[#E9E1F2] bg-white px-3 py-2 text-xs"
              />
            </div>
          )}

          {status && (
            <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
              {status}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-lg bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#4C1D95] transition-colors disabled:opacity-60"
          >
            {busy ? 'Submitting...' : 'Submit Daily Check-In'}
          </button>
        </form>

        {/* Check-in History */}
        <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6">
          <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-2 pb-4 border-b border-zinc-100">
            <History className="w-4 h-4 text-[#6D28D9]" />
            Previous Reports
          </h3>
          {checkins.length === 0 ? (
            <div className="py-10 text-center">
              <CheckCircle2 className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
              <p className="text-sm text-zinc-600">No reports submitted yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-100 max-h-[540px] overflow-y-auto">
              {checkins.map((c) => (
                <div key={c.id} className="py-4 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono tabular-nums font-semibold text-zinc-900">{c.date}</span>
                    <span className="text-zinc-500 font-mono tabular-nums">
                      {c.completionRate}% · {c.hoursStudied}h{c.recoveryMode ? ' · Recovery' : ''}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-700">
                    <strong>Completed:</strong> {c.completedWork}
                  </p>
                  {c.blockers && (
                    <p className="text-xs text-zinc-500">
                      <strong>Blockers:</strong> {c.blockers}
                    </p>
                  )}
                  {c.tomorrowPlan && (
                    <p className="text-xs text-[#4C1D95]">
                      <strong>Tomorrow:</strong> {c.tomorrowPlan}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
