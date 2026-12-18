import { formatTimestampNow } from './campusStorage';
import type {
  Announcement,
  AnnouncementAudience,
  AnnouncementAudienceType,
  AnnouncementCategory,
  AttendanceRecord,
  AttendanceSession,
  AttendanceSessionType,
  AttendanceStatus,
  CampusNotification,
  CampusState,
  Complaint,
  ComplaintStatus,
  CourseClass,
  Role,
  ServiceResult,
  StudentMember,
  UserProfile,
} from '../types/campus';

export interface CreateSessionInput {
  classId: string;
  date: string;
  timeSlot: string;
  topic: string;
  sessionType: AttendanceSessionType;
}

export interface SessionAttendanceEntry {
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
}

export interface MarkSessionAttendanceInput {
  sessionId: string;
  entries: SessionAttendanceEntry[];
  allowUpdate?: boolean;
}

export interface PublishAnnouncementInput {
  title: string;
  content: string;
  category: AnnouncementCategory;
  department: string;
  audienceType?: AnnouncementAudienceType;
  targetClassId?: string;
  targetAudience?: AnnouncementAudience;
  eventDate?: string;
  pinned?: boolean;
}

export function makeNotification(
  title: string,
  message: string,
  targetRoles: Role[],
  type: CampusNotification['type'] = 'info',
  options?: {
    targetUserId?: string;
    targetDepartments?: string[];
    linkTab?: string;
  }
): CampusNotification {
  return {
    id: `NTF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    message,
    targetRoles,
    targetUserId: options?.targetUserId,
    targetDepartments: options?.targetDepartments,
    readBy: [],
    readByIds: [],
    type,
    linkTab: options?.linkTab,
    createdAt: formatTimestampNow(),
  };
}

export function isAdminActor(actor: Pick<UserProfile, 'role'>): boolean {
  return actor.role === 'admin';
}

export function getAssignedClasses(
  classes: CourseClass[],
  facultyId: string
): CourseClass[] {
  return classes.filter((c) => c.facultyId === facultyId);
}

export function getEnrolledStudents(
  students: StudentMember[],
  courseClass: CourseClass
): StudentMember[] {
  const enrolled = new Set(courseClass.enrolledStudentIds);
  return students.filter((s) => enrolled.has(s.id));
}

export function getFacultyRosterStudents(
  students: StudentMember[],
  classes: CourseClass[],
  facultyId: string
): StudentMember[] {
  const assigned = getAssignedClasses(classes, facultyId);
  const idSet = new Set<string>();
  assigned.forEach((cls) =>
    cls.enrolledStudentIds.forEach((id) => idSet.add(id))
  );
  return students.filter((s) => idSet.has(s.id));
}

export function getSubjectAttendanceForStudent(
  records: AttendanceRecord[],
  classId: string,
  studentId: string
): {
  total: number;
  present: number;
  late: number;
  absent: number;
  attended: number;
  percentage: number;
} {
  const matching = records.filter(
    (r) => r.classId === classId && r.studentId === studentId
  );
  const present = matching.filter((r) => r.status === 'present').length;
  const late = matching.filter((r) => r.status === 'late').length;
  const absent = matching.filter((r) => r.status === 'absent').length;
  const total = matching.length;
  const attended = present + late;
  const percentage = total === 0 ? 100 : Math.round((attended / total) * 100);
  return { total, present, late, absent, attended, percentage };
}

export function getClassAttendanceSummary(
  records: AttendanceRecord[],
  courseClass: CourseClass
): {
  totalRecords: number;
  present: number;
  late: number;
  absent: number;
  percentage: number;
} {
  const matching = records.filter((r) => r.classId === courseClass.id);
  const present = matching.filter((r) => r.status === 'present').length;
  const late = matching.filter((r) => r.status === 'late').length;
  const absent = matching.filter((r) => r.status === 'absent').length;
  const totalRecords = matching.length;
  const percentage =
    totalRecords === 0 ? 100 : Math.round(((present + late) / totalRecords) * 100);
  return { totalRecords, present, late, absent, percentage };
}

export function canFacultyManageClass(
  courseClass: CourseClass,
  actor: Pick<UserProfile, 'id' | 'role'>
): boolean {
  if (actor.role === 'admin') return true;
  if (actor.role !== 'faculty') return false;
  return courseClass.facultyId === actor.id;
}

export function canFacultyEditSession(
  session: AttendanceSession,
  actor: Pick<UserProfile, 'id' | 'role'>
): boolean {
  if (actor.role === 'admin') return true;
  if (actor.role !== 'faculty') return false;
  return session.facultyId === actor.id;
}

export function createAttendanceSessionPure(
  state: CampusState,
  actor: UserProfile,
  input: CreateSessionInput
): ServiceResult<{ state: CampusState; session: AttendanceSession }> {
  if (actor.role === 'student') {
    return {
      ok: false,
      error: 'Permission denied: Students cannot create attendance sessions.',
    };
  }

  const targetClass = state.classes.find((c) => c.id === input.classId);
  if (!targetClass) {
    return { ok: false, error: 'Selected class was not found.' };
  }

  if (actor.role === 'faculty' && targetClass.facultyId !== actor.id) {
    return {
      ok: false,
      error: `Permission denied: You are not assigned to ${targetClass.code} (${targetClass.name}).`,
    };
  }

  const date = input.date.trim();
  const timeSlot = input.timeSlot.trim() || targetClass.timeSlot;
  const topic = input.topic.trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return { ok: false, error: 'Select a valid session date (YYYY-MM-DD).' };
  }
  if (topic.length < 3) {
    return {
      ok: false,
      error: 'Please provide a session topic (at least 3 characters).',
    };
  }

  const duplicateSession = (state.attendanceSessions ?? []).find(
    (s) =>
      s.classId === targetClass.id &&
      s.date === date &&
      s.timeSlot.trim().toLowerCase() === timeSlot.toLowerCase()
  );

  if (duplicateSession) {
    return {
      ok: false,
      error: `An attendance session for ${targetClass.code} on ${date} (${timeSlot}) already exists.`,
    };
  }

  const session: AttendanceSession = {
    id: `SES-${targetClass.code}-${date}-${Date.now().toString().slice(-4)}`,
    classId: targetClass.id,
    classCode: targetClass.code,
    className: targetClass.name,
    facultyId: targetClass.facultyId,
    facultyName: targetClass.facultyName,
    date,
    timeSlot,
    topic,
    sessionType: input.sessionType,
    createdBy: actor.name,
    createdAt: formatTimestampNow(),
    status: 'Open',
  };

  return {
    ok: true,
    data: {
      session,
      state: {
        ...state,
        attendanceSessions: [session, ...(state.attendanceSessions ?? [])],
      },
    },
  };
}

export function markSessionAttendancePure(
  state: CampusState,
  actor: UserProfile,
  input: MarkSessionAttendanceInput
): ServiceResult<{ state: CampusState; records: AttendanceRecord[] }> {
  if (actor.role === 'student') {
    return {
      ok: false,
      error: 'Permission denied: Students cannot mark or edit attendance.',
    };
  }

  const session = (state.attendanceSessions ?? []).find((s) => s.id === input.sessionId);
  if (!session) {
    return { ok: false, error: 'Selected attendance session was not found.' };
  }

  const targetClass = state.classes.find((c) => c.id === session.classId);
  if (!targetClass) {
    return { ok: false, error: 'Course class for this session was not found.' };
  }

  if (
    actor.role === 'faculty' &&
    (targetClass.facultyId !== actor.id || session.facultyId !== actor.id)
  ) {
    return {
      ok: false,
      error: `Permission denied: You cannot mark or modify attendance for ${targetClass.code} assigned to ${targetClass.facultyName}.`,
    };
  }

  if (input.entries.length === 0) {
    return { ok: false, error: 'No student entries provided for attendance.' };
  }

  // Prevent duplicate student entries in the same submission payload
  const seenStudentIds = new Set<string>();
  const enrolledSet = new Set(targetClass.enrolledStudentIds);
  for (const entry of input.entries) {
    if (seenStudentIds.has(entry.studentId)) {
      return {
        ok: false,
        error: `Duplicate attendance prevented: ${entry.studentName} appears more than once in this session submission.`,
      };
    }
    seenStudentIds.add(entry.studentId);

    if (!enrolledSet.has(entry.studentId)) {
      return {
        ok: false,
        error: `${entry.studentName} is not enrolled in ${targetClass.code}.`,
      };
    }
  }

  const existingForSession = state.attendanceRecords.filter(
    (r) => r.sessionId === session.id
  );

  // Prevent faculty from overwriting another faculty member's records
  if (
    actor.role === 'faculty' &&
    existingForSession.some((r) => r.markedById && r.markedById !== actor.id)
  ) {
    return {
      ok: false,
      error:
        'Permission denied: Cannot edit attendance records created by another faculty member.',
    };
  }

  // Prevent duplicate attendance for the same student and session
  if (!input.allowUpdate) {
    const duplicateExisting = existingForSession.find((r) =>
      seenStudentIds.has(r.studentId)
    );
    if (duplicateExisting) {
      return {
        ok: false,
        error: `Duplicate attendance prevented: attendance for ${duplicateExisting.studentName} is already recorded for this session (${session.date} • ${session.timeSlot}). Enable "Edit Existing Attendance" to update.`,
      };
    }
  }

  const timestamp = formatTimestampNow();
  const newRecords: AttendanceRecord[] = input.entries.map((entry) => ({
    id: `ATT-${Date.now()}-${Math.random().toString(36).slice(2, 5)}-${entry.studentId}`,
    sessionId: session.id,
    sessionTopic: session.topic,
    classId: targetClass.id,
    classCode: targetClass.code,
    className: targetClass.name,
    date: session.date,
    studentId: entry.studentId,
    studentName: entry.studentName,
    status: entry.status,
    markedById: actor.id,
    markedBy: actor.name,
    markedAt: timestamp,
  }));

  const retained = state.attendanceRecords.filter(
    (r) => !(r.sessionId === session.id && seenStudentIds.has(r.studentId))
  );

  const updatedSessions = (state.attendanceSessions ?? []).map((s) =>
    s.id === session.id ? { ...s, status: 'Saved' as const } : s
  );

  const presentCount = input.entries.filter((e) => e.status === 'present').length;
  const ntf = makeNotification(
    `Attendance Updated: ${targetClass.code}`,
    `${actor.name} marked ${session.topic} (${session.date}) — ${presentCount}/${input.entries.length} present.`,
    ['student', 'admin'],
    'info',
    { linkTab: 'overview' }
  );

  return {
    ok: true,
    data: {
      records: newRecords,
      state: {
        ...state,
        attendanceSessions: updatedSessions,
        attendanceRecords: [...newRecords, ...retained],
        notifications: [ntf, ...state.notifications].slice(0, 30),
      },
    },
  };
}

export function canMutateAnnouncement(
  announcement: Announcement,
  actor: Pick<UserProfile, 'id' | 'role'>
): boolean {
  if (actor.role === 'admin') return true;
  if (actor.role === 'faculty') return announcement.authorId === actor.id;
  return false;
}

export function isAnnouncementVisibleToStudent(
  announcement: Announcement,
  student: Pick<StudentMember, 'id' | 'department'>,
  classes: CourseClass[]
): boolean {
  if (announcement.targetAudience === 'Faculty') {
    return false;
  }

  const audType: AnnouncementAudienceType =
    announcement.audienceType ??
    (announcement.targetClassId
      ? 'class'
      : announcement.department === 'All Departments'
        ? 'all'
        : 'department');

  if (audType === 'all') {
    return true;
  }

  if (audType === 'class' && announcement.targetClassId) {
    const cls = classes.find((c) => c.id === announcement.targetClassId);
    return Boolean(cls?.enrolledStudentIds.includes(student.id));
  }

  return announcement.department === student.department;
}

export function publishAnnouncementPure(
  state: CampusState,
  actor: UserProfile,
  input: PublishAnnouncementInput
): ServiceResult<{ state: CampusState; announcement: Announcement }> {
  if (actor.role === 'student') {
    return {
      ok: false,
      error: 'Permission denied: Students cannot publish announcements.',
    };
  }

  const title = input.title.trim();
  const content = input.content.trim();
  if (title.length < 4) {
    return { ok: false, error: 'Headline must be at least 4 characters.' };
  }
  if (content.length < 10) {
    return {
      ok: false,
      error: 'Announcement body must be at least 10 characters.',
    };
  }

  const resolvedAudienceType: AnnouncementAudienceType =
    input.audienceType ??
    (input.targetClassId
      ? 'class'
      : input.department === 'All Departments'
        ? 'all'
        : 'department');

  if (actor.role === 'faculty' && resolvedAudienceType === 'all') {
    return {
      ok: false,
      error:
        'Campus-wide broadcasts are restricted to Admin. Select an assigned class or department.',
    };
  }

  let resolvedDepartment = input.department.trim() || actor.department;
  let targetClassCode: string | undefined;
  let targetLabel = resolvedDepartment;

  if (resolvedAudienceType === 'class') {
    const cls = state.classes.find((c) => c.id === input.targetClassId);
    if (!cls) {
      return { ok: false, error: 'Selected target class was not found.' };
    }
    if (actor.role === 'faculty' && cls.facultyId !== actor.id) {
      return {
        ok: false,
        error: `Permission denied: You can only publish class announcements to your assigned classes.`,
      };
    }
    resolvedDepartment = cls.department;
    targetClassCode = cls.code;
    targetLabel = `${cls.code} • ${cls.name}`;
  } else if (resolvedAudienceType === 'all') {
    resolvedDepartment = 'All Departments';
    targetLabel = 'All Departments';
  }

  const announcement: Announcement = {
    id: `ANN-${Date.now().toString().slice(-4)}`,
    title,
    content,
    category: input.category,
    authorId: actor.id,
    authorName: actor.name,
    authorRole: actor.role,
    department: resolvedDepartment,
    audienceType: resolvedAudienceType,
    targetClassId:
      resolvedAudienceType === 'class' ? input.targetClassId : undefined,
    targetClassCode,
    targetLabel,
    targetAudience: input.targetAudience ?? (resolvedAudienceType === 'class' ? 'Student' : 'All'),
    eventDate: input.eventDate || undefined,
    createdAt: formatTimestampNow(),
    pinned: Boolean(input.pinned),
  };

  const ntf = makeNotification(
    `New ${announcement.category} Announcement`,
    `${actor.name} (${targetLabel}): ${announcement.title}`,
    announcement.targetAudience === 'Student'
      ? ['student', 'admin']
      : announcement.targetAudience === 'Faculty'
        ? ['faculty', 'admin']
        : ['student', 'faculty', 'admin'],
    announcement.category === 'Urgent' ? 'warning' : 'info',
    {
      targetDepartments:
        announcement.department !== 'All Departments'
          ? [announcement.department]
          : undefined,
      linkTab: 'announcements',
    }
  );

  return {
    ok: true,
    data: {
      announcement,
      state: {
        ...state,
        announcements: [announcement, ...state.announcements],
        notifications: [ntf, ...state.notifications].slice(0, 30),
      },
    },
  };
}

export function isComplaintAssignedToFaculty(
  complaint: Complaint,
  faculty: Pick<UserProfile, 'id' | 'name'>
): boolean {
  if (complaint.assignedFacultyId) {
    return complaint.assignedFacultyId === faculty.id;
  }
  return Boolean(
    complaint.assignedTo &&
      complaint.assignedTo.trim().toLowerCase() ===
        faculty.name.trim().toLowerCase()
  );
}

export function getComplaintsForActor(
  complaints: Complaint[],
  actor: Pick<UserProfile, 'id' | 'name' | 'role'>
): Complaint[] {
  if (actor.role === 'admin') return complaints;
  if (actor.role === 'faculty') {
    return complaints.filter((c) => isComplaintAssignedToFaculty(c, actor));
  }
  return complaints.filter((c) => c.studentId === actor.id);
}

export function canReviewComplaint(
  complaint: Complaint,
  actor: Pick<UserProfile, 'id' | 'name' | 'role'>
): boolean {
  if (actor.role === 'admin') return true;
  if (actor.role === 'faculty') {
    return isComplaintAssignedToFaculty(complaint, actor);
  }
  return false;
}

export function updateComplaintStatusPure(
  state: CampusState,
  actor: UserProfile,
  complaintId: string,
  status: ComplaintStatus,
  note?: string
): ServiceResult<{ state: CampusState; complaint: Complaint }> {
  const target = state.complaints.find((c) => c.id === complaintId);
  if (!target) {
    return { ok: false, error: `Complaint ${complaintId} not found.` };
  }

  if (!canReviewComplaint(target, actor)) {
    return {
      ok: false,
      error:
        'Permission denied: Faculty can only review and update complaints assigned to them.',
    };
  }

  const now = formatTimestampNow();
  const cleanNote =
    note !== undefined && note.trim() !== '' ? note.trim() : undefined;

  const updatedComplaint: Complaint = {
    ...target,
    status,
    updatedAt: now,
    reviewedBy: actor.name,
    adminNote: cleanNote ?? target.adminNote,
    statusHistory: [
      ...(target.statusHistory ?? []),
      {
        status,
        timestamp: now,
        updatedBy: actor.name,
        role: actor.role,
        note: cleanNote,
      },
    ],
  };

  const ntf = makeNotification(
    `Complaint ${complaintId} ${status}`,
    `${actor.name} updated "${target.title}" to ${status}.`,
    ['student', 'faculty', 'admin'],
    status === 'Resolved' ? 'success' : 'info',
    { targetUserId: target.studentId, linkTab: 'complaints' }
  );

  return {
    ok: true,
    data: {
      complaint: updatedComplaint,
      state: {
        ...state,
        complaints: state.complaints.map((c) =>
          c.id === complaintId ? updatedComplaint : c
        ),
        notifications: [ntf, ...state.notifications].slice(0, 30),
      },
    },
  };
}
