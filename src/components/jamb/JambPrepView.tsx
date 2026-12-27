import React, { useEffect, useState } from 'react';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { CheckCircle2, Clock, Plus, Sparkles, Target, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { CbtAttempt, CbtQuestion, JambTopic } from '../../types/academic';
import { daysUntil, todayIsoDate } from '../../lib/studyAlgorithms';

interface JambPrepProps {
  topics: JambTopic[];
  attempts: CbtAttempt[];
  onAddTopic: (subject: string, topic: string) => Promise<void>;
  onUpdateTopic: (id: string, patch: Partial<JambTopic>) => Promise<void>;
  onRemoveTopic: (id: string) => Promise<void>;
  onSaveAttempt: (attempt: Omit<CbtAttempt, 'id' | 'ownerId' | 'createdAt'>) => Promise<void>;
}

const SOURCE_LABELS: Record<string, string> = {
  'verified-past': 'Verified Past Question',
  'original-practice': 'Original Practice Question',
  'ai-generated': 'AI-Generated Practice',
};

export const JambPrepView: React.FC<JambPrepProps> = ({
  topics,
  attempts,
  onAddTopic,
  onUpdateTopic,
  onRemoveTopic,
  onSaveAttempt,
}) => {
  const { profile, firebaseUser } = useAuth();
  const [tab, setTab] = useState<'overview' | 'cbt' | 'history'>('overview');
  const [bank, setBank] = useState<CbtQuestion[]>([]);
  const [newTopicSubj, setNewTopicSubj] = useState(profile?.jamb?.subjects?.[0] || 'Use of English');
  const [newTopicName, setNewTopicName] = useState('');

  // CBT Session State
  const [cbtSubject, setCbtSubject] = useState(profile?.jamb?.subjects?.[0] || 'Use of English');
  const [cbtMode, setCbtMode] = useState<'subject-practice' | 'mock-exam'>('subject-practice');
  const [activeQuestions, setActiveQuestions] = useState<CbtQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loadingAiQuiz, setLoadingAiQuiz] = useState(false);
  const [cbtMessage, setCbtMessage] = useState('');

  const subjects = profile?.jamb?.subjects?.length
    ? profile.jamb.subjects
    : ['Use of English', 'Mathematics', 'Physics', 'Chemistry'];

  const countdown = daysUntil(profile?.jamb?.examDate || '');

  useEffect(() => {
    const fetchBank = async () => {
      try {
        const q = query(
          collection(db, 'cbtQuestions'),
          where('sourceType', 'in', ['verified-past', 'original-practice', 'ai-generated']),
          limit(60)
        );
        const snap = await getDocs(q);
        setBank(snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as CbtQuestion)));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'cbtQuestions');
      }
    };
    fetchBank();
  }, []);

  useEffect(() => {
    if (activeQuestions.length === 0 || finished || secondsLeft <= 0) return;
    const t = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          handleSubmitCbt();
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeQuestions.length, finished, secondsLeft]);

  const handleAddTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim()) return;
    await onAddTopic(newTopicSubj, newTopicName.trim());
    setNewTopicName('');
  };

  const startBankSession = () => {
    setCbtMessage('');
    const pool =
      cbtMode === 'mock-exam'
        ? bank
        : bank.filter((q) => q.subject.toLowerCase() === cbtSubject.toLowerCase());
    if (pool.length === 0) {
      setCbtMessage(
        'No administrator-uploaded questions exist in the database for this selection yet. Generate an AI-labeled practice quiz below, or ask an admin to upload questions.'
      );
      return;
    }
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, cbtMode === 'mock-exam' ? 20 : 10);
    setActiveQuestions(shuffled);
    setAnswers({});
    setFinished(false);
    setStartedAt(Date.now());
    setSecondsLeft(shuffled.length * 60);
  };

  const startAiPracticeQuiz = async () => {
    setLoadingAiQuiz(true);
    setCbtMessage('');
    try {
      const res = await fetch('/api/ai/study-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'quiz',
          prompt: `Create 5 realistic JAMB/UTME-style practice questions for ${cbtSubject}. Clearly mark them as AI-generated practice.`,
          category: 'jamb',
          level: 'intermediate',
          subject: cbtSubject,
          userId: firebaseUser?.uid,
          plan: profile?.plan || 'free',
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setCbtMessage(payload?.error || 'Could not generate AI practice questions.');
        return;
      }
      const list = Array.isArray(payload?.data?.questions) ? payload.data.questions : [];
      if (list.length === 0) {
        setCbtMessage('No questions were returned. Please try again.');
        return;
      }
      const formatted: CbtQuestion[] = list.map((q: {
        question: string;
        options: string[];
        correctIndex: number;
        explanation: string;
        topic?: string;
      }, i: number) => ({
        id: `ai_${Date.now()}_${i}`,
        subject: cbtSubject,
        topic: q.topic || cbtSubject,
        question: q.question,
        options: (q.options || []).slice(0, 4),
        correctIndex: Number.isInteger(q.correctIndex) ? q.correctIndex : 0,
        explanation: q.explanation || '',
        sourceType: 'ai-generated',
        yearLabel: 'AI Practice',
        createdBy: 'ai',
      }));
      setActiveQuestions(formatted);
      setAnswers({});
      setFinished(false);
      setStartedAt(Date.now());
      setSecondsLeft(formatted.length * 60);
    } catch (err) {
      setCbtMessage(err instanceof Error ? err.message : 'Unable to reach AI service.');
    } finally {
      setLoadingAiQuiz(false);
    }
  };

  const handleSubmitCbt = async () => {
    if (finished || activeQuestions.length === 0) return;
    setFinished(true);
    let score = 0;
    const missedTopics = new Set<string>();
    activeQuestions.forEach((q, idx) => {
      if (answers[idx] === q.correctIndex) {
        score += 1;
      } else {
        missedTopics.add(q.topic || q.subject);
      }
    });
    const pct = Math.round((score / activeQuestions.length) * 100);
    const dur = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    await onSaveAttempt({
      subject: cbtMode === 'mock-exam' ? 'UTME Mock Mix' : cbtSubject,
      mode: cbtMode,
      score,
      totalQuestions: activeQuestions.length,
      percentage: pct,
      durationSeconds: dur,
      weakTopics: Array.from(missedTopics).slice(0, 10),
      date: todayIsoDate(),
    });
  };

  const weakTopicCounts = new Map<string, number>();
  attempts.forEach((a) => {
    (a.weakTopics || []).forEach((t) => {
      weakTopicCounts.set(t, (weakTopicCounts.get(t) || 0) + 1);
    });
  });
  const topWeakTopics = Array.from(weakTopicCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  const avgPct = attempts.length
    ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / attempts.length)
    : 0;
  const projectedScore = attempts.length ? Math.round((avgPct / 100) * 400) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">JAMB / UTME Preparation</h2>
          <p className="text-sm text-zinc-600">
            {profile?.jamb?.preferredInstitution || 'Target Institution'} · {profile?.jamb?.intendedCourse || 'Intended Course'}
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
          {[
            { id: 'overview', label: 'Syllabus Tracker' },
            { id: 'cbt', label: 'Timed CBT' },
            { id: 'history', label: 'Performance' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                tab === t.id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-zinc-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
        <div className="p-4">
          <p className="text-xs text-zinc-500">Countdown</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-zinc-900">
            {countdown !== null ? (countdown > 0 ? `${countdown} days` : 'Exam Day') : 'Not set'}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-zinc-500">Target Score</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-zinc-900">
            {profile?.jamb?.targetScore || 300} / 400
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-zinc-500">Practice Avg</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-zinc-900">
            {attempts.length ? `${avgPct}%` : '—'}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-zinc-500">Projected Score</p>
          <p className="mt-1 text-xl font-bold font-mono tabular-nums text-[#6D28D9]">
            {projectedScore !== null ? `${projectedScore} / 400` : 'Take CBT'}
          </p>
        </div>
      </div>

      {tab === 'overview' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-zinc-900 pb-4 border-b border-zinc-100">
              Topic-by-Topic Preparation Tracker
            </h3>
            {topics.length === 0 ? (
              <div className="py-10 text-center">
                <Target className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                <p className="text-sm text-zinc-700 font-medium">No syllabus topics added yet</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Add key topics for your 4 UTME subjects to track confidence and revision needs.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-zinc-100">
                {topics.map((t) => (
                  <div key={t.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-zinc-900">{t.topic}</p>
                      <p className="text-xs text-zinc-500">{t.subject} · Confidence {t.confidence}%</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={t.status}
                        onChange={(e) => {
                          const status = e.target.value as JambTopic['status'];
                          const conf =
                            status === 'mastered' ? 95 : status === 'in-progress' ? 55 : status === 'needs-review' ? 30 : 0;
                          onUpdateTopic(t.id, { status, confidence: conf });
                        }}
                        className="rounded-lg border border-zinc-300 px-2.5 py-1 text-xs bg-white"
                      >
                        <option value="not-started">Not started</option>
                        <option value="in-progress">In progress</option>
                        <option value="needs-review">Needs review</option>
                        <option value="mastered">Mastered</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onRemoveTopic(t.id)}
                        aria-label={`Remove ${t.topic}`}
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

          <form onSubmit={handleAddTopic} className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 space-y-3 h-fit">
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#6D28D9]" />
              Add Syllabus Topic
            </h3>
            <select
              value={newTopicSubj}
              onChange={(e) => setNewTopicSubj(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
            >
              {subjects.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <input
              type="text"
              required
              maxLength={160}
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
              placeholder="e.g. Projectile Motion, Organic Isomerism"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95]"
            >
              Add Topic
            </button>
          </form>
        </div>
      )}

      {tab === 'cbt' && (
        <div className="space-y-5">
          {activeQuestions.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">Start Timed CBT Practice</h3>
                <p className="text-xs text-zinc-500 mt-1">
                  Verified past questions, original practice questions, and AI-generated practice questions are always explicitly labeled.
                </p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Mode</label>
                  <select
                    value={cbtMode}
                    onChange={(e) => setCbtMode(e.target.value as typeof cbtMode)}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="subject-practice">Subject Practice (Timed)</option>
                    <option value="mock-exam">Mock Exam Mix</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-700 mb-1">Subject</label>
                  <select
                    value={cbtSubject}
                    onChange={(e) => setCbtSubject(e.target.value)}
                    disabled={cbtMode === 'mock-exam'}
                    className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white disabled:opacity-50"
                  >
                    {subjects.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              {cbtMessage && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {cbtMessage}
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={startBankSession}
                  className="px-5 py-2.5 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-900 hover:bg-zinc-50"
                >
                  Start from Question Bank ({bank.length})
                </button>
                <button
                  type="button"
                  disabled={loadingAiQuiz}
                  onClick={startAiPracticeQuiz}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#4C1D95] disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  {loadingAiQuiz ? 'Generating AI Practice...' : 'Generate AI Practice Quiz (5 Qs)'}
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                <div>
                  <h3 className="text-base font-semibold text-zinc-900">
                    {cbtMode === 'mock-exam' ? 'Mock Exam' : `${cbtSubject} Practice`}
                  </h3>
                  <p className="text-xs text-zinc-500">
                    {activeQuestions.length} questions · Always check source labels below
                  </p>
                </div>
                <div className="flex items-center gap-2 font-mono tabular-nums text-sm font-semibold text-[#6D28D9]">
                  <Clock className="w-4 h-4" />
                  {String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:
                  {String(secondsLeft % 60).padStart(2, '0')}
                </div>
              </div>

              <div className="space-y-6">
                {activeQuestions.map((q, idx) => {
                  const chosen = answers[idx];
                  const isCorrect = finished && chosen === q.correctIndex;
                  return (
                    <div key={q.id} className="pb-5 border-b border-zinc-100 last:border-b-0 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-xs text-zinc-500">
                        <span>Question {idx + 1} · {q.topic}</span>
                        <span>{SOURCE_LABELS[q.sourceType] || q.sourceType}{q.yearLabel ? ` (${q.yearLabel})` : ''}</span>
                      </div>
                      <p className="text-sm font-medium text-zinc-900">{q.question}</p>
                      <div className="grid sm:grid-cols-2 gap-2">
                        {q.options.map((opt, optIdx) => {
                          const selected = chosen === optIdx;
                          let style = 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50';
                          if (finished) {
                            if (optIdx === q.correctIndex) {
                              style = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                            } else if (selected && optIdx !== q.correctIndex) {
                              style = 'border-red-400 bg-red-50 text-red-900';
                            }
                          } else if (selected) {
                            style = 'border-[#6D28D9] bg-[#F5F0FF] text-[#4C1D95]';
                          }
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={finished}
                              onClick={() => setAnswers((prev) => ({ ...prev, [idx]: optIdx }))}
                              className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors ${style}`}
                            >
                              <strong className="mr-1.5">{String.fromCharCode(65 + optIdx)}.</strong>
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {finished && (
                        <div className="rounded-lg bg-zinc-50 border border-zinc-200 p-3 text-xs text-zinc-700">
                          <strong>{isCorrect ? 'Correct.' : 'Explanation:'}</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2">
                {finished ? (
                  <>
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
                      <CheckCircle2 className="w-4 h-4 text-[#6D28D9]" />
                      Attempt recorded in Performance history.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveQuestions([])}
                      className="px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#4C1D95]"
                    >
                      New Session
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setActiveQuestions([])}
                      className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSubmitCbt}
                      className="px-5 py-2.5 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#4C1D95]"
                    >
                      Submit & Mark
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'history' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-zinc-900 pb-4 border-b border-zinc-100">
              Recorded CBT Attempts
            </h3>
            {attempts.length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">No CBT attempts recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-zinc-200 text-xs text-zinc-500">
                      <th className="py-2.5 pr-4 font-medium">Date</th>
                      <th className="py-2.5 pr-4 font-medium">Subject</th>
                      <th className="py-2.5 pr-4 font-medium">Mode</th>
                      <th className="py-2.5 text-right font-medium">Score</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {attempts.map((a) => (
                      <tr key={a.id} className="text-xs">
                        <td className="py-3 pr-4 font-mono tabular-nums text-zinc-600">{a.date}</td>
                        <td className="py-3 pr-4 font-medium text-zinc-900">{a.subject}</td>
                        <td className="py-3 pr-4 text-zinc-500">{a.mode}</td>
                        <td className="py-3 text-right font-mono tabular-nums font-semibold text-[#4C1D95]">
                          {a.score}/{a.totalQuestions} ({Math.round(a.percentage)}%)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-6 h-fit">
            <h3 className="text-sm font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
              Weak Topics to Revise
            </h3>
            {topWeakTopics.length === 0 ? (
              <p className="text-xs text-zinc-500 py-4">Complete CBT sessions to identify recurring weak areas.</p>
            ) : (
              <ul className="divide-y divide-zinc-100">
                {topWeakTopics.map(([topic, count]) => (
                  <li key={topic} className="py-2.5 flex items-center justify-between text-xs">
                    <span className="text-zinc-800 font-medium">{topic}</span>
                    <span className="font-mono tabular-nums text-zinc-500">missed {count}×</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
