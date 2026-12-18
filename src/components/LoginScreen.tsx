import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpenCheck,
  Building2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Mail,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { ROLE_PROFILES } from '../services/campusStorage';
import { useCampus } from '../context/CampusContext';
import type { Role } from '../types/campus';
import { ConfirmDialog } from './Dialog';

const ROLE_CARDS: Array<{
  role: Role;
  title: string;
  subtitle: string;
  highlights: string[];
  icon: typeof GraduationCap;
}> = [
  {
    role: 'student',
    title: 'Student Portal',
    subtitle: 'Academic tracking, complaints, booking & AI help',
    highlights: [
      'Live attendance % & today’s timetable',
      'Submit & track campus complaints',
      'Book smart facilities & chat with AI',
    ],
    icon: GraduationCap,
  },
  {
    role: 'faculty',
    title: 'Faculty Portal',
    subtitle: 'Class rosters, attendance & announcements',
    highlights: [
      'Mark class attendance in real time',
      'Publish department announcements',
      'Review & respond to student tickets',
    ],
    icon: UserCheck,
  },
  {
    role: 'admin',
    title: 'Admin Portal',
    subtitle: 'Campus operations, approvals & analytics',
    highlights: [
      'Manage departments & campus metrics',
      'Resolve complaints & approve bookings',
      'Live operational charts & broadcasts',
    ],
    icon: ShieldCheck,
  },
];

const DEMO_PASSCODE: Record<Role, string> = {
  student: 'campus-stu-2026',
  faculty: 'campus-fac-2026',
  admin: 'campus-adm-2026',
};

export const LoginScreen: React.FC = () => {
  const { loginAs, resetDemoData, addToast } = useCampus();
  const [selectedRole, setSelectedRole] = useState<Role>('student');
  const [emailInput, setEmailInput] = useState(ROLE_PROFILES.student.email);
  const [passwordInput, setPasswordInput] = useState(DEMO_PASSCODE.student);
  const [showPassword, setShowPassword] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const activeProfile = ROLE_PROFILES[selectedRole];

  const handleSelectRole = (role: Role) => {
    setSelectedRole(role);
    setEmailInput(ROLE_PROFILES[role].email);
    setPasswordInput(DEMO_PASSCODE[role]);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim().includes('@') || passwordInput.trim().length < 4) {
      addToast({
        title: 'Invalid demo credentials',
        description: 'Use the pre-filled CampusOne SSO credentials or click a quick role.',
        variant: 'warning',
      });
      return;
    }
    loginAs(selectedRole);
  };

  return (
    <div className="min-h-screen bg-[#071428] text-white selection:bg-cyan-500/30">
      {/* Subtle background glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute right-0 bottom-0 h-[28rem] w-[28rem] rounded-full bg-blue-600/15 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 text-[#071428] shadow-lg shadow-cyan-500/25">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-white">
                  CAMPUS<span className="text-cyan-400">ONE</span>
                </span>
                <span className="rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
                  Smart Ecosystem
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Unified University Operations & AI Campus Platform
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setResetConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:border-cyan-400/40 hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo Data
          </button>
        </header>

        {/* Main Content */}
        <main className="my-8 grid items-center gap-8 lg:grid-cols-12">
          {/* Left Hero */}
          <div className="space-y-6 lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              Shared Real-Time Demo Environment
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              One intelligent hub for{' '}
              <span className="bg-gradient-to-r from-cyan-300 to-sky-400 bg-clip-text text-transparent">
                every campus role.
              </span>
            </h1>

            <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
              Experience seamless end-to-end university workflows. Mark
              attendance as Faculty, track live percentages as a Student, or
              resolve tickets and approve smart bookings as Admin — all backed
              by unified persistent state.
            </p>

            <div className="grid grid-cols-3 gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <div>
                <p className="text-lg font-bold text-cyan-300">1,570+</p>
                <p className="text-[11px] text-slate-400">Active Students</p>
              </div>
              <div>
                <p className="text-lg font-bold text-white">100</p>
                <p className="text-[11px] text-slate-400">Faculty Members</p>
              </div>
              <div>
                <p className="text-lg font-bold text-emerald-400">100%</p>
                <p className="text-[11px] text-slate-400">Synced Portals</p>
              </div>
            </div>
          </div>

          {/* Right Role Selection + Sign In Card */}
          <form
            onSubmit={handleFormSubmit}
            className="rounded-3xl border border-white/10 bg-white p-6 text-slate-900 shadow-2xl sm:p-8 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-[#0B1E3B]">
                  Choose Demo Portal
                </h2>
                <p className="text-xs text-slate-500">
                  Select a role below or switch anytime inside the dashboard.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-700">
                <BookOpenCheck className="h-3.5 w-3.5" />
                Instant SSO Access
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {ROLE_CARDS.map((card) => {
                const Icon = card.icon;
                const isSelected = selectedRole === card.role;
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => handleSelectRole(card.role)}
                    className={`flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                      isSelected
                        ? 'border-cyan-500 bg-cyan-50/70 ring-2 ring-cyan-500/25'
                        : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 hover:bg-white'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                        isSelected
                          ? 'bg-[#0B1E3B] text-cyan-300'
                          : 'bg-white text-slate-600 shadow-xs'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <p className="mt-3 text-sm font-bold text-[#0B1E3B]">
                      {card.title}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-slate-500">
                      {card.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Role Preview */}
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0B1E3B] text-sm font-bold text-cyan-300">
                    {activeProfile.avatarInitials}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#0B1E3B]">
                      {activeProfile.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {activeProfile.department} • {activeProfile.badgeLabel}
                    </p>
                  </div>
                </div>
                <span className="rounded-lg bg-white px-2.5 py-1 font-mono text-[11px] font-semibold text-slate-600 shadow-xs">
                  ID: {activeProfile.id}
                </span>
              </div>

              <ul className="mt-3 grid gap-1.5 border-t border-slate-200/80 pt-3 sm:grid-cols-3">
                {ROLE_CARDS.find((c) => c.role === selectedRole)?.highlights.map(
                  (item) => (
                    <li
                      key={item}
                      className="flex items-start gap-1.5 text-[11px] text-slate-600"
                    >
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                      <span>{item}</span>
                    </li>
                  )
                )}
              </ul>
            </div>

            {/* Pre-filled Demo SSO Credentials */}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <Mail className="h-3 w-3 text-cyan-600" />
                  University Email
                </label>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 outline-none focus:border-cyan-500 focus:bg-white"
                  required
                />
              </div>
              <div>
                <label className="mb-1 flex items-center gap-1.5 text-[11px] font-semibold text-slate-600">
                  <KeyRound className="h-3 w-3 text-cyan-600" />
                  Demo Passcode
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-9 pl-3 text-xs font-medium text-slate-800 outline-none focus:border-cyan-500 focus:bg-white"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label={showPassword ? 'Hide passcode' : 'Show passcode'}
                  >
                    {showPassword ? (
                      <EyeOff className="h-3.5 w-3.5" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#0B1E3B] px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-[#0B1E3B]/20 transition hover:bg-[#132E57]"
              >
                Enter {ROLE_CARDS.find((c) => c.role === selectedRole)?.title}
                <ArrowRight className="h-4 w-4 text-cyan-400" />
              </button>
              <div className="flex gap-2">
                {(['student', 'faculty', 'admin'] as Role[])
                  .filter((r) => r !== selectedRole)
                  .map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => loginAs(r)}
                      className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-semibold text-slate-700 capitalize transition hover:border-cyan-400 hover:text-[#0B1E3B]"
                    >
                      Quick {r}
                    </button>
                  ))}
              </div>
            </div>
          </form>
        </main>

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-4 text-xs text-slate-400">
          <span>CAMPUSONE v1.0 • Unified Smart Campus Ecosystem</span>
          <span>Persistent Local Demo Store Enabled</span>
        </footer>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset CampusOne Demo Data?"
        description="This restores all attendance logs, complaints, bookings, announcements, and departments to the baseline demo dataset."
        confirmLabel="Restore Baseline"
        variant="primary"
      />
    </div>
  );
};
