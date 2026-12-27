import React, { useState } from 'react';
import { BookOpen, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { GRADING_SCALES } from '../../config/appConfig';
import { useAuth } from '../../contexts/AuthContext';
import { AcademicNote, AssignmentItem, UniversityCourse } from '../../types/academic';
import { calculateGPA, scoreToGrade } from '../../lib/studyAlgorithms';

interface UniversityViewProps {
  courses: UniversityCourse[];
  assignments: AssignmentItem[];
  notes: AcademicNote[];
  onAddCourse: (c: Omit<UniversityCourse, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateCourse: (id: string, patch: Partial<UniversityCourse>) => Promise<void>;
  onRemoveCourse: (id: string) => Promise<void>;
  onAddAssignment: (a: Omit<AssignmentItem, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateAssignment: (id: string, patch: Partial<AssignmentItem>) => Promise<void>;
  onRemoveAssignment: (id: string) => Promise<void>;
  onAddNote: (subject: string, title: string, content: string) => Promise<void>;
  onRemoveNote: (id: string) => Promise<void>;
}

export const UniversityView: React.FC<UniversityViewProps> = ({
  courses,
  assignments,
  notes,
  onAddCourse,
  onUpdateCourse,
  onRemoveCourse,
  onAddAssignment,
  onUpdateAssignment,
  onRemoveAssignment,
  onAddNote,
  onRemoveNote,
}) => {
  const { profile, saveProfileUpdate } = useAuth();
  const [tab, setTab] = useState<'courses' | 'assignments' | 'notes'>('courses');
  const scaleId = profile?.university?.gradingScaleId || GRADING_SCALES[0].id;
  const gpa = calculateGPA(courses, scaleId);

  // Course form
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [units, setUnits] = useState(3);
  const [caScore, setCaScore] = useState(0);
  const [examScore, setExamScore] = useState(0);
  const [examDate, setExamDate] = useState('');
  const [lectureSchedule, setLectureSchedule] = useState('');

  // Assignment form
  const [asgCourse, setAsgCourse] = useState('');
  const [asgTitle, setAsgTitle] = useState('');
  const [asgDue, setAsgDue] = useState('');
  const [asgPriority, setAsgPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Note form
  const [noteSubject, setNoteSubject] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');

  const handleScaleChange = async (nextScaleId: string) => {
    if (!profile?.university) return;
    await saveProfileUpdate({
      university: { ...profile.university, gradingScaleId: nextScaleId },
    });
  };

  const handleAddCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !title.trim()) return;
    const total = Math.min(100, Number(caScore) + Number(examScore));
    const { letter } = scoreToGrade(total, scaleId);
    await onAddCourse({
      code: code.trim().toUpperCase(),
      title: title.trim(),
      creditUnits: Number(units),
      semester: 'Current Semester',
      caScore: Number(caScore),
      examScore: Number(examScore),
      totalScore: total,
      gradeLetter: letter,
      examDate,
      lectureSchedule,
    });
    setCode('');
    setTitle('');
    setCaScore(0);
    setExamScore(0);
    setExamDate('');
    setLectureSchedule('');
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!asgTitle.trim() || !asgDue) return;
    await onAddAssignment({
      courseCode: asgCourse.trim().toUpperCase(),
      title: asgTitle.trim(),
      dueDate: asgDue,
      status: 'pending',
      priority: asgPriority,
      notes: '',
    });
    setAsgTitle('');
    setAsgCourse('');
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    await onAddNote(noteSubject || 'General', noteTitle, noteContent);
    setNoteTitle('');
    setNoteContent('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">Courses, GPA & Assignments</h2>
          <p className="text-sm text-zinc-600">
            {profile?.university?.institution || 'University'} · {profile?.university?.department || ''}
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-zinc-100 rounded-lg self-start">
          {[
            { id: 'courses', label: 'Courses & GPA' },
            { id: 'assignments', label: 'Assignments' },
            { id: 'notes', label: 'Academic Notes' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as typeof tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === t.id ? 'bg-white text-zinc-900 shadow-xs' : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* GPA Summary Strip */}
      <div className="bg-white border border-zinc-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <div>
            <p className="text-xs text-zinc-500">Calculated GPA</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-[#6D28D9]">
              {gpa.gpa.toFixed(2)} <span className="text-sm text-zinc-500 font-normal">/ {gpa.maxScale.toFixed(1)}</span>
            </p>
          </div>
          <div className="h-9 w-px bg-zinc-200" />
          <div>
            <p className="text-xs text-zinc-500">Total Units</p>
            <p className="text-xl font-bold font-mono tabular-nums text-zinc-900">{gpa.totalUnits}</p>
          </div>
          <div className="h-9 w-px bg-zinc-200 hidden sm:block" />
          <div className="hidden sm:block">
            <p className="text-xs text-zinc-500">Quality Points</p>
            <p className="text-xl font-bold font-mono tabular-nums text-zinc-900">{gpa.totalPoints}</p>
          </div>
        </div>

        <div className="sm:w-72">
          <label className="block text-[11px] font-medium text-zinc-500 mb-1">
            Institutional Grading Scale
          </label>
          <select
            value={scaleId}
            onChange={(e) => handleScaleChange(e.target.value)}
            className="w-full rounded-lg border border-zinc-300 px-3 py-1.5 text-xs bg-white"
          >
            {GRADING_SCALES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>

      {tab === 'courses' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl p-6 overflow-x-auto">
            <h3 className="text-base font-semibold text-zinc-900 pb-4 border-b border-zinc-100">
              Registered Courses & CA Tracker
            </h3>
            {courses.length === 0 ? (
              <div className="py-10 text-center">
                <GraduationCap className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                <p className="text-sm text-zinc-700 font-medium">No courses added yet</p>
                <p className="text-xs text-zinc-500 mt-1">
                  Enter your courses, credit units, and CA/exam scores to calculate your GPA accurately.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-xs min-w-[540px]">
                <thead>
                  <tr className="border-b border-zinc-200 text-zinc-500">
                    <th className="py-2.5 pr-3 font-medium">Course</th>
                    <th className="py-2.5 pr-3 font-medium">Units</th>
                    <th className="py-2.5 pr-3 font-medium">CA / Exam</th>
                    <th className="py-2.5 pr-3 font-medium">Total</th>
                    <th className="py-2.5 pr-3 font-medium">Grade</th>
                    <th className="py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {courses.map((c) => {
                    const liveGrade = scoreToGrade(c.totalScore, scaleId);
                    return (
                      <tr key={c.id}>
                        <td className="py-3 pr-3">
                          <p className="font-semibold text-zinc-900">{c.code}</p>
                          <p className="text-zinc-500">{c.title}{c.examDate ? ` · Exam ${c.examDate}` : ''}</p>
                        </td>
                        <td className="py-3 pr-3 font-mono tabular-nums">{c.creditUnits}</td>
                        <td className="py-3 pr-3 font-mono tabular-nums">
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={c.caScore}
                            onChange={(e) => {
                              const ca = Number(e.target.value) || 0;
                              const tot = Math.min(100, ca + c.examScore);
                              onUpdateCourse(c.id, { caScore: ca, totalScore: tot, gradeLetter: scoreToGrade(tot, scaleId).letter });
                            }}
                            className="w-12 rounded border border-zinc-200 px-1.5 py-0.5 text-center"
                            aria-label={`${c.code} CA score`}
                          />
                          {' / '}
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={c.examScore}
                            onChange={(e) => {
                              const ex = Number(e.target.value) || 0;
                              const tot = Math.min(100, c.caScore + ex);
                              onUpdateCourse(c.id, { examScore: ex, totalScore: tot, gradeLetter: scoreToGrade(tot, scaleId).letter });
                            }}
                            className="w-12 rounded border border-zinc-200 px-1.5 py-0.5 text-center"
                            aria-label={`${c.code} exam score`}
                          />
                        </td>
                        <td className="py-3 pr-3 font-mono tabular-nums font-medium">{c.totalScore}</td>
                        <td className="py-3 pr-3 font-mono font-semibold text-[#4C1D95]">
                          {liveGrade.letter} ({liveGrade.points}pt)
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onRemoveCourse(c.id)}
                            aria-label={`Remove ${c.code}`}
                            className="p-1 text-zinc-400 hover:text-red-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          <form onSubmit={handleAddCourse} className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 space-y-3 h-fit">
            <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#6D28D9]" />
              Add Course
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                maxLength={24}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="CSC 301"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-mono uppercase"
              />
              <input
                type="number"
                min={1}
                max={12}
                value={units}
                onChange={(e) => setUnits(Number(e.target.value))}
                placeholder="Units"
                className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs font-mono"
              />
            </div>
            <input
              type="text"
              required
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Course title (e.g. Data Structures)"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">CA Score</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={caScore}
                  onChange={(e) => setCaScore(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-500 mb-1">Exam Score</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={examScore}
                  onChange={(e) => setExamScore(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
            </div>
            <input
              type="date"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              maxLength={120}
              value={lectureSchedule}
              onChange={(e) => setLectureSchedule(e.target.value)}
              placeholder="Lecture time (e.g. Mon & Wed 10am)"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95]"
            >
              Add Course
            </button>
          </form>
        </div>
      )}

      {tab === 'assignments' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 bg-white border border-zinc-200 rounded-xl p-6">
            <h3 className="text-base font-semibold text-zinc-900 pb-4 border-b border-zinc-100">
              Assignment Deadlines
            </h3>
            {assignments.length === 0 ? (
              <p className="text-xs text-zinc-500 py-8 text-center">No assignments tracked yet.</p>
            ) : (
              <div className="divide-y divide-zinc-100">
                {assignments.map((a) => (
                  <div key={a.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className={`text-sm font-medium ${a.status === 'submitted' ? 'line-through text-zinc-400' : 'text-zinc-900'}`}>
                        {a.title}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {a.courseCode || 'General'} · Due {a.dueDate} · {a.priority} priority
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        value={a.status}
                        onChange={(e) => onUpdateAssignment(a.id, { status: e.target.value as AssignmentItem['status'] })}
                        className="rounded-lg border border-zinc-300 px-2 py-1 text-xs bg-white"
                      >
                        <option value="pending">Pending</option>
                        <option value="in-progress">In progress</option>
                        <option value="submitted">Submitted</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onRemoveAssignment(a.id)}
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

          <form onSubmit={handleAddAssignment} className="lg:col-span-4 bg-white border border-zinc-200 rounded-xl p-5 space-y-3 h-fit">
            <h3 className="text-sm font-semibold text-zinc-900">New Assignment</h3>
            <input
              type="text"
              maxLength={24}
              value={asgCourse}
              onChange={(e) => setAsgCourse(e.target.value)}
              placeholder="Course code (e.g. MTH 202)"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs uppercase font-mono"
            />
            <input
              type="text"
              required
              maxLength={160}
              value={asgTitle}
              onChange={(e) => setAsgTitle(e.target.value)}
              placeholder="Assignment title"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <input
              type="date"
              required
              value={asgDue}
              onChange={(e) => setAsgDue(e.target.value)}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
            />
            <select
              value={asgPriority}
              onChange={(e) => setAsgPriority(e.target.value as 'low' | 'medium' | 'high')}
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs bg-white"
            >
              <option value="high">High priority</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <button type="submit" className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95]">
              Save Assignment
            </button>
          </form>
        </div>
      )}

      {tab === 'notes' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-4">
            {notes.length === 0 ? (
              <div className="bg-white border border-zinc-200 rounded-xl p-10 text-center">
                <BookOpen className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                <p className="text-sm text-zinc-600">No academic notes saved yet.</p>
              </div>
            ) : (
              notes.map((n) => (
                <div key={n.id} className="bg-white border border-zinc-200 rounded-xl p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs text-[#6D28D9] font-medium">{n.subject}</p>
                      <h4 className="text-base font-semibold text-zinc-900">{n.title}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveNote(n.id)}
                      className="p-1 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm text-zinc-600 whitespace-pre-wrap leading-relaxed">{n.content}</p>
                </div>
              ))
            )}
          </div>

          <form onSubmit={handleAddNote} className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-5 space-y-3 h-fit">
            <h3 className="text-sm font-semibold text-zinc-900">Create Study Note</h3>
            <input
              type="text"
              maxLength={80}
              value={noteSubject}
              onChange={(e) => setNoteSubject(e.target.value)}
              placeholder="Course or subject"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-xs"
            />
            <input
              type="text"
              required
              maxLength={160}
              value={noteTitle}
              onChange={(e) => setNoteTitle(e.target.value)}
              placeholder="Note title"
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={8}
              maxLength={12000}
              value={noteContent}
              onChange={(e) => setNoteContent(e.target.value)}
              placeholder="Write your summary, formulas, or lecture highlights..."
              className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
            />
            <button type="submit" className="w-full rounded-lg bg-[#6D28D9] py-2 text-xs font-semibold text-white hover:bg-[#4C1D95]">
              Save Note
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
