import React, { useMemo } from 'react';
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  GraduationCap,
  Layers,
  Megaphone,
  MessageSquareWarning,
  School,
  Users,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { HorizontalBarChart, VerticalBarChart } from '../../components/Charts';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';

export const AdminOverview: React.FC<{
  onNavigateTab: (tab: string) => void;
}> = ({ onNavigateTab }) => {
  const { state } = useCampus();

  const totalStudents = state.students.length;
  const activeStudents = useMemo(
    () =>
      state.students.filter((s) => (s.status ?? 'Active') === 'Active').length,
    [state.students]
  );

  const totalFaculty = state.faculty.length;
  const activeFaculty = useMemo(
    () =>
      state.faculty.filter((f) => (f.status ?? 'Active') === 'Active').length,
    [state.faculty]
  );

  const pendingComplaints = useMemo(
    () => state.complaints.filter((c) => c.status !== 'Resolved').length,
    [state.complaints]
  );

  const resolvedComplaints = useMemo(
    () => state.complaints.filter((c) => c.status === 'Resolved').length,
    [state.complaints]
  );

  const pendingBookings = useMemo(
    () => state.bookings.filter((b) => b.status === 'Pending').length,
    [state.bookings]
  );

  const approvedBookings = useMemo(
    () => state.bookings.filter((b) => b.status === 'Approved').length,
    [state.bookings]
  );

  const complaintCategoryData = useMemo(() => {
    const counts = new Map<string, number>();
    state.complaints.forEach((c) => {
      counts.set(c.category, (counts.get(c.category) ?? 0) + 1);
    });
    return Array.from(counts.entries()).map(([label, value]) => ({
      label,
      value,
    }));
  }, [state.complaints]);

  const liveAttendanceRate = useMemo(() => {
    const total = state.attendanceRecords.length;
    if (total === 0) return 100;
    const attended = state.attendanceRecords.filter(
      (r) => r.status === 'present' || r.status === 'late'
    ).length;
    return Math.round((attended / total) * 100);
  }, [state.attendanceRecords]);

  // Real attendance rate grouped by course from actual attendanceRecords
  const classAttendanceChart = useMemo(() => {
    return state.classes.map((cls) => {
      const records = state.attendanceRecords.filter(
        (r) => r.classId === cls.id
      );
      if (records.length === 0) {
        return { label: cls.code, value: 0 };
      }
      const attended = records.filter(
        (r) => r.status === 'present' || r.status === 'late'
      ).length;
      return {
        label: cls.code,
        value: Math.round((attended / records.length) * 100),
      };
    });
  }, [state.classes, state.attendanceRecords]);

  const departmentEnrollmentData = useMemo(() => {
    return state.departments.map((d) => {
      const stuCount = state.students.filter(
        (s) => s.department === d.name
      ).length;
      const facCount = state.faculty.filter(
        (f) => f.department === d.name
      ).length;
      return {
        label: `${d.code} — ${d.name}`,
        value: stuCount,
        sublabel: `${facCount} faculty`,
      };
    });
  }, [state.departments, state.students, state.faculty]);

  const meanGpa = useMemo(() => {
    if (state.students.length === 0) return '0.0';
    const sum = state.students.reduce((acc, s) => acc + s.gpa, 0);
    return (sum / state.students.length).toFixed(2);
  }, [state.students]);

  return (
    <div className="space-y-6">
      {/* KPI Cards (All computed from actual shared data) */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Enrolled Students"
          value={totalStudents}
          subtitle={`${activeStudents} active • Mean GPA ${meanGpa}`}
          icon={GraduationCap}
          accent="navy"
          trend={`${state.sections.length} sections`}
        />
        <StatCard
          title="Faculty Members"
          value={totalFaculty}
          subtitle={`${activeFaculty} active across ${state.departments.length} depts`}
          icon={Users}
          accent="cyan"
          trend={`${state.classes.length} active classes`}
        />
        <StatCard
          title="Open Complaints"
          value={pendingComplaints}
          subtitle={`${resolvedComplaints} resolved of ${state.complaints.length} total`}
          icon={MessageSquareWarning}
          accent={pendingComplaints > 0 ? 'amber' : 'emerald'}
        />
        <StatCard
          title="Pending Bookings"
          value={pendingBookings}
          subtitle={`${approvedBookings} approved across ${state.facilities.length} spaces`}
          icon={CalendarCheck}
          accent={pendingBookings > 0 ? 'rose' : 'emerald'}
        />
      </div>

      {/* Quick Admin Modules Bar */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            id: 'departments',
            label: 'Departments',
            count: state.departments.length,
            icon: School,
          },
          {
            id: 'complaints',
            label: 'Resolution Rate',
            count: `${Math.round((resolvedComplaints / Math.max(1, state.complaints.length)) * 100)}%`,
            icon: BarChart3,
          },
          {
            id: 'bookings',
            label: 'Bookings',
            count: state.bookings.length,
            icon: Layers,
          },
          {
            id: 'announcements',
            label: 'Announcements',
            count: state.announcements.length,
            icon: Megaphone,
          },
        ].map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => onNavigateTab(mod.id)}
              className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white px-4 py-3 text-left shadow-xs transition hover:border-cyan-300 hover:shadow-sm"
            >
              <div>
                <p className="text-[11px] font-semibold text-slate-500">
                  {mod.label}
                </p>
                <p className="text-lg font-extrabold text-[#0B1E3B]">
                  {mod.count}
                </p>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
                <Icon className="h-4 w-4" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Analytics Charts Row */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B1E3B]">
                Live Course Attendance
              </h2>
              <p className="text-xs text-slate-500">
                Calculated from {state.attendanceRecords.length} faculty check-ins
              </p>
            </div>
            <StatusBadge label={`${liveAttendanceRate}% Overall`} tone="cyan" />
          </div>

          <div className="mt-4">
            <VerticalBarChart data={classAttendanceChart} height={185} />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B1E3B]">
                Department Enrollment
              </h2>
              <p className="text-xs text-slate-500">
                Actual students & faculty per academic unit
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('departments')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              <BarChart3 className="h-4 w-4" />
              Departments
            </button>
          </div>

          <div className="mt-4">
            <HorizontalBarChart
              data={departmentEnrollmentData}
              barColorClass="bg-gradient-to-r from-[#0B1E3B] to-cyan-500"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-3">
          <h2 className="text-base font-bold text-[#0B1E3B]">
            Complaints by Category
          </h2>
          <p className="text-xs text-slate-500">
            Distribution of {state.complaints.length} campus tickets
          </p>

          <div className="mt-4">
            <HorizontalBarChart
              data={complaintCategoryData}
              barColorClass="bg-cyan-500"
            />
          </div>

          <button
            type="button"
            onClick={() => onNavigateTab('complaints')}
            className="mt-5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-[#0B1E3B] hover:bg-cyan-50 hover:text-cyan-700"
          >
            Manage All Complaints
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Action Queues Snapshot */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Pending Bookings Preview */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#0B1E3B]">
                Recent Facility Booking Requests
              </h3>
              <p className="text-xs text-slate-500">
                Approve or reject student & faculty space reservations
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('bookings')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              Open Approvals
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {state.bookings.slice(0, 4).map((b) => (
              <div
                key={b.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-xs"
              >
                <div>
                  <p className="font-bold text-[#0B1E3B]">
                    {b.facilityName} •{' '}
                    <span className="font-medium text-slate-500">
                      {b.userName}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {b.date} • {b.timeSlot}
                  </p>
                </div>
                <StatusBadge label={b.status} />
              </div>
            ))}
          </div>
        </div>

        {/* Recent Complaints Preview */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#0B1E3B]">
                Latest Campus Complaints
              </h3>
              <p className="text-xs text-slate-500">
                Live tickets submitted from Student Portal
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('complaints')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              Assign & Resolve
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-2.5">
            {state.complaints.slice(0, 4).map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[#0B1E3B]">
                    {c.id} — {c.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {c.studentName} • {c.category}
                    {c.assignedTo ? ` • Assigned: ${c.assignedTo}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <StatusBadge label={c.priority} />
                  <StatusBadge label={c.status} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Campus Announcements Quick Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#0B1E3B] to-[#133463] p-5 text-white shadow-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold">
              {state.announcements.length} Active Campus Announcements
            </h3>
            <p className="text-xs text-slate-300">
              Publish campus-wide notices across Student and Faculty portals in
              real time.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('announcements')}
          className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-[#0B1E3B] hover:bg-cyan-400"
        >
          Manage Announcements
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
