import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { BookOpen, Flag, Plus, Send, Users } from 'lucide-react';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { GroupChallenge, GroupMember, GroupMessage, StudyGroup } from '../../types/academic';
import { clampNumber, clampString } from '../../lib/studyAlgorithms';

export const StudyGroupsView: React.FC = () => {
  const { profile, firebaseUser } = useAuth();
  const uid = firebaseUser?.uid || '';
  const [groups, setGroups] = useState<StudyGroup[]>([]);
  const [selectedGroup, setSelectedGroup] = useState<StudyGroup | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [messages, setMessages] = useState<GroupMessage[]>([]);
  const [challenges, setChallenges] = useState<GroupChallenge[]>([]);
  const [isMember, setIsMember] = useState(false);
  const [search, setSearch] = useState('');
  const [statusMsg, setStatusMsg] = useState('');

  // Create group form
  const [showCreate, setShowCreate] = useState(false);
  const [gName, setGName] = useState('');
  const [gDesc, setGDesc] = useState('');
  const [gSubject, setGSubject] = useState('');
  const [gInst, setGInst] = useState('');
  const [gCategory, setGCategory] = useState<'jamb' | 'university' | 'both'>('both');
  const [gTarget, setGTarget] = useState(10);

  // Discussion & Challenge forms
  const [msgText, setMsgText] = useState('');
  const [chalTitle, setChalTitle] = useState('');
  const [chalDesc, setChalDesc] = useState('');
  const [chalEnd, setChalEnd] = useState('');

  const loadGroups = useCallback(async () => {
    try {
      const snap = await getDocs(
        query(
          collection(db, 'studyGroups'),
          where('category', 'in', ['jamb', 'university', 'both']),
          limit(30)
        )
      );
      setGroups(snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as StudyGroup)));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'studyGroups');
    }
  }, []);

  const loadGroupDetails = useCallback(
    async (group: StudyGroup) => {
      if (!uid) return;
      setSelectedGroup(group);
      try {
        const memDoc = await getDoc(doc(db, 'studyGroups', group.id, 'members', uid));
        const memberNow = memDoc.exists();
        setIsMember(memberNow);

        const memSnap = await getDocs(
          query(
            collection(db, 'studyGroups', group.id, 'members'),
            where('groupId', '==', group.id),
            limit(40)
          )
        );
        setMembers(memSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as GroupMember)));

        if (memberNow) {
          const [msgSnap, chSnap] = await Promise.all([
            getDocs(query(collection(db, 'studyGroups', group.id, 'messages'), limit(40))),
            getDocs(query(collection(db, 'studyGroups', group.id, 'challenges'), limit(20))),
          ]);
          setMessages(msgSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as GroupMessage)));
          setChallenges(chSnap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as GroupChallenge)));
        } else {
          setMessages([]);
          setChallenges([]);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `studyGroups/${group.id}`);
      }
    },
    [uid]
  );

  useEffect(() => {
    loadGroups();
  }, [loadGroups]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uid || !profile || !gName.trim()) return;
    const id = makeSafeId('grp');
    try {
      // Create group doc first, then owner member doc sequentially so rule get() sees ownerId
      const groupPayload = {
        name: clampString(gName, 100),
        description: clampString(gDesc, 600),
        category: gCategory,
        subject: clampString(gSubject || 'General Studies', 80),
        institution: clampString(gInst, 140),
        ownerId: uid,
        memberCount: 1,
        weeklyTargetHours: clampNumber(Number(gTarget), 1, 80),
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'studyGroups', id), groupPayload);
      await setDoc(doc(db, 'studyGroups', id, 'members', uid), {
        groupId: id,
        userId: uid,
        displayName: clampString(profile.displayName, 80),
        role: 'admin',
        hoursThisWeek: 0,
        joinedAt: serverTimestamp(),
      });
      setShowCreate(false);
      setGName('');
      setGDesc('');
      setGSubject('');
      setStatusMsg('Study group created successfully.');
      await loadGroups();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `studyGroups/${id}`);
    }
  };

  const handleJoin = async (group: StudyGroup) => {
    if (!uid || !profile) return;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'studyGroups', group.id, 'members', uid), {
        groupId: group.id,
        userId: uid,
        displayName: clampString(profile.displayName, 80),
        role: 'member',
        hoursThisWeek: 0,
        joinedAt: serverTimestamp(),
      });
      batch.update(doc(db, 'studyGroups', group.id), {
        memberCount: group.memberCount + 1,
      });
      await batch.commit();
      setStatusMsg(`Joined ${group.name}.`);
      const refreshed = { ...group, memberCount: group.memberCount + 1 };
      setGroups((prev) => prev.map((g) => (g.id === group.id ? refreshed : g)));
      await loadGroupDetails(refreshed);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `studyGroups/${group.id}`);
    }
  };

  const handleLeave = async (group: StudyGroup) => {
    if (!uid) return;
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'studyGroups', group.id, 'members', uid));
      batch.update(doc(db, 'studyGroups', group.id), {
        memberCount: Math.max(0, group.memberCount - 1),
      });
      await batch.commit();
      setStatusMsg(`Left ${group.name}.`);
      const refreshed = { ...group, memberCount: Math.max(0, group.memberCount - 1) };
      setGroups((prev) => prev.map((g) => (g.id === group.id ? refreshed : g)));
      await loadGroupDetails(refreshed);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `studyGroups/${group.id}`);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !uid || !profile || !msgText.trim()) return;
    const id = makeSafeId('msg');
    try {
      await setDoc(doc(db, 'studyGroups', selectedGroup.id, 'messages', id), {
        groupId: selectedGroup.id,
        authorId: uid,
        authorName: clampString(profile.displayName, 80),
        text: clampString(msgText, 1500),
        createdAt: serverTimestamp(),
      });
      setMsgText('');
      await loadGroupDetails(selectedGroup);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `studyGroups/${selectedGroup.id}/messages/${id}`);
    }
  };

  const handleAddChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGroup || !uid || !chalTitle.trim()) return;
    const id = makeSafeId('chl');
    try {
      await setDoc(doc(db, 'studyGroups', selectedGroup.id, 'challenges', id), {
        groupId: selectedGroup.id,
        title: clampString(chalTitle, 140),
        targetDescription: clampString(chalDesc || chalTitle, 400),
        endDate: chalEnd || new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
        completedByCount: 0,
        createdBy: uid,
        createdAt: serverTimestamp(),
      });
      setChalTitle('');
      setChalDesc('');
      await loadGroupDetails(selectedGroup);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `studyGroups/${selectedGroup.id}/challenges/${id}`);
    }
  };

  const handleReportGroup = async (groupId: string) => {
    if (!uid) return;
    const id = makeSafeId('rpt');
    try {
      await setDoc(doc(db, 'reports', id), {
        reporterId: uid,
        targetType: 'group',
        targetId: groupId,
        reason: 'Flagged by member for community guideline review.',
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setStatusMsg('Group flagged for administrator review.');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `reports/${id}`);
    }
  };

  const filtered = groups.filter((g) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      g.name.toLowerCase().includes(q) ||
      g.subject.toLowerCase().includes(q) ||
      g.institution.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Study Groups & Communities</h2>
          <p className="text-sm text-zinc-600">
            Join subject-focused groups, participate in weekly study challenges, and stay accountable together.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#4C1D95] self-start"
        >
          <Plus className="w-4 h-4" />
          Create Group
        </button>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs text-emerald-900">
          {statusMsg}
        </div>
      )}

      {showCreate && (
        <form onSubmit={handleCreateGroup} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <h3 className="text-base font-semibold text-zinc-900">Create a Study Group</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              maxLength={100}
              value={gName}
              onChange={(e) => setGName(e.target.value)}
              placeholder="Group name (e.g. UNILAG CSC 301 Accountability)"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              maxLength={80}
              value={gSubject}
              onChange={(e) => setGSubject(e.target.value)}
              placeholder="Subject or course"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <select
              value={gCategory}
              onChange={(e) => setGCategory(e.target.value as typeof gCategory)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
            >
              <option value="both">Open to JAMB & University</option>
              <option value="jamb">JAMB Candidates</option>
              <option value="university">University Students</option>
            </select>
            <input
              type="number"
              min={1}
              max={80}
              value={gTarget}
              onChange={(e) => setGTarget(Number(e.target.value))}
              placeholder="Weekly target hours"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono"
            />
          </div>
          <input
            type="text"
            maxLength={140}
            value={gInst}
            onChange={(e) => setGInst(e.target.value)}
            placeholder="Institution (optional)"
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            maxLength={600}
            value={gDesc}
            onChange={(e) => setGDesc(e.target.value)}
            placeholder="Group purpose, check-in rhythm, and community guidelines..."
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-medium">
              Cancel
            </button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold">
              Publish Group
            </button>
          </div>
        </form>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Group List */}
        <div className="lg:col-span-5 space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search groups by subject or institution..."
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
          />
          {filtered.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-8 text-center">
              <BookOpen className="w-7 h-7 text-zinc-300 mx-auto mb-2" />
              <p className="text-sm text-zinc-600">No study groups yet. Create the first one above.</p>
            </div>
          ) : (
            filtered.map((g) => (
              <button
                key={g.id}
                type="button"
                onClick={() => loadGroupDetails(g)}
                className={`w-full text-left rounded-xl border p-4 transition-colors ${
                  selectedGroup?.id === g.id
                    ? 'border-[#6D28D9] bg-[#F5F0FF]'
                    : 'border-zinc-200 bg-white hover:border-zinc-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-semibold text-zinc-900">{g.name}</h3>
                  <span className="text-xs font-mono tabular-nums text-zinc-500 shrink-0">
                    {g.memberCount} members
                  </span>
                </div>
                <p className="text-xs text-zinc-500 mt-1">
                  {g.subject} · {g.category} · {g.weeklyTargetHours}h/wk goal
                </p>
              </button>
            ))
          )}
        </div>

        {/* Group Detail Panel */}
        <div className="lg:col-span-7">
          {!selectedGroup ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center">
              <Users className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
              <p className="text-sm text-zinc-600">Select a study group to view details, challenges, and discussions.</p>
            </div>
          ) : (
            <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-zinc-100">
                <div>
                  <h3 className="text-lg font-bold text-zinc-900">{selectedGroup.name}</h3>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {selectedGroup.subject} · Target {selectedGroup.weeklyTargetHours}h/week
                  </p>
                  {selectedGroup.description && (
                    <p className="text-xs text-zinc-600 mt-2">{selectedGroup.description}</p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isMember ? (
                    <button
                      type="button"
                      onClick={() => handleLeave(selectedGroup)}
                      className="px-3 py-1.5 rounded-lg border border-zinc-300 text-xs font-medium text-zinc-700"
                    >
                      Leave
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleJoin(selectedGroup)}
                      className="px-3.5 py-1.5 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold"
                    >
                      Join Group
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleReportGroup(selectedGroup.id)}
                    title="Report group"
                    className="p-1.5 text-zinc-400 hover:text-red-600"
                  >
                    <Flag className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-zinc-900 mb-2">Members ({members.length})</h4>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600">
                  {members.map((m) => (
                    <span key={m.id}>
                      {m.displayName} ({m.role})
                    </span>
                  ))}
                </div>
              </div>

              {isMember && (
                <>
                  <div className="pt-3 border-t border-zinc-100 space-y-3">
                    <h4 className="text-xs font-semibold text-zinc-900">Weekly Group Challenges</h4>
                    {challenges.map((c) => (
                      <div key={c.id} className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-zinc-900">{c.title}</p>
                          <p className="text-zinc-500">Ends {c.endDate} · Completed by {c.completedByCount}</p>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await updateDoc(doc(db, 'studyGroups', selectedGroup.id, 'challenges', c.id), {
                              completedByCount: c.completedByCount + 1,
                            });
                            await loadGroupDetails(selectedGroup);
                          }}
                          className="px-2.5 py-1 rounded bg-[#6D28D9] text-white font-medium"
                        >
                          Mark Done
                        </button>
                      </div>
                    ))}
                    <form onSubmit={handleAddChallenge} className="grid sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        maxLength={140}
                        value={chalTitle}
                        onChange={(e) => setChalTitle(e.target.value)}
                        placeholder="New challenge title"
                        className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="date"
                        value={chalEnd}
                        onChange={(e) => setChalEnd(e.target.value)}
                        className="rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs"
                      />
                      <button type="submit" className="rounded-lg border border-[#E9E1F2] bg-[#F5F0FF] text-[#4C1D95] text-xs font-medium py-1.5">
                        Add Challenge
                      </button>
                    </form>
                  </div>

                  <div className="pt-3 border-t border-zinc-100 space-y-3">
                    <h4 className="text-xs font-semibold text-zinc-900">Group Discussion</h4>
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {messages.length === 0 ? (
                        <p className="text-xs text-zinc-500">Start a respectful academic discussion below.</p>
                      ) : (
                        messages.map((m) => (
                          <div key={m.id} className="rounded-lg bg-zinc-50 border border-zinc-100 px-3 py-2 flex items-start justify-between gap-2 text-xs">
                            <div>
                              <span className="font-semibold text-zinc-900">{m.authorName}: </span>
                              <span className="text-zinc-700">{m.text}</span>
                            </div>
                            {(m.authorId === uid || selectedGroup.ownerId === uid) && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteDoc(doc(db, 'studyGroups', selectedGroup.id, 'messages', m.id));
                                  await loadGroupDetails(selectedGroup);
                                }}
                                className="text-[11px] text-zinc-400 hover:text-red-600 shrink-0"
                              >
                                Delete
                              </button>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                    <form onSubmit={handleSendMessage} className="flex gap-2">
                      <input
                        type="text"
                        maxLength={1500}
                        value={msgText}
                        onChange={(e) => setMsgText(e.target.value)}
                        placeholder="Share progress, study tips, or questions..."
                        className="flex-1 rounded-lg border border-zinc-300 px-3 py-2 text-xs"
                      />
                      <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold">
                        <Send className="w-3.5 h-3.5" />
                        Post
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
