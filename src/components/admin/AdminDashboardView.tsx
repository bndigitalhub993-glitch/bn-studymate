import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { Megaphone, Plus, Shield, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { CbtQuestion, ModerationReport, PlatformAnnouncement, QuestionSourceType } from '../../types/academic';
import { clampString } from '../../lib/studyAlgorithms';

export const AdminDashboardView: React.FC = () => {
  const { isAdmin, firebaseUser } = useAuth();
  const uid = firebaseUser?.uid || '';
  const [stats, setStats] = useState({ users: 0, groups: 0, questions: 0, openReports: 0 });
  const [questions, setQuestions] = useState<CbtQuestion[]>([]);
  const [reports, setReports] = useState<ModerationReport[]>([]);
  const [announcements, setAnnouncements] = useState<PlatformAnnouncement[]>([]);
  const [statusMsg, setStatusMsg] = useState('');

  // Question form
  const [qSubject, setQSubject] = useState('Use of English');
  const [qTopic, setQTopic] = useState('');
  const [qText, setQText] = useState('');
  const [qOpts, setQOpts] = useState(['', '', '', '']);
  const [qCorrect, setQCorrect] = useState(0);
  const [qExp, setQExp] = useState('');
  const [qSource, setQSource] = useState<QuestionSourceType>('original-practice');
  const [qYear, setQYear] = useState('');

  // Announcement form
  const [aTitle, setATitle] = useState('');
  const [aBody, setABody] = useState('');
  const [aAudience, setAAudience] = useState<'all' | 'jamb' | 'university'>('all');

  const loadAdmin = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [uCount, gCount, qCount, qSnap, rSnap, aSnap] = await Promise.all([
        getCountFromServer(collection(db, 'users')),
        getCountFromServer(collection(db, 'studyGroups')),
        getCountFromServer(collection(db, 'cbtQuestions')),
        getDocs(query(collection(db, 'cbtQuestions'), limit(30))),
        getDocs(query(collection(db, 'reports'), limit(30))),
        getDocs(query(collection(db, 'announcements'), limit(15))),
      ]);
      const rList = rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as ModerationReport));
      setStats({
        users: uCount.data().count,
        groups: gCount.data().count,
        questions: qCount.data().count,
        openReports: rList.filter((r) => r.status === 'open').length,
      });
      setQuestions(qSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as CbtQuestion)));
      setReports(rList);
      setAnnouncements(aSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as PlatformAnnouncement)));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin');
    }
  }, [isAdmin]);

  useEffect(() => {
    loadAdmin();
  }, [loadAdmin]);

  if (!isAdmin) {
    return (
      <div className="bg-white border border-red-200 rounded-xl p-8 text-center">
        <Shield className="w-8 h-8 text-red-600 mx-auto mb-2" />
        <h2 className="text-lg font-bold text-zinc-900">Administrator access required</h2>
        <p className="text-xs text-zinc-600 mt-1">Regular student accounts cannot access administrative tools.</p>
      </div>
    );
  }

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOpts = qOpts.map((o) => o.trim()).filter(Boolean);
    if (cleanedOpts.length < 2) {
      setStatusMsg('Provide at least 2 answer options.');
      return;
    }
    const id = makeSafeId('qst');
    try {
      await setDoc(doc(db, 'cbtQuestions', id), {
        subject: clampString(qSubject, 80),
        topic: clampString(qTopic || qSubject, 120),
        question: clampString(qText, 1200),
        options: cleanedOpts.slice(0, 5),
        correctIndex: Math.min(cleanedOpts.length - 1, Math.max(0, qCorrect)),
        explanation: clampString(qExp, 1500),
        sourceType: qSource,
        yearLabel: clampString(qYear, 40),
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
      setQText('');
      setQOpts(['', '', '', '']);
      setQExp('');
      setQTopic('');
      setStatusMsg('CBT question saved to bank.');
      await loadAdmin();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `cbtQuestions/${id}`);
    }
  };

  const handlePostAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    const id = makeSafeId('ann');
    try {
      await setDoc(doc(db, 'announcements', id), {
        title: clampString(aTitle, 140),
        body: clampString(aBody, 1200),
        audience: aAudience,
        authorId: uid,
        createdAt: serverTimestamp(),
      });
      setATitle('');
      setABody('');
      setStatusMsg('Announcement published.');
      await loadAdmin();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `announcements/${id}`);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Administrator Console</h2>
        <p className="text-sm text-zinc-600">Role-protected management for platform stats, CBT question banks, moderation, and announcements.</p>
      </div>

      {statusMsg && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-zinc-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-zinc-200">
        <div className="p-5">
          <p className="text-xs text-zinc-500">Registered Students</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{stats.users}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-500">Study Groups</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{stats.groups}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-500">CBT Bank Questions</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums">{stats.questions}</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-zinc-500">Open Reports</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#6D28D9]">{stats.openReports}</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upload CBT Question */}
        <form onSubmit={handleAddQuestion} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-[#6D28D9]" />
            Add CBT Question
          </h3>
          <div className="grid grid-cols-2 gap-2">
            <input type="text" required value={qSubject} onChange={(e) => setQSubject(e.target.value)} placeholder="Subject" className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs" />
            <input type="text" value={qTopic} onChange={(e) => setQTopic(e.target.value)} placeholder="Topic" className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs" />
            <select value={qSource} onChange={(e) => setQSource(e.target.value as QuestionSourceType)} className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs bg-white">
              <option value="original-practice">Original Practice</option>
              <option value="verified-past">Verified Past Question</option>
              <option value="ai-generated">AI-Generated Practice</option>
            </select>
            <input type="text" value={qYear} onChange={(e) => setQYear(e.target.value)} placeholder="Year label (optional)" className="rounded-lg border border-zinc-300 px-3 py-1.5 text-xs" />
          </div>
          <textarea required rows={2} value={qText} onChange={(e) => setQText(e.target.value)} placeholder="Question stem..." className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs" />
          <div className="grid grid-cols-2 gap-2">
            {qOpts.map((opt, idx) => (
              <input
                key={idx}
                type="text"
                required={idx < 2}
                value={opt}
                onChange={(e) => {
                  const next = [...qOpts];
                  next[idx] = e.target.value;
                  setQOpts(next);
                }}
                placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs"
              />
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <label>Correct option:</label>
            <select value={qCorrect} onChange={(e) => setQCorrect(Number(e.target.value))} className="rounded border border-zinc-300 px-2 py-1 bg-white">
              <option value={0}>A</option>
              <option value={1}>B</option>
              <option value={2}>C</option>
              <option value={3}>D</option>
            </select>
          </div>
          <textarea rows={2} value={qExp} onChange={(e) => setQExp(e.target.value)} placeholder="Answer explanation..." className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs" />
          <button type="submit" className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95]">
            Publish Question
          </button>
        </form>

        {/* Publish Announcement */}
        <form onSubmit={handlePostAnnouncement} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-3 h-fit">
          <h3 className="text-base font-semibold text-zinc-900 flex items-center gap-1.5">
            <Megaphone className="w-4 h-4 text-[#6D28D9]" />
            Platform Announcement
          </h3>
          <input type="text" required maxLength={140} value={aTitle} onChange={(e) => setATitle(e.target.value)} placeholder="Announcement title" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          <select value={aAudience} onChange={(e) => setAAudience(e.target.value as typeof aAudience)} className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs bg-white">
            <option value="all">All students</option>
            <option value="jamb">JAMB candidates only</option>
            <option value="university">University students only</option>
          </select>
          <textarea required rows={4} maxLength={1200} value={aBody} onChange={(e) => setABody(e.target.value)} placeholder="Message body..." className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          <button type="submit" className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95]">
            Broadcast Announcement
          </button>

          {announcements.length > 0 && (
            <div className="pt-3 border-t border-zinc-100 space-y-2">
              {announcements.map((a) => (
                <div key={a.id} className="flex items-center justify-between text-xs">
                  <span className="text-zinc-700 truncate">{a.title} ({a.audience})</span>
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteDoc(doc(db, 'announcements', a.id));
                      await loadAdmin();
                    }}
                    className="text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
      </div>

      {/* Reports Moderation */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-zinc-900 pb-3 border-b border-zinc-100">Moderation Reports</h3>
        {reports.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6">No reports pending.</p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {reports.map((r) => (
              <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-zinc-900">{r.targetType} · {r.targetId}</p>
                  <p className="text-zinc-600">{r.reason}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-zinc-500">{r.status}</span>
                  {r.status !== 'resolved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        await updateDoc(doc(db, 'reports', r.id), { status: 'resolved' });
                        await loadAdmin();
                      }}
                      className="px-3 py-1 rounded border border-[#E9E1F2] bg-[#F5F0FF] text-[#4C1D95] font-medium"
                    >
                      Mark Resolved
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Questions preview */}
      <div className="bg-white border border-zinc-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-zinc-900 pb-3 border-b border-zinc-100">
          CBT Question Bank ({questions.length} shown)
        </h3>
        {questions.length === 0 ? (
          <p className="text-xs text-zinc-500 py-6">No questions uploaded yet.</p>
        ) : (
          <div className="divide-y divide-zinc-100">
            {questions.map((q) => (
              <div key={q.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <p className="font-medium text-zinc-900">{q.question}</p>
                  <p className="text-zinc-500 mt-0.5">{q.subject} · {q.topic} · {q.sourceType}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await deleteDoc(doc(db, 'cbtQuestions', q.id));
                    await loadAdmin();
                  }}
                  className="p-1 text-zinc-400 hover:text-red-600 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
