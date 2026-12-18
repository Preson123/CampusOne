import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCheck,
  ClipboardCheck,
  Clock,
  GraduationCap,
  History,
  Lock,
  Plus,
  Save,
  Search,
  Users,
} from 'lucide-react';
import { useCampus } from '../../context/CampusContext';
import { getTodayISO } from '../../services/campusStorage';
import { StatusBadge } from '../../components/StatusBadge';
import { DashboardCard } from '../../components/DashboardCard';
import { DataTable, type DataTableColumn } from '../../components/DataTable';
import { Dialog } from '../../components/Dialog';
import type {
  AttendanceRecord,
  AttendanceSession,
  AttendanceSessionType,
  AttendanceStatus,
  StudentMember,
} from '../../types/campus';

const SESSION_TYPES: AttendanceSessionType[] = ['Lecture', 'Lab', 'Tutorial'];

export const FacultyAttendance: React.FC = () => {
  const {
    state,
    currentUser,
    createAttendanceSession,
    markSessionAttendance,
    getStudentAttendanceStats,
    addToast,
  } = useCampus();

  const assignedClasses = useMemo(
    () => state.classes.filter((c) => c.facultyId === currentUser.id),
    [state.classes, currentUser.id]
  );

  const [selectedClassId, setSelectedClassId] = useState(
    assignedClasses[0]?.id ?? ''
  );
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [sessionTopic, setSessionTopic] = useState('');
  const [sessionTimeSlot, setSessionTimeSlot] = useState(
    assignedClasses[0]?.timeSlot ?? '09:00 AM - 10:15 AM'
  );
  const [sessionType, setSessionType] =
    useState<AttendanceSessionType>('Lecture');
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [allowEditExisting, setAllowEditExisting] = useState(false);

  const [activeSubTab, setActiveSubTab] = useState<
    'mark' | 'records' | 'students'
  >('mark');
  const [recordFilterClass, setRecordFilterClass] = useState('All');
  const [studentSearch, setStudentSearch] = useState('');
  const [inspectedStudent, setInspectedStudent] = useState<StudentMember | null>(
    null
  );

  const selectedClass = useMemo(
    () =>
      assignedClasses.find((c) => c.id === selectedClassId) ??
      assignedClasses[0],
    [assignedClasses, selectedClassId]
  );

  const facultySessions: AttendanceSession[] = useMemo(() => {
    const classIds = new Set(assignedClasses.map((c) => c.id));
    return (state.attendanceSessions ?? []).filter((s) =>
      classIds.has(s.classId)
    );
  }, [state.attendanceSessions, assignedClasses]);

  const classSessions = useMemo(() => {
    if (!selectedClass) return [];
    return facultySessions.filter((s) => s.classId === selectedClass.id);
  }, [facultySessions, selectedClass]);

  const activeSession = useMemo(() => {
    if (selectedSessionId) {
      const found = facultySessions.find((s) => s.id === selectedSessionId);
      if (found) return found;
    }
    return classSessions[0] ?? null;
  }, [facultySessions, classSessions, selectedSessionId]);

  const activeClassForMarking = useMemo(() => {
    if (activeSession) {
      return (
        assignedClasses.find((c) => c.id === activeSession.classId) ??
        selectedClass
      );
    }
    return selectedClass;
  }, [activeSession, assignedClasses, selectedClass]);

  const enrolledStudents = useMemo(() => {
    if (!activeClassForMarking) return [];
    return state.students.filter((s) =>
      activeClassForMarking.enrolledStudentIds.includes(s.id)
    );
  }, [state.students, activeClassForMarking]);

  const [draftStatuses, setDraftStatuses] = useState<
    Record<string, AttendanceStatus>
  >({});

  const sessionAlreadyRecorded = useMemo(() => {
    if (!activeSession) return false;
    return state.attendanceRecords.some((r) => r.sessionId === activeSession.id);
  }, [state.attendanceRecords, activeSession]);

  // Sync default time slot when changing selected class
  useEffect(() => {
    if (selectedClass) {
      setSessionTimeSlot(selectedClass.timeSlot);
    }
  }, [selectedClass]);

  // Sync draft statuses when active session or stored records change
  useEffect(() => {
    if (!activeClassForMarking) return;
    const next: Record<string, AttendanceStatus> = {};
    for (const student of enrolledStudents) {
      const existing = activeSession
        ? state.attendanceRecords.find(
            (r) =>
              r.sessionId === activeSession.id && r.studentId === student.id
          )
        : undefined;
      next[student.id] = existing?.status ?? 'present';
    }
    setDraftStatuses(next);
    setAllowEditExisting(false);
  }, [activeSession, activeClassForMarking, enrolledStudents, state.attendanceRecords]);

  const handleSetAll = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    enrolledStudents.forEach((s) => {
      next[s.id] = status;
    });
    setDraftStatuses(next);
  };

  const handleCreateSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClass) return;
    const res = createAttendanceSession({
      classId: selectedClass.id,
      date: selectedDate,
      timeSlot: sessionTimeSlot,
      topic: sessionTopic,
      sessionType,
    });
    if (res.ok && res.data) {
      setSelectedSessionId(res.data.id);
      setSessionTopic('');
      setAllowEditExisting(false);
    }
  };

  const handleSaveAttendance = () => {
    if (!activeSession) {
      addToast({
        title: 'Create or select a session first',
        description:
          'Start a session with a topic and date before marking student attendance.',
        variant: 'warning',
      });
      return;
    }
    const entries = enrolledStudents.map((s) => ({
      studentId: s.id,
      studentName: s.name,
      status: draftStatuses[s.id] ?? 'present',
    }));
    const res = markSessionAttendance(activeSession.id, entries, {
      allowUpdate: allowEditExisting,
    });
    if (res.ok) {
      setAllowEditExisting(false);
    }
  };

  const filteredRecords = useMemo(() => {
    return state.attendanceRecords.filter(
      (r) => recordFilterClass === 'All' || r.classId === recordFilterClass
    );
  }, [state.attendanceRecords, recordFilterClass]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return state.students.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q)
    );
  }, [state.students, studentSearch]);

  const markColumns: DataTableColumn<StudentMember>[] = [
    {
      key: 'rollNo',
      header: 'Roll No',
      sortValue: (s) => s.rollNo,
      render: (s) => (
        <span className="font-mono text-xs font-semibold text-slate-600">
          {s.rollNo}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Student Name',
      sortValue: (s) => s.name,
      render: (s) => (
        <div>
          <p className="font-semibold text-[#0B1E3B]">{s.name}</p>
          <p className="text-[11px] text-slate-400">{s.email}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      sortValue: (s) => s.department,
      render: (s) => <span className="text-xs text-slate-600">{s.department}</span>,
    },
    {
      key: 'overall',
      header: 'Live Overall %',
      sortValue: (s) => getStudentAttendanceStats(s.id).percentage,
      render: (s) => {
        const stats = getStudentAttendanceStats(s.id);
        return (
          <StatusBadge
            label={`${stats.percentage}%`}
            tone={stats.percentage >= 75 ? 'emerald' : 'rose'}
          />
        );
      },
    },
    {
      key: 'status',
      header: 'Mark Status',
      align: 'right',
      render: (student) => {
        const currentStatus = draftStatuses[student.id] ?? 'present';
        return (
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
            {(['present', 'late', 'absent'] as AttendanceStatus[]).map((status) => {
              const active = currentStatus === status;
              const activeStyle =
                status === 'present'
                  ? 'bg-emerald-600 text-white'
                  : status === 'late'
                    ? 'bg-cyan-600 text-white'
                    : 'bg-rose-600 text-white';

              return (
                <button
                  key={status}
                  type="button"
                  onClick={() =>
                    setDraftStatuses((prev) => ({
                      ...prev,
                      [student.id]: status,
                    }))
                  }
                  className={`rounded-lg px-3 py-1 text-xs font-semibold capitalize transition ${
                    active ? activeStyle : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {status}
                </button>
              );
            })}
          </div>
        );
      },
    },
  ];

  const recordColumns: DataTableColumn<AttendanceRecord>[] = [
    {
      key: 'date',
      header: 'Date',
      sortValue: (r) => r.date,
      render: (r) => (
        <span className="font-mono text-xs text-slate-600">{r.date}</span>
      ),
    },
    {
      key: 'course',
      header: 'Course',
      sortValue: (r) => r.classCode,
      render: (r) => (
        <div>
          <span className="font-bold text-[#0B1E3B]">{r.classCode}</span>{' '}
          <span className="text-xs text-slate-500">{r.className}</span>
        </div>
      ),
    },
    {
      key: 'student',
      header: 'Student',
      sortValue: (r) => r.studentName,
      render: (r) => (
        <span className="font-medium text-slate-800">{r.studentName}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge label={r.status} />,
    },
    {
      key: 'markedBy',
      header: 'Marked By',
      render: (r) => (
        <span className="text-xs text-slate-500">
          {r.markedBy} • {r.markedAt}
        </span>
      ),
    },
  ];

  const studentColumns: DataTableColumn<StudentMember>[] = [
    {
      key: 'rollNo',
      header: 'Roll No',
      sortValue: (s) => s.rollNo,
      render: (s) => (
        <span className="font-mono text-xs font-semibold text-slate-600">
          {s.rollNo}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Student',
      sortValue: (s) => s.name,
      render: (s) => (
        <div>
          <p className="font-semibold text-[#0B1E3B]">{s.name}</p>
          <p className="text-[11px] text-slate-400">{s.email}</p>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Department',
      sortValue: (s) => s.department,
      render: (s) => <span className="text-xs text-slate-600">{s.department}</span>,
    },
    {
      key: 'semester',
      header: 'Sem',
      sortValue: (s) => s.semester,
      render: (s) => (
        <span className="text-xs text-slate-600">Sem {s.semester}</span>
      ),
    },
    {
      key: 'gpa',
      header: 'CGPA',
      sortValue: (s) => s.gpa,
      render: (s) => (
        <span className="font-semibold text-[#0B1E3B]">{s.gpa.toFixed(1)}</span>
      ),
    },
    {
      key: 'attendance',
      header: 'Attendance %',
      sortValue: (s) => getStudentAttendanceStats(s.id).percentage,
      render: (s) => {
        const stats = getStudentAttendanceStats(s.id);
        return (
          <StatusBadge
            label={`${stats.percentage}% (${stats.presentCount + stats.lateCount}/${stats.totalSessions})`}
            tone={stats.percentage >= 75 ? 'emerald' : 'rose'}
          />
        );
      },
    },
  ];

  const inspectedStats = useMemo(
    () => (inspectedStudent ? getStudentAttendanceStats(inspectedStudent.id) : null),
    [inspectedStudent, getStudentAttendanceStats]
  );

  return (
    <div className="space-y-6">
      {/* Sub-navigation pills */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveSubTab('mark')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeSubTab === 'mark'
                ? 'bg-[#0B1E3B] text-cyan-300'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <ClipboardCheck className="h-4 w-4" />
            Mark Attendance
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('records')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeSubTab === 'records'
                ? 'bg-[#0B1E3B] text-cyan-300'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <History className="h-4 w-4" />
            Attendance Records ({state.attendanceRecords.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('students')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeSubTab === 'students'
                ? 'bg-[#0B1E3B] text-cyan-300'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Users className="h-4 w-4" />
            Student List ({state.students.length})
          </button>
        </div>

        <span className="text-xs font-medium text-slate-500">
          Updates reflect immediately in Student Portal
        </span>
      </div>

      {/* TAB 1: Create Session & Mark Attendance */}
      {activeSubTab === 'mark' && selectedClass && (
        <div className="space-y-6">
          {/* Step 1: Create New Attendance Session */}
          <DashboardCard
            title="1. Create Attendance Session"
            subtitle="Open a new lecture, lab, or tutorial roll-call session for your assigned course"
            icon={Plus}
          >
            <form
              onSubmit={handleCreateSession}
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12"
            >
              <div className="lg:col-span-3">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Assigned Course
                </label>
                <select
                  value={selectedClass.id}
                  onChange={(e) => {
                    setSelectedClassId(e.target.value);
                    setSelectedSessionId('');
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-cyan-500"
                >
                  {assignedClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Calendar className="h-3.5 w-3.5 text-cyan-600" />
                  Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Clock className="h-3.5 w-3.5 text-cyan-600" />
                  Time Slot
                </label>
                <input
                  type="text"
                  value={sessionTimeSlot}
                  onChange={(e) => setSessionTimeSlot(e.target.value)}
                  placeholder="09:00 AM - 10:15 AM"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
                  required
                />
              </div>

              <div className="lg:col-span-2">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Session Type
                </label>
                <select
                  value={sessionType}
                  onChange={(e) =>
                    setSessionType(e.target.value as AttendanceSessionType)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
                >
                  {SESSION_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3">
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Session Topic *
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sessionTopic}
                    onChange={(e) => setSessionTopic(e.target.value)}
                    placeholder="e.g., Consensus Algorithms"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-cyan-500"
                    required
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-cyan-700"
                  >
                    <Plus className="h-4 w-4" />
                    Create
                  </button>
                </div>
              </div>
            </form>
          </DashboardCard>

          {/* Step 2: Select Session & Mark Students */}
          <DashboardCard>
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-5">
              <div className="flex-1 space-y-2 lg:max-w-xl">
                <label className="block text-xs font-semibold text-slate-700">
                  2. Active Attendance Session ({classSessions.length} for{' '}
                  {selectedClass.code})
                </label>
                <select
                  value={activeSession?.id ?? ''}
                  onChange={(e) => setSelectedSessionId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium outline-none focus:border-cyan-500"
                >
                  {classSessions.length === 0 ? (
                    <option value="">
                      No sessions yet — create one above
                    </option>
                  ) : (
                    classSessions.map((ses) => (
                      <option key={ses.id} value={ses.id}>
                        [{ses.status}] {ses.date} • {ses.timeSlot} — {ses.topic}{' '}
                        ({ses.sessionType})
                      </option>
                    ))
                  )}
                </select>
                {activeSession && (
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <StatusBadge
                      label={activeSession.status}
                      tone={activeSession.status === 'Saved' ? 'emerald' : 'cyan'}
                    />
                    <span>
                      {activeSession.classCode} • {activeSession.sessionType} •{' '}
                      <strong>{activeSession.topic}</strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {sessionAlreadyRecorded && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800">
                    <input
                      type="checkbox"
                      checked={allowEditExisting}
                      onChange={(e) => setAllowEditExisting(e.target.checked)}
                      className="h-3.5 w-3.5 accent-amber-600"
                    />
                    Edit Existing Attendance
                  </label>
                )}
                <button
                  type="button"
                  onClick={() => handleSetAll('present')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  <CheckCheck className="h-4 w-4" />
                  Mark All Present
                </button>
                <button
                  type="button"
                  disabled={
                    !activeSession ||
                    (sessionAlreadyRecorded && !allowEditExisting)
                  }
                  onClick={handleSaveAttendance}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-semibold shadow-sm transition ${
                    !activeSession ||
                    (sessionAlreadyRecorded && !allowEditExisting)
                      ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                      : 'bg-[#0B1E3B] text-white hover:bg-[#132E57]'
                  }`}
                >
                  <Save className="h-4 w-4 text-cyan-400" />
                  {sessionAlreadyRecorded && allowEditExisting
                    ? 'Update Attendance'
                    : 'Save Attendance'}
                </button>
              </div>
            </div>

            {sessionAlreadyRecorded && !allowEditExisting && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-800">
                <Lock className="h-4 w-4 shrink-0" />
                <span>
                  Attendance for this session is already saved. Create a new
                  session above or check <strong>Edit Existing Attendance</strong>{' '}
                  to modify records.
                </span>
              </div>
            )}

            <div className="mt-5">
              <DataTable
                data={enrolledStudents}
                columns={markColumns}
                keyExtractor={(s) => s.id}
                emptyTitle="No enrolled students"
                emptyDescription="No students are currently assigned to this course."
              />
            </div>
          </DashboardCard>
        </div>
      )}

      {/* TAB 2: Attendance Records */}
      {activeSubTab === 'records' && (
        <DashboardCard
          title="Recorded Attendance Ledger"
          subtitle="Complete audit history of submitted class sessions"
          icon={History}
          headerRight={
            <select
              value={recordFilterClass}
              onChange={(e) => setRecordFilterClass(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold outline-none focus:border-cyan-500"
            >
              <option value="All">All Courses</option>
              {state.classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          }
        >
          <DataTable
            data={filteredRecords}
            columns={recordColumns}
            keyExtractor={(r) => r.id}
            minWidthClass="min-w-[640px]"
            emptyTitle="No attendance logs found"
            emptyDescription="Submit a roll call in Mark Attendance to populate this ledger."
          />
        </DashboardCard>
      )}

      {/* TAB 3: Student List */}
      {activeSubTab === 'students' && (
        <DashboardCard
          title="Campus Student Roster"
          subtitle="Click any student row to inspect course-by-course attendance"
          icon={Users}
          headerRight={
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={studentSearch}
                onChange={(e) => setStudentSearch(e.target.value)}
                placeholder="Search student or roll no..."
                className="rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs outline-none focus:border-cyan-500 focus:bg-white"
              />
            </div>
          }
        >
          <DataTable
            data={filteredStudents}
            columns={studentColumns}
            keyExtractor={(s) => s.id}
            minWidthClass="min-w-[640px]"
            onRowClick={(st) => setInspectedStudent(st)}
            emptyTitle="No matching students"
            emptyDescription="Try clearing the search term."
          />
        </DashboardCard>
      )}

      {/* Student Attendance Breakdown Dialog */}
      <Dialog
        open={inspectedStudent !== null}
        onClose={() => setInspectedStudent(null)}
        title={inspectedStudent?.name ?? 'Student Details'}
        subtitle={
          inspectedStudent
            ? `${inspectedStudent.rollNo} • ${inspectedStudent.department} • Sem ${inspectedStudent.semester}`
            : undefined
        }
        icon={GraduationCap}
      >
        {inspectedStudent && inspectedStats && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-lg font-bold text-emerald-700">
                  {inspectedStats.presentCount}
                </p>
                <p className="text-[11px] font-medium text-emerald-600">Present</p>
              </div>
              <div className="rounded-xl bg-cyan-50 p-3">
                <p className="text-lg font-bold text-cyan-700">
                  {inspectedStats.lateCount}
                </p>
                <p className="text-[11px] font-medium text-cyan-600">Late</p>
              </div>
              <div className="rounded-xl bg-rose-50 p-3">
                <p className="text-lg font-bold text-rose-700">
                  {inspectedStats.absentCount}
                </p>
                <p className="text-[11px] font-medium text-rose-600">Absent</p>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                Course Breakdown
              </p>
              {inspectedStats.byClass.map((cls) => (
                <div
                  key={cls.classId}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#0B1E3B]">
                      {cls.classCode} — {cls.className}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {cls.attended} / {cls.total} sessions attended
                    </p>
                  </div>
                  <StatusBadge
                    label={`${cls.percentage}%`}
                    tone={cls.percentage >= 75 ? 'emerald' : 'rose'}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
};
