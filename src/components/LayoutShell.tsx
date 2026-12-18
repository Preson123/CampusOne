import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Building,
  Building2,
  CalendarCheck,
  CalendarClock,
  CheckCheck,
  ChevronDown,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  MessageSquareWarning,
  RotateCcw,
  School,
  Shield,
  UserCircle2,
  X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import type { Role } from '../types/campus';
import { ConfirmDialog, Dialog } from './Dialog';
import { StatusBadge } from './StatusBadge';

export interface NavItem {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: number;
}

interface LayoutShellProps {
  activeTab: string;
  onSelectTab: (tabId: string) => void;
  navItems: NavItem[];
  pageTitle: string;
  pageSubtitle: string;
  children: React.ReactNode;
}

const ROLE_OPTIONS: Array<{ role: Role; label: string }> = [
  { role: 'student', label: 'Student' },
  { role: 'faculty', label: 'Faculty' },
  { role: 'admin', label: 'Admin' },
];

const ROLE_CAPABILITIES: Record<Role, string[]> = {
  student: [
    'Track live semester attendance & class timetable',
    'Submit & track campus maintenance/IT complaints',
    'Reserve smart campus auditoriums, labs & study pods',
    'Query live campus data with AI Campus Assistant',
  ],
  faculty: [
    'Mark & audit batch session attendance in real time',
    'Inspect enrolled student cohorts & CGPA records',
    'Publish & pin department-wide announcements',
    'Review and respond to student support complaints',
  ],
  admin: [
    'Inspect live department analytics & attendance pulse',
    'Manage academic departments, subjects, semesters & timetable',
    'Triage, assign, and resolve all campus complaints',
    'Manage smart facilities & approve booking requests',
  ],
};

export function getNavIconForId(id: string): LucideIcon {
  switch (id) {
    case 'overview':
      return LayoutDashboard;
    case 'analytics':
      return BarChart3;
    case 'attendance':
      return ClipboardCheck;
    case 'complaints':
      return MessageSquareWarning;
    case 'announcements':
      return Megaphone;
    case 'booking':
    case 'bookings':
      return CalendarCheck;
    case 'departments':
      return School;
    case 'subjects':
      return BookOpen;
    case 'timetable':
      return CalendarClock;
    case 'facilities':
      return Building;
    case 'assistant':
      return Bot;
    default:
      return LayoutDashboard;
  }
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeTab,
  onSelectTab,
  navItems,
  pageTitle,
  pageSubtitle,
  children,
}) => {
  const {
    state,
    currentUser,
    visibleNotifications,
    unreadNotificationCount,
    isNotificationRead,
    switchRole,
    logout,
    resetDemoData,
    markNotificationRead,
    markAllNotificationsRead,
  } = useCampus();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleNavClick = (tabId: string) => {
    onSelectTab(tabId);
    setMobileMenuOpen(false);
  };

  const mobileBottomItems = navItems.slice(0, 4);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-[#0B1E3B] text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand */}
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 text-[#0B1E3B] shadow-md shadow-cyan-500/25">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-extrabold tracking-tight">
                CAMPUS<span className="text-cyan-400">ONE</span>
              </p>
              <p className="text-[11px] font-medium text-slate-400 capitalize">
                {state.currentRole} Workspace
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav
          className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-5"
          aria-label="Portal Navigation"
        >
          <p className="px-3 pb-1 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            Navigation
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'border border-cyan-400/30 bg-cyan-500/15 text-cyan-300 shadow-xs'
                    : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-cyan-400' : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="rounded-full bg-cyan-400 px-2 py-0.5 text-[11px] font-bold text-[#0B1E3B]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Bottom User & Controls */}
        <div className="space-y-3 border-t border-white/10 p-4">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setProfileModalOpen(true);
            }}
            className="flex w-full items-center gap-3 rounded-xl bg-white/5 p-3 text-left transition hover:bg-white/10"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-500/20 text-xs font-bold text-cyan-300 ring-1 ring-cyan-400/40">
              {currentUser.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {currentUser.name}
              </p>
              <p className="truncate text-[11px] text-slate-400">
                {currentUser.badgeLabel}
              </p>
            </div>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-400/40 hover:bg-rose-500/15 hover:text-rose-200"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
          <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="hidden rounded-md bg-cyan-50 px-2 py-0.5 text-[10px] font-bold tracking-wider text-cyan-700 uppercase sm:inline-block">
                    {state.currentRole} Portal
                  </span>
                  <h1 className="truncate text-base font-bold tracking-tight text-[#0B1E3B] sm:text-xl">
                    {pageTitle}
                  </h1>
                </div>
                <p className="hidden truncate text-xs text-slate-500 sm:block">
                  {pageSubtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {/* Instant Demo Role Switcher */}
              <div
                className="hidden items-center rounded-xl border border-slate-200 bg-slate-100 p-1 sm:flex"
                role="group"
                aria-label="Switch demo role"
              >
                {ROLE_OPTIONS.map((opt) => {
                  const active = state.currentRole === opt.role;
                  return (
                    <button
                      key={opt.role}
                      type="button"
                      onClick={() => switchRole(opt.role)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition md:px-3 ${
                        active
                          ? 'bg-[#0B1E3B] text-cyan-300 shadow-xs'
                          : 'text-slate-600 hover:text-[#0B1E3B]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Notifications Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen((prev) => !prev);
                    setProfileOpen(false);
                  }}
                  className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:border-cyan-300 hover:text-[#0B1E3B]"
                  aria-label="Notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-cyan-500 px-1 text-[10px] font-bold text-white shadow-xs">
                      {unreadNotificationCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setNotifOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:w-96">
                      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                        <div>
                          <p className="text-sm font-bold text-[#0B1E3B]">
                            Notifications
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Real-time updates across portals
                          </p>
                        </div>
                        {unreadNotificationCount > 0 && (
                          <button
                            type="button"
                            onClick={markAllNotificationsRead}
                            className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-100"
                          >
                            <CheckCheck className="h-3.5 w-3.5" />
                            Mark read
                          </button>
                        )}
                      </div>
                      <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                        {visibleNotifications.length === 0 ? (
                          <p className="px-4 py-8 text-center text-xs text-slate-500">
                            You’re all caught up!
                          </p>
                        ) : (
                          visibleNotifications.slice(0, 8).map((n) => {
                            const isUnread = !isNotificationRead(n);
                            return (
                              <button
                                key={n.id}
                                type="button"
                                onClick={() => {
                                  markNotificationRead(n.id);
                                  if (
                                    n.linkTab &&
                                    navItems.some((i) => i.id === n.linkTab)
                                  ) {
                                    onSelectTab(n.linkTab);
                                    setNotifOpen(false);
                                  }
                                }}
                                className={`block w-full px-4 py-3 text-left transition hover:bg-slate-50 ${
                                  isUnread ? 'bg-cyan-50/40' : 'bg-white'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-xs font-bold text-[#0B1E3B]">
                                    {n.title}
                                  </p>
                                  {isUnread && (
                                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-cyan-500" />
                                  )}
                                </div>
                                <p className="mt-1 text-xs text-slate-600">
                                  {n.message}
                                </p>
                                <p className="mt-1 text-[10px] text-slate-400">
                                  {n.createdAt}
                                </p>
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Profile Menu Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((prev) => !prev);
                    setNotifOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1.5 pr-2.5 pl-1.5 text-left transition hover:border-cyan-300"
                  aria-label="Open profile menu"
                  aria-expanded={profileOpen}
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#0B1E3B] text-[11px] font-bold text-cyan-300">
                    {currentUser.avatarInitials}
                  </div>
                  <div className="hidden text-left md:block">
                    <p className="max-w-[120px] truncate text-xs font-bold text-[#0B1E3B]">
                      {currentUser.name}
                    </p>
                    <p className="text-[10px] font-medium text-slate-500 capitalize">
                      {state.currentRole}
                    </p>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {profileOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setProfileOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                      <div className="border-b border-slate-100 bg-slate-50 px-4 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#0B1E3B] text-xs font-bold text-cyan-300">
                            {currentUser.avatarInitials}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-[#0B1E3B]">
                              {currentUser.name}
                            </p>
                            <p className="truncate text-xs text-slate-500">
                              {currentUser.email}
                            </p>
                          </div>
                        </div>
                        <div className="mt-2.5 flex items-center justify-between text-[11px]">
                          <StatusBadge label={currentUser.badgeLabel} tone="cyan" />
                          <span className="font-mono font-semibold text-slate-500">
                            {currentUser.id}
                          </span>
                        </div>
                      </div>

                      <div className="border-b border-slate-100 px-4 py-3 sm:hidden">
                        <p className="mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Switch Role
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {ROLE_OPTIONS.map((opt) => (
                            <button
                              key={opt.role}
                              type="button"
                              onClick={() => {
                                switchRole(opt.role);
                                setProfileOpen(false);
                              }}
                              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                                state.currentRole === opt.role
                                  ? 'bg-[#0B1E3B] text-cyan-300'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-2">
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            setProfileModalOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-[#0B1E3B]"
                        >
                          <UserCircle2 className="h-4 w-4 text-cyan-600" />
                          My Profile & Portal Access
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            setResetConfirmOpen(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-[#0B1E3B]"
                        >
                          <RotateCcw className="h-4 w-4 text-slate-500" />
                          Reset Demo Data
                        </button>
                        <div className="my-1.5 border-t border-slate-100" />
                        <button
                          type="button"
                          onClick={() => {
                            setProfileOpen(false);
                            logout();
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out to Login Page
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Responsive Mobile Bottom Navigation Bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 py-1.5 backdrop-blur-md lg:hidden"
        aria-label="Mobile Bottom Navigation"
      >
        <div className="mx-auto flex max-w-md items-center justify-around">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`relative flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[10px] font-semibold transition ${
                  isActive
                    ? 'text-[#0B1E3B]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-lg transition ${
                    isActive
                      ? 'bg-[#0B1E3B] text-cyan-300'
                      : 'bg-transparent text-slate-500'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="max-w-full truncate">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute top-1 right-2.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-cyan-500 px-1 text-[9px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {navItems.length > 4 && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex flex-1 flex-col items-center gap-0.5 rounded-xl px-1.5 py-1.5 text-[10px] font-semibold text-slate-500 hover:text-slate-800"
            >
              <span className="flex h-7 w-10 items-center justify-center rounded-lg">
                <Menu className="h-4 w-4" />
              </span>
              <span>More</span>
            </button>
          )}
        </div>
      </nav>

      {/* Profile & Account Dialog */}
      <Dialog
        open={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        title="CampusOne Account Profile"
        subtitle="Active workspace credentials and role permissions"
        icon={UserCircle2}
        footer={
          <>
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setProfileModalOpen(false);
                logout();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1E3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132E57]"
            >
              <LogOut className="h-3.5 w-3.5 text-cyan-300" />
              Sign Out
            </button>
          </>
        }
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B1E3B] text-base font-extrabold text-cyan-300">
              {currentUser.avatarInitials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-base font-bold text-[#0B1E3B]">
                  {currentUser.name}
                </h4>
                <StatusBadge label={state.currentRole} tone="cyan" />
              </div>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-600">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                {currentUser.email}
              </p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                {currentUser.department} • {currentUser.badgeLabel} • ID:{' '}
                <span className="font-mono font-semibold text-[#0B1E3B]">
                  {currentUser.id}
                </span>
              </p>
            </div>
          </div>

          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-slate-500 uppercase">
              <Shield className="h-3.5 w-3.5 text-cyan-600" />
              Role Capabilities
            </p>
            <ul className="mt-2.5 space-y-2">
              {ROLE_CAPABILITIES[state.currentRole].map((cap) => (
                <li
                  key={cap}
                  className="flex items-start gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs text-slate-700"
                >
                  <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
                  <span>{cap}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </Dialog>

      {/* Reset Demo Data Confirmation Dialog */}
      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={resetDemoData}
        title="Reset CampusOne Demo Data?"
        description="This will restore all attendance records, complaints, announcements, bookings, and academic records back to the initial demonstration baseline."
        confirmLabel="Restore Baseline"
        variant="primary"
      />
    </div>
  );
};
