import React, { useState } from 'react';
import { BookOpen, Layers, Loader2, Send } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { APP_CONFIG } from '../../config/appConfig';

type AiMode = 'explain' | 'quiz' | 'flashcards' | 'revision-plan' | 'summarize' | 'strategy' | 'cbt-review';

interface Flashcard {
  front: string;
  back: string;
  hint?: string;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  topic: string;
}

interface RevisionDay {
  day: string;
  focus: string;
  durationMinutes: number;
  breakMinutes: number;
  tasks: string[];
}

export const AiAssistantView: React.FC = () => {
  const { profile, firebaseUser } = useAuth();
  const [mode, setMode] = useState<AiMode>('explain');
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [subject, setSubject] = useState('');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [textOutput, setTextOutput] = useState('');
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});
  const [quizData, setQuizData] = useState<{ title: string; disclaimer: string; questions: QuizQuestion[] } | null>(null);
  const [quizChoices, setQuizChoices] = useState<Record<number, number>>({});
  const [planData, setPlanData] = useState<{ planTitle: string; burnoutNote: string; days: RevisionDay[] } | null>(null);
  const [quotaInfo, setQuotaInfo] = useState<{ used: number; limit: number } | null>(null);

  const dailyLimit =
    profile?.plan === 'premium'
      ? APP_CONFIG.pricing.premium.aiDailyLimit
      : APP_CONFIG.pricing.free.aiDailyLimit;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setError('');
    setTextOutput('');
    setFlashcards([]);
    setQuizData(null);
    setPlanData(null);
    setQuizChoices({});
    setFlipped({});

    try {
      const res = await fetch('/api/ai/study-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          prompt: prompt.trim(),
          category: profile?.category === 'jamb' ? 'jamb' : 'university',
          level,
          subject: subject.trim() || undefined,
          userId: firebaseUser?.uid,
          plan: profile?.plan || 'free',
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        setError(payload?.error || 'AI request failed. Please try again.');
        return;
      }
      if (payload.quota) setQuotaInfo(payload.quota);

      if (mode === 'flashcards') {
        setFlashcards(Array.isArray(payload.data?.cards) ? payload.data.cards : []);
      } else if (mode === 'quiz') {
        setQuizData(payload.data || null);
      } else if (mode === 'revision-plan') {
        setPlanData(payload.data || null);
      } else {
        setTextOutput(payload.text || '');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">AI Study Assistant</h2>
          <p className="text-sm text-zinc-600">
            Tailored for {profile?.category === 'jamb' ? 'JAMB/UTME preparation' : 'university coursework'} · Always verify key formulas and policies against your official syllabus.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-zinc-500">
          Daily limit: {quotaInfo ? `${quotaInfo.used}/${quotaInfo.limit}` : `${dailyLimit} req/day`} ({profile?.plan === 'premium' ? 'Premium' : 'Free'})
        </span>
      </div>

      <form onSubmit={handleSubmit} className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'explain', label: 'Explain Concept' },
            { id: 'quiz', label: 'Practice Quiz' },
            { id: 'flashcards', label: 'Flashcards' },
            { id: 'revision-plan', label: 'Revision Plan' },
            { id: 'summarize', label: 'Summarize Notes' },
            { id: 'strategy', label: 'Study Strategy' },
            { id: 'cbt-review', label: 'Explain CBT Error' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id as AiMode)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                mode === m.id ? 'bg-[#6D28D9] text-white' : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Subject or course (optional)</label>
            <input
              type="text"
              maxLength={120}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder={profile?.category === 'jamb' ? 'e.g. Physics' : 'e.g. CSC 301'}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-700 mb-1">Explanation level</label>
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value as typeof level)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
            >
              <option value="beginner">Beginner (step-by-step basics)</option>
              <option value="intermediate">Intermediate (exam-ready depth)</option>
              <option value="advanced">Advanced (rigorous detail)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-zinc-700 mb-1">
            {mode === 'summarize' ? 'Paste your study notes below' : mode === 'cbt-review' ? 'Paste the question and why you picked your answer' : 'What would you like help learning?'}
          </label>
          <textarea
            required
            rows={4}
            maxLength={4000}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              mode === 'revision-plan'
                ? 'e.g. I have 3 hours a day for 5 days to revise Calculus integration, Electricity, and Essay writing.'
                : 'e.g. Explain Kirchhoff’s laws clearly with a worked example.'
            }
            className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
          />
        </div>

        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
            {error}
          </div>
        )}

        <div className="flex items-center justify-between gap-4">
          <p className="text-[11px] text-zinc-500">
            Ethical study tool: guides understanding and practice without fabricating official past papers or doing graded work for you.
          </p>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {loading ? 'Thinking...' : 'Ask Assistant'}
          </button>
        </div>
      </form>

      {/* Output Areas */}
      {textOutput && (
        <div className="bg-white border border-zinc-200 rounded-xl p-6">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#4C1D95] mb-3">
            <BookOpen className="w-4 h-4" />
            Study Explanation ({level})
          </div>
          <div className="text-sm text-zinc-800 whitespace-pre-wrap leading-relaxed">{textOutput}</div>
        </div>
      )}

      {flashcards.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
            <Layers className="w-4 h-4 text-[#6D28D9]" />
            Click any flashcard to flip
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {flashcards.map((card, i) => {
              const isBack = Boolean(flipped[i]);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setFlipped((prev) => ({ ...prev, [i]: !prev[i] }))}
                  className={`text-left min-h-[150px] p-5 rounded-xl border transition-colors ${
                    isBack ? 'bg-[#F5F0FF] border-[#E9E1F2]' : 'bg-white border-zinc-200 hover:border-[#A78BFA]'
                  }`}
                >
                  <p className="text-[11px] font-medium text-[#6D28D9] mb-2">
                    Card {i + 1} · {isBack ? 'Answer' : 'Prompt'}
                  </p>
                  <p className="text-sm font-medium text-zinc-900 leading-relaxed">
                    {isBack ? card.back : card.front}
                  </p>
                  {!isBack && card.hint && (
                    <p className="mt-2 text-xs text-zinc-500">Hint: {card.hint}</p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {quizData && (
        <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="text-base font-semibold text-zinc-900">{quizData.title}</h3>
            <p className="text-xs text-zinc-500 mt-0.5">AI-Generated Practice · {quizData.disclaimer}</p>
          </div>
          {quizData.questions.map((q, i) => {
            const chosen = quizChoices[i];
            return (
              <div key={i} className="pb-4 border-b border-zinc-100 last:border-b-0 space-y-2.5">
                <p className="text-sm font-medium text-zinc-900">
                  {i + 1}. {q.question}
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const picked = chosen !== undefined;
                    let cls = 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50';
                    if (picked) {
                      if (optIdx === q.correctIndex) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                      else if (chosen === optIdx) cls = 'border-red-400 bg-red-50 text-red-900';
                    }
                    return (
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => setQuizChoices((p) => ({ ...p, [i]: optIdx }))}
                        className={`text-left px-3 py-2 rounded-lg border text-xs ${cls}`}
                      >
                        <strong className="mr-1.5">{String.fromCharCode(65 + optIdx)}.</strong>
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {chosen !== undefined && (
                  <p className="text-xs text-zinc-600 bg-zinc-50 rounded-lg p-2.5">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {planData && (
        <div className="bg-white border border-zinc-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-zinc-900">{planData.planTitle}</h3>
            <p className="text-xs text-[#4C1D95] mt-0.5">{planData.burnoutNote}</p>
          </div>
          <div className="divide-y divide-zinc-100">
            {planData.days.map((d, i) => (
              <div key={i} className="py-3.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-zinc-900">{d.day} — {d.focus}</span>
                  <span className="text-xs font-mono tabular-nums text-zinc-500">
                    {d.durationMinutes}m study · {d.breakMinutes}m rest
                  </span>
                </div>
                <ul className="mt-1.5 text-xs text-zinc-600 list-disc list-inside space-y-1">
                  {d.tasks.map((t, j) => <li key={j}>{t}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
