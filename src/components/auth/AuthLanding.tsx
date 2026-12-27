import React, { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  ShieldCheck,
  Target,
  Users,
} from 'lucide-react';
import { APP_CONFIG, HERO_IMAGES } from '../../config/appConfig';
import { useAuth } from '../../contexts/AuthContext';
import { BrandLogo } from '../common/BrandLogo';
import { ImageWithFallback } from '../common/ImageWithFallback';
import { PWAInstallButton } from '../common/PWAWidgets';

export const AuthLanding: React.FC = () => {
  const { signInGoogle, signInEmail, registerEmail, resetPassword } = useAuth();
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  const handleGoogle = async () => {
    setError('');
    setInfo('');
    setBusy(true);
    try {
      await signInGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setBusy(true);
    try {
      if (authMode === 'register') {
        if (!name.trim()) {
          setError('Enter your full name or preferred username.');
          setBusy(false);
          return;
        }
        await registerEmail(name, email, password);
        setInfo('Account created. Check your inbox to verify your email before continuing.');
      } else {
        await signInEmail(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Check your details.');
    } finally {
      setBusy(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfo('');
    if (!email.trim()) {
      setError('Enter your email address above first to receive a password reset link.');
      return;
    }
    setBusy(true);
    try {
      await resetPassword(email);
      setInfo('Password reset email sent. Check your inbox and spam folder.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setBusy(false);
    }
  };

  const openAuth = (mode: 'signin' | 'register') => {
    setAuthMode(mode);
    setError('');
    setInfo('');
    const el = document.getElementById('account-access');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <div className="min-h-screen bg-[#F5F0FF] text-[#241B35]">
      {/* Top Bar Contract: strictly 3 zones */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E9E1F2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0"
            aria-label="BN StudyMate Home"
          >
            <BrandLogo variant="header" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#756B82]">
            <a href="#tracks" className="hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0">
              Study Tracks
            </a>
            <a href="#accountability" className="hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0">
              Accountability
            </a>
            <a href="#tools" className="hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0">
              Tools
            </a>
            <a href="#plans" className="hover:text-[#6D28D9] transition-colors whitespace-nowrap shrink-0">
              Plans
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openAuth('signin')}
              className="px-4 py-2 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold tracking-wide text-[#6D28D9] mb-3">
                {APP_CONFIG.name} · {APP_CONFIG.brandAttribution}
              </p>
              <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-[#241B35] leading-[1.1] max-w-xl">
                {APP_CONFIG.tagline}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-[#756B82] leading-relaxed max-w-lg">
                Your academic accountability platform for JAMB/UTME candidates and university
                students. Plan realistic timetables, complete nightly check-ins, track CBT mocks
                or GPA, and stay consistent with focused study partners.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => openAuth('register')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#6D28D9] text-white text-sm font-semibold hover:bg-[#4C1D95] transition-colors whitespace-nowrap"
                >
                  Create Student Account
                  <ChevronRight className="w-4 h-4" />
                </button>
                <PWAInstallButton />
              </div>

              <div className="mt-8 pt-6 border-t border-[#E9E1F2] flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#756B82]">
                <span>Daily Check-ins</span>
                <span aria-hidden="true" className="text-[#A78BFA]">·</span>
                <span>Burnout-Safe Planner</span>
                <span aria-hidden="true" className="text-[#A78BFA]">·</span>
                <span>Installable PWA</span>
                <span aria-hidden="true" className="text-[#A78BFA]">·</span>
                <span>AI Study Assistant</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[320px] rounded-2xl overflow-hidden border border-[#E9E1F2] bg-white">
                <ImageWithFallback
                  src={HERO_IMAGES.heroStudy}
                  alt="Nigerian student studying calmly at a clean wooden desk with notebook and laptop"
                  fallbackTitle="Consistent Daily Preparation"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 4-column feature strip below hero split */}
          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-zinc-200 rounded-xl bg-white divide-y sm:divide-y-0 sm:divide-x divide-zinc-200">
            {[
              { title: 'Dual Academic Tracks', detail: 'Separate JAMB & university dashboards' },
              { title: 'Nightly Check-Ins', detail: 'Honest review with recovery planning' },
              { title: 'Configurable GPA & CBT', detail: 'Supports 4.0, 5.0, and 7.0 scales' },
              { title: 'Verified AI Tutoring', detail: 'Powered by Gemini on the server' },
            ].map((item) => (
              <div key={item.title} className="p-5">
                <p className="text-sm font-semibold text-zinc-900">{item.title}</p>
                <p className="mt-1 text-xs text-zinc-500">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Account Access Section */}
        <section id="account-access" className="bg-white border-y border-[#E9E1F2] py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 hidden lg:block">
              <div className="h-full rounded-2xl overflow-hidden border border-[#E9E1F2] bg-[#F5F0FF]">
                <ImageWithFallback
                  src={HERO_IMAGES.authLibrary}
                  alt="Modern university library reading room with sunlit wooden desks"
                  fallbackTitle="Quiet Study Discipline"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div className="lg:col-span-7 flex items-center">
              <div className="w-full max-w-xl mx-auto bg-[#F5F0FF] border border-[#E9E1F2] rounded-2xl p-6 sm:p-8">
                <div className="pb-5 border-b border-[#E9E1F2] text-center">
                  <BrandLogo variant="hero" showTagline />
                  <h2 className="mt-4 text-xl font-bold text-[#241B35]">
                    {authMode === 'signin' ? 'Sign in to your workspace' : 'Create your student account'}
                  </h2>
                  <p className="mt-1 text-sm text-[#756B82]">
                    Your timetable, check-ins, and progress sync securely to your account.
                  </p>
                </div>

                {/* Segmented auth toggle */}
                <div
                  className="mt-5 grid grid-cols-2 gap-1 p-1 bg-white border border-[#E9E1F2] rounded-xl"
                  role="tablist"
                  aria-label="Authentication mode"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'signin'}
                    onClick={() => {
                      setAuthMode('signin');
                      setError('');
                      setInfo('');
                    }}
                    className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                      authMode === 'signin'
                        ? 'bg-[#6D28D9] text-white'
                        : 'text-[#756B82] hover:text-[#4C1D95]'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={authMode === 'register'}
                    onClick={() => {
                      setAuthMode('register');
                      setError('');
                      setInfo('');
                    }}
                    className={`py-2 text-xs font-semibold rounded-lg transition-colors ${
                      authMode === 'register'
                        ? 'bg-[#6D28D9] text-white'
                        : 'text-[#756B82] hover:text-[#4C1D95]'
                    }`}
                  >
                    Register
                  </button>
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={handleGoogle}
                  className="mt-5 w-full inline-flex items-center justify-center gap-3 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </button>

                <div className="my-5 flex items-center gap-3 text-xs text-zinc-400">
                  <div className="h-px flex-1 bg-zinc-200" />
                  <span>or use email</span>
                  <div className="h-px flex-1 bg-zinc-200" />
                </div>

                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  {authMode === 'register' && (
                    <div>
                      <label htmlFor="auth-name" className="block text-xs font-medium text-zinc-700 mb-1">
                        Full name or preferred username
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        required
                        maxLength={80}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Chidinma Okafor"
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-[#6D28D9]"
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="block text-xs font-medium text-zinc-700 mb-1">
                      Email address
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      required
                      maxLength={254}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@university.edu.ng"
                      className="w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900 focus:border-[#6D28D9]"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label htmlFor="auth-password" className="block text-xs font-medium text-zinc-700">
                        Password
                      </label>
                      {authMode === 'signin' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={handleForgotPassword}
                          className="text-xs font-medium text-[#6D28D9] hover:text-[#4C1D95] disabled:opacity-60"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full rounded-lg border border-zinc-300 px-3 py-2 pr-10 text-sm text-zinc-900 focus:border-[#6D28D9]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {error && (
                    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                      {error}
                    </div>
                  )}

                  {info && (
                    <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      {info}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full rounded-lg bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#4C1D95] transition-colors disabled:opacity-60"
                  >
                    {busy
                      ? 'Please wait...'
                      : authMode === 'signin'
                      ? 'Sign In with Email'
                      : 'Create Account with Email'}
                  </button>
                </form>

                <p className="mt-4 text-xs text-zinc-500">
                  {authMode === 'register'
                    ? 'After registering with email, click the verification link sent to your inbox before entering your workspace.'
                    : 'Use Google Sign-In for instant access, or sign in with your verified email and password.'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Two Academic Tracks */}
        <section id="tracks" className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900">
              One coherent platform, two tailored experiences
            </h2>
            <p className="mt-3 text-base text-zinc-600">
              Choose your academic category during onboarding. JAMB candidates never see university
              course fields, and university students never see UTME forms.
            </p>
          </div>

          <div className="mt-10 grid md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col">
              <div className="h-48 overflow-hidden border-b border-zinc-100">
                <ImageWithFallback
                  src={HERO_IMAGES.jambBanner}
                  alt="Academic notebook, calculator, and index cards"
                  fallbackTitle="JAMB/UTME Preparation"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-[#6D28D9] text-sm font-semibold">
                  <Target className="w-4 h-4" />
                  JAMB / UTME Candidates
                </div>
                <ul className="mt-4 space-y-2.5 text-sm text-zinc-600 flex-1">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    UTME 4-subject combination & target score tracker
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    Examination countdown & topic-by-topic mastery log
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    Timed CBT practice with clear question source labels
                  </li>
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200 bg-white overflow-hidden flex flex-col">
              <div className="h-48 overflow-hidden border-b border-zinc-100">
                <ImageWithFallback
                  src={HERO_IMAGES.studyGroup}
                  alt="Nigerian university students studying together around a library table"
                  fallbackTitle="University Student Workspace"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-2 text-[#6D28D9] text-sm font-semibold">
                  <GraduationCap className="w-4 h-4" />
                  University Students
                </div>
                <ul className="mt-4 space-y-2.5 text-sm text-zinc-600 flex-1">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    Course catalog, lecture schedule & CA/exam score tracker
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    Configurable GPA/CGPA calculator (4.0, 5.0, or 7.0 scale)
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    Assignment deadlines, personal notes & study groups
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section id="accountability" className="bg-white border-y border-zinc-200 py-20">
          <div id="tools" className="max-w-7xl mx-auto px-6">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900">
              Tools built for consistency, not burnout
            </h2>
            <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
              {[
                {
                  icon: CalendarDays,
                  title: 'Smart Timetable Generator',
                  desc: 'Balances available daily hours, subject priorities, revision blocks, and scheduled rest breaks automatically.',
                },
                {
                  icon: CheckCircle2,
                  title: 'Daily Accountability Check-In',
                  desc: 'Reflect on planned vs. completed work, blockers, and tomorrow’s plan. Includes a gentle missed-goal recovery path.',
                },
                {
                  icon: Clock,
                  title: 'Focus Mode & Study Timer',
                  desc: 'Run 25-minute Pomodoro, 50-minute deep study, or custom timers tied directly to your subjects and history.',
                },
                {
                  icon: Users,
                  title: 'Accountability Partners & Groups',
                  desc: 'Match strictly for academic progress with privacy controls, block/report tools, and group weekly challenges.',
                },
                {
                  icon: BookOpen,
                  title: 'Digital Resource Library',
                  desc: 'Organize authorized learning resources by category, subject, institution, and topic with copyright confirmation.',
                },
                {
                  icon: ShieldCheck,
                  title: 'AI Study Assistant (Gemini)',
                  desc: 'Explain difficult concepts, create flashcards, generate original practice quizzes, and plan revisions ethically.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title}>
                    <Icon className="w-5 h-5 text-[#6D28D9]" />
                    <h3 className="mt-3 text-base font-semibold text-zinc-900">{item.title}</h3>
                    <p className="mt-1.5 text-sm text-zinc-600 leading-relaxed">{item.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Plans */}
        <section id="plans" className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-xl">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900">Straightforward plans</h2>
            <p className="mt-2 text-base text-zinc-600">
              Start free with every core accountability tool. Premium checkout is wired for verified Paystack confirmation.
            </p>
          </div>
          <div className="mt-10 grid md:grid-cols-2 gap-6">
            <div className="rounded-xl border border-zinc-200 bg-white p-6">
              <p className="text-sm font-medium text-zinc-500">{APP_CONFIG.pricing.free.audience}</p>
              <h3 className="mt-1 text-2xl font-bold text-zinc-900">{APP_CONFIG.pricing.free.name}</h3>
              <p className="mt-2 text-3xl font-bold text-zinc-900 font-mono tabular-nums">
                {APP_CONFIG.currencySymbol}0 <span className="text-sm font-normal text-zinc-500">/ month</span>
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-zinc-600">
                {APP_CONFIG.pricing.free.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="mt-6 w-full rounded-lg border border-zinc-300 bg-white py-2.5 text-sm font-medium text-zinc-900 hover:bg-zinc-50 transition-colors"
              >
                Start Free
              </button>
            </div>

            <div className="rounded-xl border-2 border-[#A78BFA] bg-[#F5F0FF] p-6">
              <p className="text-sm font-semibold text-[#6D28D9]">{APP_CONFIG.pricing.premium.audience}</p>
              <h3 className="mt-1 text-2xl font-bold text-zinc-900">{APP_CONFIG.pricing.premium.name}</h3>
              <p className="mt-2 text-3xl font-bold text-zinc-900 font-mono tabular-nums">
                {APP_CONFIG.currencySymbol}
                {APP_CONFIG.pricing.premium.priceMonthly.toLocaleString()}{' '}
                <span className="text-sm font-normal text-zinc-600">/ month</span>
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-zinc-700">
                {APP_CONFIG.pricing.premium.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#6D28D9] shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => openAuth('register')}
                className="mt-6 w-full rounded-lg bg-[#6D28D9] py-2.5 text-sm font-semibold text-white hover:bg-[#4C1D95] transition-colors"
              >
                Create Account First
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E9E1F2] bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#756B82]">
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <BrandLogo variant="compact" />
            <span className="hidden sm:inline text-[#A78BFA]" aria-hidden="true">·</span>
            <span>{APP_CONFIG.brandAttribution} · {APP_CONFIG.tagline}</span>
          </div>
          <span>{APP_CONFIG.supportEmail}</span>
        </div>
      </footer>
    </div>
  );
};
