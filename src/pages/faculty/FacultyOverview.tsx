import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Clock,
  MapPin,
  Megaphone,
  MessageSquareWarning,
  Users,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { DashboardCard } from '../../components/DashboardCard';

export const FacultyOverview: React.FC<{
  onNavigateTab: (tab: string) => void;
}> = ({ onNavigateTab }) => {
  const { state, currentUser, getStudentAttendanceStats } = useCampus();

  const assignedClasses = useMemo(
    () => state.classes.filter((c) => c.facultyId === currentUser.id),
    [state.classes, currentUser.id]
  );

  const uniqueStudentIds = useMemo(() => {
    const ids = new Set<string>();
    assignedClasses.forEach((c) =>
      c.enrolledStudentIds.forEach((id) => ids.add(id))
    );
    return ids;
  }, [assignedClasses]);

  const rosterStudents = useMemo(
    () => state.students.filter((s) => uniqueStudentIds.has(s.id)),
    [state.students, uniqueStudentIds]
  );

  const openComplaintsCount = useMemo(
    () => state.complaints.filter((c) => c.status !== 'Resolved').length,
    [state.complaints]
  );

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Assigned Classes"
          value={assignedClasses.length}
          subtitle="Active semester courses"
          icon={BookOpen}
          accent="navy"
        />
        <StatCard
          title="Enrolled Students"
          value={rosterStudents.length}
          subtitle="Across assigned cohorts"
          icon={Users}
          accent="cyan"
        />
        <StatCard
          title="Attendance Logs"
          value={state.attendanceRecords.length}
          subtitle="Recorded student check-ins"
          icon={ClipboardCheck}
          accent="emerald"
        />
        <StatCard
          title="Open Complaints"
          value={openComplaintsCount}
          subtitle="Awaiting faculty/admin action"
          icon={MessageSquareWarning}
          accent="amber"
        />
      </div>

      {/* Assigned Classes + Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <DashboardCard
          title="My Assigned Classes"
          subtitle="Select Attendance & Roster to mark today’s roll call"
          className="lg:col-span-7"
          headerRight={
            <button
              type="button"
              onClick={() => onNavigateTab('attendance')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B1E3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#132E57]"
            >
              <ClipboardCheck className="h-3.5 w-3.5 text-cyan-400" />
              Mark Attendance
            </button>
          }
        >
          <div className="space-y-3">
            {assignedClasses.map((cls) => (
              <div
                key={cls.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-xl bg-[#0B1E3B] text-xs font-bold text-cyan-300">
                    {cls.code}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0B1E3B]">
                      {cls.name}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {cls.enrolledStudentIds.length} Students •{' '}
                      {cls.days.join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 ring-1 ring-slate-200">
                    <Clock className="h-3.5 w-3.5 text-cyan-600" />
                    {cls.timeSlot}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 ring-1 ring-slate-200">
                    <MapPin className="h-3.5 w-3.5 text-cyan-600" />
                    {cls.room}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </DashboardCard>

        {/* Faculty Actions & Recent Announcements */}
        <div className="space-y-6 lg:col-span-5">
          <DashboardCard
            title="Faculty Control Center"
            subtitle="Changes made here sync immediately with Student and Admin portals."
            variant="navy"
          >
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => onNavigateTab('attendance')}
                className="flex w-full items-center justify-between rounded-xl bg-cyan-500 px-4 py-3 text-xs font-semibold text-[#0B1E3B] hover:bg-cyan-400"
              >
                <span>Open Attendance & Student Roster</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('announcements')}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-xs font-semibold text-white hover:bg-white/20"
              >
                <span className="inline-flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-cyan-300" />
                  Publish Class Announcement
                </span>
                <ArrowRight className="h-4 w-4 text-cyan-300" />
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('complaints')}
                className="flex w-full items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-xs font-semibold text-white hover:bg-white/20"
              >
                <span>Review Student Complaints ({openComplaintsCount})</span>
                <ArrowRight className="h-4 w-4 text-cyan-300" />
              </button>
            </div>
          </DashboardCard>

          <DashboardCard title="Student Cohort Snapshot">
            <div className="space-y-2.5">
              {rosterStudents.slice(0, 5).map((st) => {
                const stStats = getStudentAttendanceStats(st.id);
                return (
                  <div
                    key={st.id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#0B1E3B]">{st.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {st.rollNo} • GPA {st.gpa}
                      </p>
                    </div>
                    <StatusBadge
                      label={`${stStats.percentage}% Att.`}
                      tone={stStats.percentage >= 75 ? 'emerald' : 'rose'}
                    />
                  </div>
                );
              })}
            </div>
          </DashboardCard>
        </div>
      </div>
    </div>
  );
};
