import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  doc,
} from 'firebase/firestore';
import { Flag, Search, Send, ShieldBan, UserCheck, UserPlus, Users, XCircle } from 'lucide-react';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { Partnership, PublicProfile } from '../../types/academic';
import { clampString } from '../../lib/studyAlgorithms';

export const PartnersView: React.FC = () => {
  const { profile, firebaseUser } = useAuth();
  const uid = firebaseUser?.uid || '';
  const [tab, setTab] = useState<'discover' | 'connections'>('discover');
  const [directory, setDirectory] = useState<PublicProfile[]>([]);
  const [partnerships, setPartnerships] = useState<Partnership[]>([]);
  const [blockedIds, setBlockedIds] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'jamb' | 'university'>('all');
  const [sharedGoalDraft, setSharedGoalDraft] = useState('');
  const [encouragementDraft, setEncouragementDraft] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  const [reportTarget, setReportTarget] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');

  const loadData = useCallback(async () => {
    if (!uid) return;
    try {
      const [dirSnap, partSnap, blockSnap] = await Promise.all([
        getDocs(query(collection(db, 'publicProfiles'), where('discoverable', '==', true), limit(40))),
        getDocs(query(collection(db, 'partnerships'), where('memberIds', 'array-contains', uid), limit(30))),
        getDocs(query(collection(db, 'blocks'), where('ownerId', '==', uid), limit(50))),
      ]);
      setDirectory(dirSnap.docs.map((d) => d.data() as PublicProfile).filter((p) => p.uid !== uid));
      setPartnerships(partSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as Partnership)));
      setBlockedIds(new Set(blockSnap.docs.map((d) => String(d.data().blockedUserId))));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'partnerships');
    }
  }, [uid]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const sendRequest = async (target: PublicProfile) => {
    if (!profile || !uid) return;
    const exists = partnerships.some(
      (p) => p.memberIds.includes(target.uid) && (p.status === 'pending' || p.status === 'accepted')
    );
    if (exists) {
      setMessage('A request or partnership already exists with this student.');
      return;
    }
    const id = makeSafeId('prt');
    const goal = clampString(sharedGoalDraft || 'Complete daily check-ins 5 days a week', 300);
    try {
      await setDoc(doc(db, 'partnerships', id), {
        requesterId: uid,
        recipientId: target.uid,
        requesterName: clampString(profile.displayName, 80),
        recipientName: clampString(target.displayName, 80),
        category: profile.category === 'jamb' ? 'jamb' : 'university',
        sharedGoal: goal,
        status: 'pending',
        lastEncouragement: '',
        lastCheckinNote: '',
        memberIds: [uid, target.uid],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setMessage(`Partnership request sent to ${target.displayName}.`);
      setSharedGoalDraft('');
      await loadData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `partnerships/${id}`);
    }
  };

  const updateStatus = async (p: Partnership, status: 'accepted' | 'rejected' | 'ended') => {
    try {
      await updateDoc(doc(db, 'partnerships', p.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setMessage(`Partnership updated to ${status}.`);
      await loadData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `partnerships/${p.id}`);
    }
  };

  const sendEncouragement = async (p: Partnership) => {
    const text = encouragementDraft[p.id]?.trim();
    if (!text) return;
    try {
      await updateDoc(doc(db, 'partnerships', p.id), {
        lastEncouragement: clampString(`${profile?.displayName}: ${text}`, 400),
        updatedAt: serverTimestamp(),
      });
      setEncouragementDraft((prev) => ({ ...prev, [p.id]: '' }));
      setMessage('Encouragement shared with your partner.');
      await loadData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `partnerships/${p.id}`);
    }
  };

  const handleBlock = async (blockedUid: string) => {
    if (!uid) return;
    const id = makeSafeId('blk');
    try {
      await setDoc(doc(db, 'blocks', id), {
        ownerId: uid,
        blockedUserId: blockedUid,
        createdAt: serverTimestamp(),
      });
      setMessage('User blocked and hidden from discovery.');
      await loadData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `blocks/${id}`);
    }
  };

  const submitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !reportTarget || reportReason.trim().length < 4) return;
    const id = makeSafeId('rpt');
    try {
      await setDoc(doc(db, 'reports', id), {
        reporterId: uid,
        targetType: 'user',
        targetId: reportTarget,
        reason: clampString(reportReason, 800),
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setReportTarget(null);
      setReportReason('');
      setMessage('Report submitted for administrator review.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${id}`);
    }
  };

  const filteredDir = directory.filter((p) => {
    if (blockedIds.has(p.uid)) return false;
    if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      p.displayName.toLowerCase().includes(q) ||
      p.institution.toLowerCase().includes(q) ||
      p.courseOfStudy.toLowerCase().includes(q) ||
      p.studyInterests.some((i) => i.toLowerCase().includes(q))
    );
  });

  const activeOrPending = partnerships.filter((p) => p.status === 'accepted' || p.status === 'pending');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Accountability Partners</h2>
          <p className="text-sm text-zinc-600">
            Strictly academic partnerships. Private study reports and emails are never exposed without consent.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('discover')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              tab === 'discover' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
            }`}
          >
            Find Partners
          </button>
          <button
            type="button"
            onClick={() => setTab('connections')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${
              tab === 'connections' ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600'
            }`}
          >
            My Partners ({activeOrPending.length})
          </button>
        </div>
      </div>

      {message && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          {message}
        </div>
      )}

      {tab === 'discover' ? (
        <div className="space-y-4">
          <div className="bg-white border border-zinc-200 rounded-xl p-4 grid sm:grid-cols-12 gap-3">
            <div className="sm:col-span-5 relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by institution, course, or subject..."
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-300 text-xs"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
                className="w-full py-2 px-3 rounded-lg border border-zinc-300 text-xs bg-white"
              >
                <option value="all">All categories</option>
                <option value="jamb">JAMB Candidates</option>
                <option value="university">University Students</option>
              </select>
            </div>
            <div className="sm:col-span-4">
              <input
                type="text"
                maxLength={200}
                value={sharedGoalDraft}
                onChange={(e) => setSharedGoalDraft(e.target.value)}
                placeholder="Proposed shared goal (optional)"
                className="w-full py-2 px-3 rounded-lg border border-zinc-300 text-xs"
              />
            </div>
          </div>

          {filteredDir.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center">
              <Users className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
              <p className="text-sm font-medium text-zinc-700">No matching study partners found yet</p>
              <p className="text-xs text-zinc-500 mt-1">
                Only students who opt into partner discovery appear here. Check Settings to manage your visibility.
              </p>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {filteredDir.map((p) => (
                <div key={p.uid} className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-zinc-900">{p.displayName}</h3>
                        <p className="text-xs text-zinc-500 mt-0.5">
                          {p.category === 'jamb' ? 'JAMB Candidate' : 'University Student'} · {p.examYearOrLevel || 'Active'}
                        </p>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-[#4C1D95]">
                        {p.streakDays}d streak
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-zinc-700">
                      {p.institution || 'Institution not specified'} · {p.courseOfStudy || 'General'}
                    </p>
                    {p.studyInterests.length > 0 && (
                      <p className="mt-1.5 text-xs text-zinc-500">
                        Focus: {p.studyInterests.slice(0, 4).join(' · ')}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-100">
                    <button
                      type="button"
                      onClick={() => sendRequest(p)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-medium hover:bg-[#4C1D95]"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Send Request
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleBlock(p.uid)}
                        title="Block user"
                        className="p-1.5 text-zinc-400 hover:text-zinc-800 rounded"
                      >
                        <ShieldBan className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setReportTarget(p.uid)}
                        title="Report user"
                        className="p-1.5 text-zinc-400 hover:text-red-600 rounded"
                      >
                        <Flag className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {partnerships.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center">
              <p className="text-sm text-zinc-600">You have no partnership requests or active study partners yet.</p>
            </div>
          ) : (
            partnerships.map((p) => {
              const partnerName = p.requesterId === uid ? p.recipientName : p.requesterName;
              const isIncomingPending = p.status === 'pending' && p.recipientId === uid;
              return (
                <div key={p.id} className="bg-white border border-zinc-200 rounded-xl p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-zinc-900">{partnerName}</h3>
                      <p className="text-xs text-zinc-500">
                        Status: {p.status} · Shared goal: {p.sharedGoal}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {isIncomingPending && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateStatus(p, 'accepted')}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-medium"
                          >
                            <UserCheck className="w-3.5 h-3.5" />
                            Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(p, 'rejected')}
                            className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-700"
                          >
                            Decline
                          </button>
                        </>
                      )}
                      {(p.status === 'accepted' || (p.status === 'pending' && p.requesterId === uid)) && (
                        <button
                          type="button"
                          onClick={() => updateStatus(p, 'ended')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-200 text-xs text-zinc-600 hover:text-red-700"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          End
                        </button>
                      )}
                    </div>
                  </div>

                  {p.lastEncouragement && (
                    <p className="text-xs text-zinc-700 bg-[#F5F0FF] border border-[#EDE6FF] rounded-lg px-3 py-2">
                      {p.lastEncouragement}
                    </p>
                  )}

                  {p.status === 'accepted' && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={300}
                        value={encouragementDraft[p.id] || ''}
                        onChange={(e) => setEncouragementDraft((prev) => ({ ...prev, [p.id]: e.target.value }))}
                        placeholder="Send a quick academic check-in or encouragement..."
                        className="flex-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => sendEncouragement(p)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-medium"
                      >
                        <Send className="w-3.5 h-3.5" />
                        Send
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {reportTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/40 p-4">
          <form onSubmit={submitReport} className="w-full max-w-md bg-white rounded-xl border border-zinc-200 p-6 space-y-4">
            <h3 className="text-base font-semibold text-zinc-900">Report User</h3>
            <p className="text-xs text-zinc-600">Describe the safety or community guideline concern for admin review.</p>
            <textarea
              required
              minLength={4}
              maxLength={800}
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700"
              >
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
