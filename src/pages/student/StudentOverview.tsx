import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bot,
  CalendarCheck,
  Clock,
  GraduationCap,
  MapPin,
  Megaphone,
  MessageSquareWarning,
  UserCheck,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { AttendanceRing, HorizontalBarChart } from '../../components/Charts';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';

export const StudentOverview: React.FC<{
  onNavigateTab: (tab: string) => void;
}> = ({ onNavigateTab }) => {
  const { state, currentUser, getStudentAttendanceStats } = useCampus();

  const studentRecord = useMemo(
    () =>
      state.students.find((s) => s.id === currentUser.id) ?? state.students[0],
    [state.students, currentUser.id]
  );

  const stats = useMemo(
    () => getStudentAttendanceStats(currentUser.id),
    [getStudentAttendanceStats, currentUser.id]
  );

  const myComplaints = useMemo(
    () => state.complaints.filter((c) => c.studentId === currentUser.id),
    [state.complaints, currentUser.id]
  );

  const myBookings = useMemo(
    () => state.bookings.filter((b) => b.userId === currentUser.id),
    [state.bookings, currentUser.id]
  );

  const myClasses = useMemo(
    () =>
      state.classes.filter((c) =>
        c.enrolledStudentIds.includes(currentUser.id)
      ),
    [state.classes, currentUser.id]
  );

  const recentAttendance = useMemo(
    () =>
      state.attendanceRecords
        .filter((r) => r.studentId === currentUser.id)
        .slice(0, 6),
    [state.attendanceRecords, currentUser.id]
  );

  const topAnnouncements = useMemo(
    () =>
      [...state.announcements]
        .filter((a) => {
          const aud = a.targetAudience ?? 'All';
          if (aud === 'Faculty') return false;
          if (a.audienceType === 'class' && a.targetClassId) {
            const cls = state.classes.find((c) => c.id === a.targetClassId);
            return Boolean(cls?.enrolledStudentIds.includes(currentUser.id));
          }
          return (
            a.department === 'All Departments' ||
            a.department === currentUser.department
          );
        })
        .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
        .slice(0, 3),
    [state.announcements, state.classes, currentUser.id, currentUser.department]
  );

  return (
    <div className="space-y-6">
      {/* Academic Profile Banner (reflects live Admin updates) */}
      {studentRecord && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B1E3B] text-cyan-300">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-[#0B1E3B]">
                {studentRecord.name}{' '}
                <span className="font-mono text-xs font-semibold text-slate-500">
                  ({studentRecord.rollNo})
                </span>
              </p>
              <p className="text-xs text-slate-500">
                {studentRecord.department} • Semester {studentRecord.semester}
                {studentRecord.sectionName
                  ? ` • Section ${studentRecord.sectionName}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge
              label={`CGPA ${studentRecord.gpa.toFixed(1)}`}
              tone="navy"
            />
            <StatusBadge
              label={studentRecord.status ?? 'Active'}
              tone={
                (studentRecord.status ?? 'Active') === 'Active'
                  ? 'emerald'
                  : 'amber'
              }
            />
          </div>
        </div>
      )}

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Overall Attendance"
          value={`${stats.percentage}%`}
          subtitle={`${stats.presentCount + stats.lateCount} of ${stats.totalSessions} sessions`}
          icon={UserCheck}
          accent={stats.percentage >= 75 ? 'cyan' : 'rose'}
          trend={stats.percentage >= 75 ? 'Good Standing' : 'Below 75%'}
        />
        <StatCard
          title="Today's Classes"
          value={myClasses.length}
          subtitle="Active semester courses"
          icon={Clock}
          accent="navy"
        />
        <StatCard
          title="Active Complaints"
          value={myComplaints.filter((c) => c.status !== 'Resolved').length}
          subtitle={`${myComplaints.filter((c) => c.status === 'Resolved').length} resolved tickets`}
          icon={MessageSquareWarning}
          accent="amber"
        />
        <StatCard
          title="Facility Bookings"
          value={myBookings.length}
          subtitle={`${myBookings.filter((b) => b.status === 'Approved').length} approved slots`}
          icon={CalendarCheck}
          accent="emerald"
        />
      </div>

      {/* Attendance Ring + Today's Timetable */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Attendance Breakdown */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0B1E3B]">
                Live Attendance Analytics
              </h2>
              <p className="text-xs text-slate-500">
                Updates instantly when faculty marks attendance
              </p>
            </div>
            <span className="rounded-full bg-cyan-50 px-2.5 py-1 text-[11px] font-bold text-cyan-700">
              Min 75%
            </span>
          </div>

          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
            <AttendanceRing percentage={stats.percentage} />
            <div className="grid flex-1 grid-cols-3 gap-2 text-center sm:text-left">
              <div className="rounded-xl bg-emerald-50 p-2.5">
                <p className="text-lg font-bold text-emerald-700">
                  {stats.presentCount}
                </p>
                <p className="text-[11px] font-medium text-emerald-600">
                  Present
                </p>
              </div>
              <div className="rounded-xl bg-cyan-50 p-2.5">
                <p className="text-lg font-bold text-cyan-700">
                  {stats.lateCount}
                </p>
                <p className="text-[11px] font-medium text-cyan-600">Late</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-2.5">
                <p className="text-lg font-bold text-rose-700">
                  {stats.absentCount}
                </p>
                <p className="text-[11px] font-medium text-rose-600">Absent</p>
              </div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4">
            <HorizontalBarChart
              max={100}
              unit="%"
              data={stats.byClass.map((c) => ({
                label: `${c.classCode} • ${c.className}`,
                value: c.percentage,
                sublabel: `${c.attended}/${c.total}`,
              }))}
            />
          </div>
        </div>

        {/* Today's Timetable */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#0B1E3B]">
                Today’s Timetable
              </h2>
              <p className="text-xs text-slate-500">
                {currentUser.department} • Scheduled Sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('assistant')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
            >
              <Bot className="h-3.5 w-3.5" />
              Ask AI Assistant
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {myClasses.map((cls) => (
              <div
                key={cls.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 transition hover:border-cyan-200 hover:bg-white"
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
                      {cls.facultyName} • {cls.days.join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-600">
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

          {/* Recent Attendance Log */}
          <div className="mt-6 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold tracking-wide text-slate-500 uppercase">
              Recent Attendance Logs
            </h3>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
              {recentAttendance.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs"
                >
                    <div>
                      <p className="font-semibold text-[#0B1E3B]">
                        {rec.classCode} • {rec.date}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {rec.sessionTopic ? `${rec.sessionTopic} • ` : ''}By{' '}
                        {rec.markedBy}
                      </p>
                    </div>
                  <StatusBadge label={rec.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Latest Announcements & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-cyan-600" />
              <h2 className="text-base font-bold text-[#0B1E3B]">
                Campus Announcements
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('announcements')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {topAnnouncements.map((ann) => (
              <div
                key={ann.id}
                className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StatusBadge label={ann.category} />
                    <span className="text-xs font-bold text-[#0B1E3B]">
                      {ann.title}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {ann.createdAt}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{ann.content}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-[#0B1E3B] to-[#133463] p-5 text-white shadow-sm lg:col-span-4">
          <div>
            <span className="inline-block rounded-full bg-cyan-500/20 px-2.5 py-1 text-[11px] font-bold text-cyan-300">
              Quick Campus Actions
            </span>
            <h3 className="mt-3 text-lg font-bold">
              Need support or a lab space?
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-300">
              Submit maintenance tickets with AI categorization or book a smart
              auditorium & study pod in seconds.
            </p>
          </div>

          <div className="mt-5 space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigateTab('complaints')}
              className="flex w-full items-center justify-between rounded-xl bg-white/10 px-4 py-3 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <span>Submit / Track Complaint</span>
              <ArrowRight className="h-4 w-4 text-cyan-300" />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('booking')}
              className="flex w-full items-center justify-between rounded-xl bg-cyan-500 px-4 py-3 text-xs font-semibold text-[#0B1E3B] transition hover:bg-cyan-400"
            >
              <span>Book a Campus Facility</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
