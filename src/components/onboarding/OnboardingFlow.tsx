import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Check, GraduationCap, Target } from 'lucide-react';
import {
  ACADEMIC_LEVELS,
  APP_CONFIG,
  GRADING_SCALES,
  JAMB_SUBJECTS,
  NIGERIAN_UNIVERSITIES,
} from '../../config/appConfig';
import { useAuth } from '../../contexts/AuthContext';
import { BrandLogo } from '../common/BrandLogo';
import { AcademicCategory } from '../../types/academic';
import { clampNumber, clampString } from '../../lib/studyAlgorithms';

export const OnboardingFlow: React.FC = () => {
  const { profile, saveProfileUpdate, logout } = useAuth();
  const [step, setStep] = useState<1 | 2>(1);
  const [category, setCategory] = useState<AcademicCategory>(
    (profile?.category === 'jamb' || profile?.category === 'university') ? profile.category : 'jamb'
  );
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // JAMB fields
  const currentYear = new Date().getFullYear();
  const [examYear, setExamYear] = useState(profile?.jamb?.examYear || currentYear + 1);
  const [examDate, setExamDate] = useState(profile?.jamb?.examDate || `${currentYear + 1}-04-18`);
  const [preferredInstitution, setPreferredInstitution] = useState(
    profile?.jamb?.preferredInstitution || NIGERIAN_UNIVERSITIES[0]
  );
  const [intendedCourse, setIntendedCourse] = useState(profile?.jamb?.intendedCourse || '');
  const [jambSubjects, setJambSubjects] = useState<string[]>(
    profile?.jamb?.subjects?.length ? profile.jamb.subjects : ['Use of English', 'Mathematics', 'Physics', 'Chemistry']
  );
  const [targetScore, setTargetScore] = useState(profile?.jamb?.targetScore || 300);
  const [jambHours, setJambHours] = useState(profile?.jamb?.availableHoursPerDay || 3);
  const [preferredPeriods, setPreferredPeriods] = useState<string[]>(
    profile?.jamb?.preferredPeriods?.length ? profile.jamb.preferredPeriods : ['Morning', 'Evening']
  );
  const [prepLevel, setPrepLevel] = useState<'starting' | 'intermediate' | 'intensive'>(
    profile?.jamb?.preparationLevel || 'intermediate'
  );

  // University fields
  const [institution, setInstitution] = useState(profile?.university?.institution || NIGERIAN_UNIVERSITIES[0]);
  const [faculty, setFaculty] = useState(profile?.university?.faculty || '');
  const [department, setDepartment] = useState(profile?.university?.department || '');
  const [courseOfStudy, setCourseOfStudy] = useState(profile?.university?.courseOfStudy || '');
  const [academicLevel, setAcademicLevel] = useState(profile?.university?.academicLevel || ACADEMIC_LEVELS[0]);
  const [academicSession, setAcademicSession] = useState(
    profile?.university?.academicSession || `${currentYear}/${currentYear + 1}`
  );
  const [uniHours, setUniHours] = useState(profile?.university?.availableHoursPerDay || 3);
  const [academicGoals, setAcademicGoals] = useState(profile?.university?.academicGoals || '');
  const [gradingScaleId, setGradingScaleId] = useState(profile?.university?.gradingScaleId || GRADING_SCALES[0].id);

  const toggleSubject = (subj: string) => {
    setJambSubjects((prev) => {
      if (prev.includes(subj)) return prev.filter((s) => s !== subj);
      if (prev.length >= 4) return prev;
      return [...prev, subj];
    });
  };

  const togglePeriod = (period: string) => {
    setPreferredPeriods((prev) =>
      prev.includes(period) ? prev.filter((p) => p !== period) : [...prev, period]
    );
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!displayName.trim()) {
      setError('Enter your full name or preferred username.');
      return;
    }

    if (category === 'jamb') {
      if (!intendedCourse.trim()) {
        setError('Enter your intended course of study.');
        return;
      }
      if (jambSubjects.length !== 4) {
        setError('Select exactly 4 UTME subjects (usually including Use of English).');
        return;
      }
    } else {
      if (!courseOfStudy.trim() || !department.trim()) {
        setError('Enter your department and course of study.');
        return;
      }
    }

    setSaving(true);
    try {
      if (category === 'jamb') {
        await saveProfileUpdate({
          displayName: clampString(displayName, 80),
          category: 'jamb',
          onboardingComplete: true,
          jamb: {
            examYear: clampNumber(Number(examYear), currentYear, currentYear + 5),
            examDate: examDate || `${currentYear + 1}-04-18`,
            preferredInstitution: clampString(preferredInstitution, 140),
            intendedCourse: clampString(intendedCourse, 140),
            subjects: jambSubjects.slice(0, 4),
            targetScore: clampNumber(Number(targetScore), 100, 400),
            availableHoursPerDay: clampNumber(Number(jambHours), 1, 10),
            preferredPeriods: preferredPeriods.length ? preferredPeriods : ['Morning'],
            preparationLevel: prepLevel,
          },
          university: null,
        });
      } else {
        await saveProfileUpdate({
          displayName: clampString(displayName, 80),
          category: 'university',
          onboardingComplete: true,
          university: {
            institution: clampString(institution, 140),
            faculty: clampString(faculty, 140),
            department: clampString(department, 140),
            courseOfStudy: clampString(courseOfStudy, 140),
            academicLevel: clampString(academicLevel, 40),
            academicSession: clampString(academicSession, 40),
            availableHoursPerDay: clampNumber(Number(uniHours), 1, 10),
            academicGoals: clampString(academicGoals, 400),
            gradingScaleId,
          },
          jamb: null,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save onboarding details.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F0FF] py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <BrandLogo variant="header" />
          <button
            type="button"
            onClick={logout}
            className="text-xs font-medium text-[#756B82] hover:text-[#4C1D95]"
          >
            Sign out
          </button>
        </div>

        <p className="text-center text-xs font-semibold text-[#6D28D9] mb-4">
          {APP_CONFIG.tagline}
        </p>

        <div className="bg-white border border-[#E9E1F2] rounded-2xl p-6 sm:p-8">
          <p className="text-xs font-semibold text-[#6D28D9]">Step {step} of 2 · {APP_CONFIG.name} Setup</p>
          <h1 className="mt-1 text-2xl font-bold text-[#241B35]">
            {step === 1 ? 'Choose your academic track' : category === 'jamb' ? 'JAMB/UTME Profile Details' : 'University Student Profile Details'}
          </h1>
          <p className="mt-1 text-sm text-[#756B82]">
            {step === 1
              ? 'Your dashboard, timetable tools, and AI study assistant will adapt strictly to your selection.'
              : 'You can update these details anytime inside your Profile & Settings.'}
          </p>

          {step === 1 ? (
            <div className="mt-6 space-y-5">
              <div>
                <label htmlFor="onb-name" className="block text-xs font-medium text-zinc-700 mb-1">
                  Full name or preferred username
                </label>
                <input
                  id="onb-name"
                  type="text"
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setCategory('jamb')}
                  className={`text-left rounded-xl border p-5 transition-colors ${
                    category === 'jamb'
                      ? 'border-[#6D28D9] bg-[#F5F0FF]'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  <Target className="w-5 h-5 text-[#6D28D9]" />
                  <p className="mt-3 text-base font-semibold text-zinc-900">JAMB Candidate</p>
                  <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                    Preparing for UTME with 4 subject combination, target score, syllabus tracking, and CBT practice.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setCategory('university')}
                  className={`text-left rounded-xl border p-5 transition-colors ${
                    category === 'university'
                      ? 'border-[#6D28D9] bg-[#F5F0FF]'
                      : 'border-zinc-200 bg-white hover:border-zinc-300'
                  }`}
                >
                  <GraduationCap className="w-5 h-5 text-[#6D28D9]" />
                  <p className="mt-3 text-base font-semibold text-zinc-900">University Student</p>
                  <p className="mt-1 text-xs text-zinc-600 leading-relaxed">
                    Managing registered courses, lecture timetable, assignments, CA scores, exams, and GPA/CGPA.
                  </p>
                </button>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (!displayName.trim()) {
                      setError('Enter your name to continue.');
                      return;
                    }
                    setError('');
                    setStep(2);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#6D28D9] text-white text-sm font-medium hover:bg-[#4C1D95] transition-colors"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              {error && <p className="text-xs text-red-700">{error}</p>}
            </div>
          ) : (
            <form onSubmit={handleFinish} className="mt-6 space-y-5">
              {category === 'jamb' ? (
                <>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="jamb-year" className="block text-xs font-medium text-zinc-700 mb-1">
                        Examination year
                      </label>
                      <input
                        id="jamb-year"
                        type="number"
                        min={currentYear}
                        max={currentYear + 5}
                        value={examYear}
                        onChange={(e) => setExamYear(Number(e.target.value))}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="jamb-date" className="block text-xs font-medium text-zinc-700 mb-1">
                        Target exam date
                      </label>
                      <input
                        id="jamb-date"
                        type="date"
                        value={examDate}
                        onChange={(e) => setExamDate(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="jamb-inst" className="block text-xs font-medium text-zinc-700 mb-1">
                        Preferred institution
                      </label>
                      <select
                        id="jamb-inst"
                        value={preferredInstitution}
                        onChange={(e) => setPreferredInstitution(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
                      >
                        {NIGERIAN_UNIVERSITIES.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="jamb-course" className="block text-xs font-medium text-zinc-700 mb-1">
                        Intended course of study
                      </label>
                      <input
                        id="jamb-course"
                        type="text"
                        required
                        maxLength={140}
                        value={intendedCourse}
                        onChange={(e) => setIntendedCourse(e.target.value)}
                        placeholder="e.g. Medicine & Surgery, Computer Science"
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-medium text-zinc-700">
                        UTME subject combination (pick exactly 4)
                      </span>
                      <span className="text-xs font-mono tabular-nums text-[#6D28D9]">
                        {jambSubjects.length}/4 selected
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {JAMB_SUBJECTS.map((subj) => {
                        const active = jambSubjects.includes(subj);
                        return (
                          <button
                            key={subj}
                            type="button"
                            onClick={() => toggleSubject(subj)}
                            className={`flex items-center justify-between px-3 py-2 rounded-lg border text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#6D28D9] bg-[#F5F0FF] text-[#4C1D95]'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                            }`}
                          >
                            <span className="truncate">{subj}</span>
                            {active && <Check className="w-3.5 h-3.5 shrink-0 ml-1" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="jamb-score" className="block text-xs font-medium text-zinc-700 mb-1">
                        Target JAMB score
                      </label>
                      <input
                        id="jamb-score"
                        type="number"
                        min={100}
                        max={400}
                        value={targetScore}
                        onChange={(e) => setTargetScore(Number(e.target.value))}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="jamb-hrs" className="block text-xs font-medium text-zinc-700 mb-1">
                        Study hours / day
                      </label>
                      <input
                        id="jamb-hrs"
                        type="number"
                        min={1}
                        max={10}
                        value={jambHours}
                        onChange={(e) => setJambHours(Number(e.target.value))}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="jamb-lvl" className="block text-xs font-medium text-zinc-700 mb-1">
                        Preparation level
                      </label>
                      <select
                        id="jamb-lvl"
                        value={prepLevel}
                        onChange={(e) =>
                          setPrepLevel(e.target.value as 'starting' | 'intermediate' | 'intensive')
                        }
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="starting">Just starting</option>
                        <option value="intermediate">Intermediate</option>
                        <option value="intensive">Intensive revision</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-zinc-700 mb-2">
                      Preferred study periods
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {['Early Morning', 'Morning', 'Afternoon', 'Evening', 'Night'].map((p) => {
                        const active = preferredPeriods.includes(p);
                        return (
                          <button
                            key={p}
                            type="button"
                            onClick={() => togglePeriod(p)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#6D28D9] bg-[#F5F0FF] text-[#4C1D95]'
                                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50'
                            }`}
                          >
                            {p}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label htmlFor="uni-inst" className="block text-xs font-medium text-zinc-700 mb-1">
                      Institution
                    </label>
                    <select
                      id="uni-inst"
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
                    >
                      {NIGERIAN_UNIVERSITIES.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="uni-fac" className="block text-xs font-medium text-zinc-700 mb-1">
                        Faculty
                      </label>
                      <input
                        id="uni-fac"
                        type="text"
                        maxLength={140}
                        value={faculty}
                        onChange={(e) => setFaculty(e.target.value)}
                        placeholder="e.g. Faculty of Engineering"
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="uni-dept" className="block text-xs font-medium text-zinc-700 mb-1">
                        Department
                      </label>
                      <input
                        id="uni-dept"
                        type="text"
                        required
                        maxLength={140}
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                        placeholder="e.g. Computer Engineering"
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div className="sm:col-span-2">
                      <label htmlFor="uni-course" className="block text-xs font-medium text-zinc-700 mb-1">
                        Course of study
                      </label>
                      <input
                        id="uni-course"
                        type="text"
                        required
                        maxLength={140}
                        value={courseOfStudy}
                        onChange={(e) => setCourseOfStudy(e.target.value)}
                        placeholder="e.g. B.Eng Computer Engineering"
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="uni-level" className="block text-xs font-medium text-zinc-700 mb-1">
                        Academic level
                      </label>
                      <select
                        id="uni-level"
                        value={academicLevel}
                        onChange={(e) => setAcademicLevel(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
                      >
                        {ACADEMIC_LEVELS.map((l) => (
                          <option key={l} value={l}>
                            {l}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="uni-session" className="block text-xs font-medium text-zinc-700 mb-1">
                        Academic session
                      </label>
                      <input
                        id="uni-session"
                        type="text"
                        value={academicSession}
                        onChange={(e) => setAcademicSession(e.target.value)}
                        placeholder="2025/2026"
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="uni-hours" className="block text-xs font-medium text-zinc-700 mb-1">
                        Study hours / day
                      </label>
                      <input
                        id="uni-hours"
                        type="number"
                        min={1}
                        max={10}
                        value={uniHours}
                        onChange={(e) => setUniHours(Number(e.target.value))}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm font-mono tabular-nums"
                      />
                    </div>
                    <div>
                      <label htmlFor="uni-scale" className="block text-xs font-medium text-zinc-700 mb-1">
                        GPA grading scale
                      </label>
                      <select
                        id="uni-scale"
                        value={gradingScaleId}
                        onChange={(e) => setGradingScaleId(e.target.value)}
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm bg-white"
                      >
                        {GRADING_SCALES.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.maxScale.toFixed(1)} Scale
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="uni-goals" className="block text-xs font-medium text-zinc-700 mb-1">
                      Academic goals this semester
                    </label>
                    <textarea
                      id="uni-goals"
                      rows={3}
                      maxLength={400}
                      value={academicGoals}
                      onChange={(e) => setAcademicGoals(e.target.value)}
                      placeholder="e.g. Maintain a 4.5 GPA, submit all lab reports 48 hours early, avoid exam cramming."
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {error}
                </div>
              )}

              <div className="pt-2 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-700 hover:bg-zinc-50 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Complete Setup'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
