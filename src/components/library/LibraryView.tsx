import React, { useCallback, useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { ExternalLink, Library, Plus, Trash2 } from 'lucide-react';
import { db, handleFirestoreError, makeSafeId, OperationType } from '../../lib/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { LearningResource } from '../../types/academic';
import { clampString, isSafeHttpUrl } from '../../lib/studyAlgorithms';

export const LibraryView: React.FC = () => {
  const { profile, firebaseUser, isAdmin } = useAuth();
  const uid = firebaseUser?.uid || '';
  const [resources, setResources] = useState<LearningResource[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'jamb' | 'university' | 'both'>('all');
  const [showAdd, setShowAdd] = useState(false);

  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [institution, setInstitution] = useState('');
  const [topic, setTopic] = useState('');
  const [format, setFormat] = useState('PDF Guide');
  const [category, setCategory] = useState<'jamb' | 'university' | 'both'>('both');
  const [externalUrl, setExternalUrl] = useState('');
  const [description, setDescription] = useState('');
  const [sourceAttribution, setSourceAttribution] = useState('');
  const [rightsConfirmed, setRightsConfirmed] = useState(false);
  const [error, setError] = useState('');

  const loadResources = useCallback(async () => {
    try {
      const q = query(collection(db, 'resources'), where('rightsConfirmed', '==', true), limit(50));
      const snap = await getDocs(q);
      setResources(snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) } as LearningResource)));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'resources');
    }
  }, []);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!rightsConfirmed) {
      setError('You must confirm you own or have permission to share this material.');
      return;
    }
    if (externalUrl && !isSafeHttpUrl(externalUrl)) {
      setError('Resource URL must start with https:// or http://.');
      return;
    }
    const id = makeSafeId('res');
    try {
      await setDoc(doc(db, 'resources', id), {
        title: clampString(title, 160),
        description: clampString(description, 800),
        category,
        subject: clampString(subject || 'General', 80),
        institution: clampString(institution, 140),
        topic: clampString(topic, 120),
        format: clampString(format, 32),
        externalUrl: clampString(externalUrl, 500),
        sourceAttribution: clampString(sourceAttribution, 200),
        rightsConfirmed: true,
        uploadedBy: uid,
        uploaderName: clampString(profile?.displayName || 'Student', 80),
        createdAt: serverTimestamp(),
      });
      setTitle('');
      setDescription('');
      setExternalUrl('');
      setSourceAttribution('');
      setRightsConfirmed(false);
      setShowAdd(false);
      await loadResources();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `resources/${id}`);
    }
  };

  const filtered = resources.filter((r) => {
    if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      r.subject.toLowerCase().includes(q) ||
      r.topic.toLowerCase().includes(q) ||
      r.institution.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Digital Resource Library</h2>
          <p className="text-sm text-zinc-600">
            Curated, copyright-respecting study guides, lecture links, and revision references.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold hover:bg-[#4C1D95] self-start"
        >
          <Plus className="w-4 h-4" />
          Share Authorized Resource
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleAdd} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-3">
          <h3 className="text-base font-semibold text-zinc-900">Add Learning Resource</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <input type="text" required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Resource title" className="rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
            <input type="text" required maxLength={80} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject or course code" className="rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
            <input type="text" maxLength={120} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (optional)" className="rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
            <input type="text" maxLength={140} value={institution} onChange={(e) => setInstitution(e.target.value)} placeholder="Institution (optional)" className="rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
            <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white">
              <option value="both">JAMB & University</option>
              <option value="jamb">JAMB/UTME</option>
              <option value="university">University</option>
            </select>
            <input type="text" maxLength={32} value={format} onChange={(e) => setFormat(e.target.value)} placeholder="Format (PDF, Slides, Video)" className="rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          </div>
          <input type="url" maxLength={500} value={externalUrl} onChange={(e) => setExternalUrl(e.target.value)} placeholder="https://... (Authorized link to document or course page)" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          <input type="text" maxLength={200} value={sourceAttribution} onChange={(e) => setSourceAttribution(e.target.value)} placeholder="Author / source attribution" className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          <textarea rows={2} maxLength={800} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Brief summary of what this resource covers..." className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
          <label className="flex items-start gap-2 text-xs text-zinc-700 cursor-pointer">
            <input type="checkbox" checked={rightsConfirmed} onChange={(e) => setRightsConfirmed(e.target.checked)} className="mt-0.5 accent-[#6D28D9]" />
            I confirm that I created this material or have permission to distribute it in compliance with copyright.
          </label>
          {error && <p className="text-xs text-red-700">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="px-4 py-2 rounded-lg border border-zinc-300 text-xs font-medium">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-xs font-semibold">Publish Resource</button>
          </div>
        </form>
      )}

      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, subject, topic, or institution..."
          className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
        />
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as typeof categoryFilter)}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
        >
          <option value="all">All categories</option>
          <option value="jamb">JAMB/UTME</option>
          <option value="university">University</option>
          <option value="both">General</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center">
          <Library className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
          <p className="text-sm font-medium text-zinc-700">No resources in the library yet</p>
          <p className="text-xs text-zinc-500 mt-1">Share authorized study guides, notes, or official syllabus links.</p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {filtered.map((r) => (
            <div key={r.id} className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs text-[#6D28D9] font-medium">
                  {r.subject} · {r.format} · {r.category}
                </p>
                <h3 className="text-base font-semibold text-zinc-900 mt-1">{r.title}</h3>
                {r.description && <p className="text-xs text-zinc-600 mt-1.5 leading-relaxed">{r.description}</p>}
                <p className="text-[11px] text-zinc-400 mt-2">
                  Shared by {r.uploaderName}{r.sourceAttribution ? ` · Source: ${r.sourceAttribution}` : ''}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-zinc-100">
                {r.externalUrl && isSafeHttpUrl(r.externalUrl) ? (
                  <a
                    href={r.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6D28D9] hover:text-[#4C1D95]"
                  >
                    Open Resource
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-zinc-400">Reference entry</span>
                )}
                {(r.uploadedBy === uid || isAdmin) && (
                  <button
                    type="button"
                    onClick={async () => {
                      await deleteDoc(doc(db, 'resources', r.id));
                      await loadResources();
                    }}
                    aria-label={`Remove ${r.title}`}
                    className="p-1 text-zinc-400 hover:text-red-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
