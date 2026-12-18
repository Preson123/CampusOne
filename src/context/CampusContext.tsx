import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ROLE_PROFILES,
  STORAGE_KEY,
  createInitialCampusState,
  formatTimestampNow,
  loadCampusState,
  saveCampusState,
} from '../services/campusStorage';
import {
  type CreateSessionInput,
  type PublishAnnouncementInput,
  type SessionAttendanceEntry,
  canMutateAnnouncement,
  createAttendanceSessionPure,
  isAdminActor,
  makeNotification,
  markSessionAttendancePure,
  publishAnnouncementPure,
  updateComplaintStatusPure,
} from '../services/campusLogic';
import type {
  Announcement,
  AttendanceRecord,
  AttendanceSession,
  AttendanceStatus,
  BookingStatus,
  CampusNotification,
  CampusState,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  CourseClass,
  Department,
  Facility,
  FacilityStatus,
  Role,
  Semester,
  SemesterStatus,
  ServiceResult,
  StudentMember,
  Subject,
  SubjectType,
  ToastMessage,
  UserProfile,
} from '../types/campus';

export interface AttendanceInput {
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
}

export interface ComplaintInput {
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  location: string;
  imageUrl?: string;
  imageName?: string;
  assignedClassId?: string;
}

export interface BookingInput {
  facilityId: string;
  date: string;
  timeSlot: string;
  purpose: string;
  attendees: number;
}

export interface DepartmentInput {
  code: string;
  name: string;
  head: string;
  studentCount: number;
  facultyCount: number;
  labsCount: number;
  building: string;
}

export interface SemesterInput {
  number: number;
  name: string;
  academicYear: string;
  status: SemesterStatus;
  startDate: string;
  endDate: string;
}

export interface SubjectInput {
  code: string;
  name: string;
  department: string;
  semester: number;
  credits: number;
  type: SubjectType;
  assignedFacultyId?: string;
}

export interface CourseClassInput {
  code: string;
  name: string;
  department: string;
  semester?: number;
  subjectId?: string;
  sectionId?: string;
  facultyId: string;
  room: string;
  timeSlot: string;
  credits?: number;
  days: string[];
  enrolledStudentIds: string[];
}

export interface FacilityInput {
  name: string;
  type: string;
  location: string;
  capacity: number;
  amenities: string[];
  availableSlots: string[];
  status: FacilityStatus;
}

export interface StudentAttendanceStats {
  percentage: number;
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  byClass: Array<{
    classId: string;
    classCode: string;
    className: string;
    facultyName: string;
    room: string;
    timeSlot: string;
    credits: number;
    total: number;
    attended: number;
    percentage: number;
  }>;
}

interface CampusContextValue {
  state: CampusState;
  currentUser: UserProfile;
  currentStudentProfile?: StudentMember;
  toasts: ToastMessage[];
  visibleNotifications: CampusNotification[];
  unreadNotificationCount: number;
  isNotificationRead: (notification: CampusNotification) => boolean;
  addToast: (toast: Omit<ToastMessage, 'id'>) => void;
  dismissToast: (id: string) => void;
  loginAs: (role: Role) => void;
  switchRole: (role: Role) => void;
  logout: () => void;
  resetDemoData: () => void;
  createAttendanceSession: (
    input: CreateSessionInput
  ) => ServiceResult<AttendanceSession>;
  markSessionAttendance: (
    sessionId: string,
    entries: SessionAttendanceEntry[],
    options?: { allowUpdate?: boolean }
  ) => ServiceResult<AttendanceRecord[]>;
  markAttendanceBatch: (
    classId: string,
    date: string,
    entries: AttendanceInput[]
  ) => ServiceResult<AttendanceRecord[]>;
  submitComplaint: (input: ComplaintInput) => ServiceResult<{ id: string }>;
  assignComplaint: (complaintId: string, assignedTo: string) => void;
  updateComplaintStatus: (
    complaintId: string,
    status: ComplaintStatus,
    adminNote?: string
  ) => void;
  publishAnnouncement: (
    input: PublishAnnouncementInput
  ) => ServiceResult<Announcement>;
  updateAnnouncement: (
    id: string,
    input: PublishAnnouncementInput
  ) => ServiceResult<Announcement>;
  deleteAnnouncement: (id: string) => void;
  togglePinAnnouncement: (id: string) => void;
  submitBooking: (input: BookingInput) => { ok: boolean; error?: string };
  cancelMyBooking: (bookingId: string) => void;
  updateBookingStatus: (
    bookingId: string,
    status: BookingStatus,
    adminNote?: string
  ) => void;
  addDepartment: (input: DepartmentInput) => void;
  updateDepartment: (id: string, input: DepartmentInput) => void;
  deleteDepartment: (id: string) => void;
  addSemester: (input: SemesterInput) => void;
  updateSemester: (id: string, input: SemesterInput) => void;
  deleteSemester: (id: string) => void;
  addSubject: (input: SubjectInput) => void;
  updateSubject: (id: string, input: SubjectInput) => void;
  deleteSubject: (id: string) => void;
  addClass: (input: CourseClassInput) => { ok: boolean; error?: string };
  updateClass: (
    id: string,
    input: CourseClassInput
  ) => { ok: boolean; error?: string };
  deleteClass: (id: string) => void;
  addFacility: (input: FacilityInput) => void;
  updateFacility: (id: string, input: FacilityInput) => void;
  deleteFacility: (id: string) => void;
  markNotificationRead: (notificationId: string) => void;
  markAllNotificationsRead: () => void;
  getStudentAttendanceStats: (studentId: string) => StudentAttendanceStats;
}

const CampusContext = createContext<CampusContextValue | null>(null);

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CampusProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<CampusState>(() => loadCampusState());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev, { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  // Persist every state change to centralized localStorage
  useEffect(() => {
    saveCampusState(state);
  }, [state]);

  // Synchronize across open browser tabs (e.g., Faculty tab + Student tab)
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          setState(JSON.parse(e.newValue) as CampusState);
        } catch {
          // Ignore malformed storage payload
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const currentUser: UserProfile = useMemo(() => {
    if (state.currentRole === 'student') {
      const stu =
        state.students.find((s) => s.id === 'STU-001') ?? state.students[0];
      if (stu) {
        const secLabel = stu.sectionName ? ` • ${stu.sectionName}` : '';
        return {
          id: stu.id,
          name: stu.name,
          email: stu.email,
          role: 'student',
          department: stu.department,
          avatarInitials: getInitials(stu.name),
          badgeLabel: `Sem ${stu.semester}${secLabel} • GPA ${stu.gpa.toFixed(1)}`,
        };
      }
    }

    if (state.currentRole === 'faculty') {
      const fac =
        state.faculty.find((f) => f.id === 'FAC-001') ?? state.faculty[0];
      if (fac) {
        return {
          id: fac.id,
          name: fac.name,
          email: fac.email,
          role: 'faculty',
          department: fac.department,
          avatarInitials: getInitials(fac.name),
          badgeLabel: `${fac.designation} • ${fac.department}`,
        };
      }
    }

    return ROLE_PROFILES[state.currentRole];
  }, [state.currentRole, state.students, state.faculty]);

  const currentStudentProfile = useMemo(() => {
    if (state.currentRole !== 'student') return undefined;
    return (
      state.students.find((s) => s.id === currentUser.id) ?? state.students[0]
    );
  }, [state.currentRole, state.students, currentUser.id]);

  const visibleNotifications = useMemo(
    () =>
      state.notifications.filter((n) => {
        if (!n.targetRoles.includes(state.currentRole)) return false;
        if (n.targetUserId && n.targetUserId !== currentUser.id) return false;
        if (
          n.targetDepartments &&
          n.targetDepartments.length > 0 &&
          state.currentRole !== 'admin' &&
          !n.targetDepartments.includes(currentUser.department)
        ) {
          return false;
        }
        return true;
      }),
    [state.notifications, state.currentRole, currentUser.id, currentUser.department]
  );

  const isNotificationRead = useCallback(
    (notification: CampusNotification): boolean => {
      if (notification.readByIds?.includes(currentUser.id)) return true;
      return notification.readBy.includes(state.currentRole);
    },
    [currentUser.id, state.currentRole]
  );

  const unreadNotificationCount = useMemo(
    () => visibleNotifications.filter((n) => !isNotificationRead(n)).length,
    [visibleNotifications, isNotificationRead]
  );

  const requireAdmin = useCallback(
    (actionLabel: string): boolean => {
      if (isAdminActor(currentUser)) return true;
      addToast({
        title: 'Admin Permission Required',
        description: `Only Campus Admin can perform "${actionLabel}".`,
        variant: 'error',
      });
      return false;
    },
    [currentUser, addToast]
  );

  const loginAs = useCallback(
    (role: Role) => {
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        currentRole: role,
      }));
      addToast({
        title: `Signed in as ${ROLE_PROFILES[role].name}`,
        description: `${role.charAt(0).toUpperCase() + role.slice(1)} Portal activated.`,
        variant: 'success',
      });
    },
    [addToast]
  );

  const switchRole = useCallback(
    (role: Role) => {
      setState((prev) => ({
        ...prev,
        isAuthenticated: true,
        currentRole: role,
      }));
      addToast({
        title: `Switched to ${role.charAt(0).toUpperCase() + role.slice(1)} View`,
        description: `Active persona: ${ROLE_PROFILES[role].name}`,
        variant: 'info',
      });
    },
    [addToast]
  );

  const logout = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: false,
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = createInitialCampusState();
    setState((prev) => ({
      ...fresh,
      isAuthenticated: prev.isAuthenticated,
      currentRole: prev.currentRole,
    }));
    addToast({
      title: 'Demo Data Reset',
      description: 'Restored CampusOne baseline records in localStorage.',
      variant: 'info',
    });
  }, [addToast]);

  const createAttendanceSession = useCallback(
    (input: CreateSessionInput): ServiceResult<AttendanceSession> => {
      const res = createAttendanceSessionPure(state, currentUser, input);
      if (!res.ok || !res.data) {
        addToast({
          title: 'Cannot Create Session',
          description: res.error,
          variant: 'warning',
        });
        return { ok: false, error: res.error };
      }

      setState(res.data.state);
      addToast({
        title: `Session Created: ${res.data.session.classCode}`,
        description: `${res.data.session.topic} • ${res.data.session.date} (${res.data.session.timeSlot})`,
        variant: 'success',
      });
      return { ok: true, data: res.data.session };
    },
    [state, currentUser, addToast]
  );

  const markSessionAttendance = useCallback(
    (
      sessionId: string,
      entries: SessionAttendanceEntry[],
      options?: { allowUpdate?: boolean }
    ): ServiceResult<AttendanceRecord[]> => {
      const res = markSessionAttendancePure(state, currentUser, {
        sessionId,
        entries,
        allowUpdate: options?.allowUpdate,
      });

      if (!res.ok || !res.data) {
        addToast({
          title: 'Attendance Blocked',
          description: res.error,
          variant: 'error',
        });
        return { ok: false, error: res.error };
      }

      setState(res.data.state);
      const presentCount = entries.filter((e) => e.status === 'present').length;
      addToast({
        title: options?.allowUpdate
          ? 'Attendance Updated'
          : 'Attendance Recorded',
        description: `${presentCount}/${entries.length} present saved & synced to Student Portal.`,
        variant: 'success',
      });
      return { ok: true, data: res.data.records };
    },
    [state, currentUser, addToast]
  );

  const markAttendanceBatch = useCallback(
    (
      classId: string,
      date: string,
      entries: AttendanceInput[]
    ): ServiceResult<AttendanceRecord[]> => {
      const targetClass = state.classes.find((c) => c.id === classId);
      if (!targetClass) {
        return { ok: false, error: 'Class not found.' };
      }

      let workingState = state;
      const existingSession = (state.attendanceSessions ?? []).find(
        (s) => s.classId === classId && s.date === date
      );
      let activeSessionId = existingSession?.id;

      if (!activeSessionId) {
        const created = createAttendanceSessionPure(state, currentUser, {
          classId,
          date,
          timeSlot: targetClass.timeSlot,
          topic: `${targetClass.code} Class Session`,
          sessionType: 'Lecture',
        });
        if (!created.ok || !created.data) {
          addToast({
            title: 'Attendance Failed',
            description: created.error,
            variant: 'error',
          });
          return { ok: false, error: created.error };
        }
        workingState = created.data.state;
        activeSessionId = created.data.session.id;
      }

      const marked = markSessionAttendancePure(workingState, currentUser, {
        sessionId: activeSessionId,
        entries,
        allowUpdate: true,
      });

      if (!marked.ok || !marked.data) {
        addToast({
          title: 'Duplicate Attendance Prevented',
          description: marked.error,
          variant: 'error',
        });
        return { ok: false, error: marked.error };
      }

      setState(marked.data.state);
      addToast({
        title: `Attendance Saved for ${targetClass.code}`,
        description: `${entries.length} student records saved for ${date}.`,
        variant: 'success',
      });
      return { ok: true, data: marked.data.records };
    },
    [state, currentUser, addToast]
  );

  const submitComplaint = useCallback(
    (input: ComplaintInput): ServiceResult<{ id: string }> => {
      const title = input.title.trim();
      const description = input.description.trim();
      if (title.length < 5) {
        return { ok: false, error: 'Complaint title must be at least 5 characters.' };
      }
      if (description.length < 10) {
        return {
          ok: false,
          error: 'Please provide at least 10 characters of issue details.',
        };
      }

      const user = currentUser;
      const now = formatTimestampNow();
      const id = `CMP-${Math.floor(2050 + Math.random() * 8900)}`;

      const linkedClass = input.assignedClassId
        ? state.classes.find((c) => c.id === input.assignedClassId)
        : undefined;

      const newComplaint = {
        id,
        title,
        description,
        category: input.category,
        priority: input.priority,
        status: 'Pending' as const,
        studentId: user.id,
        studentName: user.name,
        department: user.department,
        location: input.location.trim() || 'Main Campus',
        createdAt: now,
        updatedAt: now,
        imageUrl: input.imageUrl,
        imageName: input.imageName,
        assignedClassId: linkedClass?.id,
        assignedClassCode: linkedClass?.code,
        assignedFacultyId: linkedClass?.facultyId,
        assignedFacultyName: linkedClass?.facultyName,
        assignedTo: linkedClass?.facultyName,
        assignedAt: linkedClass ? now : undefined,
        statusHistory: [
          {
            status: 'Pending' as const,
            timestamp: now,
            updatedBy: user.name,
            role: user.role,
          },
        ],
      };

      const ntf = makeNotification(
        `New ${input.priority} Priority Complaint (${id})`,
        `${user.name} reported "${title}"${linkedClass ? ` for ${linkedClass.code}` : ''}.`,
        ['admin', 'faculty'],
        input.priority === 'High' ? 'warning' : 'info',
        {
          targetUserId: linkedClass?.facultyId,
          linkTab: 'complaints',
        }
      );

      setState((prev) => ({
        ...prev,
        complaints: [newComplaint, ...prev.complaints],
        notifications: [ntf, ...prev.notifications].slice(0, 30),
      }));

      addToast({
        title: `Complaint ${id} Submitted`,
        description: linkedClass
          ? `Assigned to ${linkedClass.facultyName} (${linkedClass.code}).`
          : 'Routed to Campus Operations review queue.',
        variant: 'success',
      });

      return { ok: true, data: { id } };
    },
    [currentUser, state.classes, addToast]
  );

  const assignComplaint = useCallback(
    (complaintId: string, assignedTo: string) => {
      if (!requireAdmin('Assign Complaint')) return;
      const reviewer = currentUser.name;
      const now = formatTimestampNow();
      const assignee = assignedTo.trim();
      if (!assignee) return;

      const matchedFaculty = state.faculty.find(
        (f) => f.name.toLowerCase() === assignee.toLowerCase()
      );

      setState((prev) => {
        const target = prev.complaints.find((c) => c.id === complaintId);
        const updated = prev.complaints.map((c) =>
          c.id === complaintId
            ? {
                ...c,
                assignedTo: assignee,
                assignedAt: now,
                assignedFacultyId: matchedFaculty?.id,
                assignedFacultyName: matchedFaculty?.name,
                reviewedBy: reviewer,
                updatedAt: now,
                status:
                  c.status === 'Pending'
                    ? ('In Review' as ComplaintStatus)
                    : c.status,
                statusHistory: [
                  ...(c.statusHistory ?? []),
                  {
                    status:
                      c.status === 'Pending'
                        ? ('In Review' as ComplaintStatus)
                        : c.status,
                    timestamp: now,
                    updatedBy: reviewer,
                    role: currentUser.role,
                    note: `Assigned to ${assignee}`,
                  },
                ],
              }
            : c
        );

        const ntf = makeNotification(
          `Complaint ${complaintId} Assigned`,
          `"${target?.title ?? complaintId}" assigned to ${assignee} by ${reviewer}.`,
          ['student', 'faculty', 'admin'],
          'info',
          { targetUserId: matchedFaculty?.id, linkTab: 'complaints' }
        );

        return {
          ...prev,
          complaints: updated,
          notifications: [ntf, ...prev.notifications].slice(0, 30),
        };
      });

      addToast({
        title: `Assigned ${complaintId}`,
        description: `Routed to ${assignee} and marked In Review.`,
        variant: 'info',
      });
    },
    [requireAdmin, currentUser, state.faculty, addToast]
  );

  const updateComplaintStatus = useCallback(
    (complaintId: string, status: ComplaintStatus, adminNote?: string) => {
      const res = updateComplaintStatusPure(
        state,
        currentUser,
        complaintId,
        status,
        adminNote
      );

      if (!res.ok || !res.data) {
        addToast({
          title: 'Permission Denied',
          description: res.error,
          variant: 'error',
        });
        return;
      }

      setState(res.data.state);
      addToast({
        title: `Complaint ${complaintId} → ${status}`,
        description: 'Student portal has been updated in real time.',
        variant: status === 'Resolved' ? 'success' : 'info',
      });
    },
    [state, currentUser, addToast]
  );

  const publishAnnouncement = useCallback(
    (input: PublishAnnouncementInput): ServiceResult<Announcement> => {
      const res = publishAnnouncementPure(state, currentUser, input);
      if (!res.ok || !res.data) {
        addToast({
          title: 'Cannot Publish Announcement',
          description: res.error,
          variant: 'warning',
        });
        return { ok: false, error: res.error };
      }

      setState(res.data.state);
      addToast({
        title: 'Announcement Published',
        description: `Audience: ${res.data.announcement.targetLabel ?? res.data.announcement.department}`,
        variant: 'success',
      });
      return { ok: true, data: res.data.announcement };
    },
    [state, currentUser, addToast]
  );

  const updateAnnouncement = useCallback(
    (
      id: string,
      input: PublishAnnouncementInput
    ): ServiceResult<Announcement> => {
      const existing = state.announcements.find((a) => a.id === id);
      if (!existing) {
        return { ok: false, error: 'Announcement not found.' };
      }
      if (!canMutateAnnouncement(existing, currentUser)) {
        const msg =
          'Permission denied: You cannot edit another user’s announcement.';
        addToast({ title: 'Permission Denied', description: msg, variant: 'error' });
        return { ok: false, error: msg };
      }

      const publishedCheck = publishAnnouncementPure(state, currentUser, input);
      if (!publishedCheck.ok || !publishedCheck.data) {
        addToast({
          title: 'Invalid Update',
          description: publishedCheck.error,
          variant: 'warning',
        });
        return { ok: false, error: publishedCheck.error };
      }

      const draft = publishedCheck.data.announcement;
      const updated: Announcement = {
        ...existing,
        title: draft.title,
        content: draft.content,
        category: draft.category,
        department: draft.department,
        audienceType: draft.audienceType,
        targetClassId: draft.targetClassId,
        targetClassCode: draft.targetClassCode,
        targetLabel: draft.targetLabel,
        targetAudience: draft.targetAudience,
        eventDate: draft.eventDate,
        pinned: draft.pinned,
      };

      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) => (a.id === id ? updated : a)),
      }));
      addToast({ title: 'Announcement Updated', variant: 'success' });
      return { ok: true, data: updated };
    },
    [state, currentUser, addToast]
  );

  const deleteAnnouncement = useCallback(
    (id: string) => {
      const existing = state.announcements.find((a) => a.id === id);
      if (!existing) return;
      if (!canMutateAnnouncement(existing, currentUser)) {
        addToast({
          title: 'Permission Denied',
          description: 'You cannot delete another faculty or admin announcement.',
          variant: 'error',
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.filter((a) => a.id !== id),
      }));
      addToast({ title: 'Announcement Removed', variant: 'info' });
    },
    [state.announcements, currentUser, addToast]
  );

  const togglePinAnnouncement = useCallback(
    (id: string) => {
      const existing = state.announcements.find((a) => a.id === id);
      if (!existing) return;
      if (!canMutateAnnouncement(existing, currentUser)) {
        addToast({
          title: 'Permission Denied',
          description: 'You can only pin or unpin your own announcements.',
          variant: 'error',
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        announcements: prev.announcements.map((a) =>
          a.id === id ? { ...a, pinned: !a.pinned } : a
        ),
      }));
    },
    [state.announcements, currentUser, addToast]
  );

  const submitBooking = useCallback(
    (input: BookingInput): { ok: boolean; error?: string } => {
      const facility = state.facilities.find((f) => f.id === input.facilityId);
      if (!facility) {
        return { ok: false, error: 'Selected facility not found.' };
      }
      if (facility.status === 'Maintenance') {
        return {
          ok: false,
          error: `${facility.name} is currently under maintenance.`,
        };
      }
      if (input.attendees > facility.capacity) {
        return {
          ok: false,
          error: `Max capacity for ${facility.name} is ${facility.capacity} people.`,
        };
      }
      if (input.purpose.trim().length < 5) {
        return {
          ok: false,
          error: 'Please describe the booking purpose (at least 5 characters).',
        };
      }

      const conflict = state.bookings.find(
        (b) =>
          b.facilityId === input.facilityId &&
          b.date === input.date &&
          b.timeSlot === input.timeSlot &&
          b.status === 'Approved'
      );
      if (conflict) {
        return {
          ok: false,
          error: `${facility.name} is already approved for ${input.timeSlot} on ${input.date}.`,
        };
      }

      const user = currentUser;
      const duplicatePending = state.bookings.find(
        (b) =>
          b.userId === user.id &&
          b.facilityId === input.facilityId &&
          b.date === input.date &&
          b.timeSlot === input.timeSlot &&
          b.status === 'Pending'
      );
      if (duplicatePending) {
        return {
          ok: false,
          error: `You already have a pending request (${duplicatePending.id}) for this slot.`,
        };
      }

      const now = formatTimestampNow();
      const id = `BKG-${Math.floor(310 + Math.random() * 680)}`;
      const autoApprove = state.currentRole === 'admin';

      setState((prev) => {
        const newBooking = {
          id,
          facilityId: facility.id,
          facilityName: facility.name,
          userId: user.id,
          userName: user.name,
          userRole: user.role,
          department: user.department,
          date: input.date,
          timeSlot: input.timeSlot,
          purpose: input.purpose.trim(),
          attendees: input.attendees,
          status: (autoApprove ? 'Approved' : 'Pending') as BookingStatus,
          createdAt: now,
          adminNote: autoApprove
            ? 'Auto-approved by Campus Operations.'
            : undefined,
        };

        const ntf = makeNotification(
          `Facility Booking ${id}`,
          `${user.name} requested ${facility.name} on ${input.date} (${input.timeSlot}).`,
          ['admin'],
          'info',
          { linkTab: 'bookings' }
        );

        return {
          ...prev,
          bookings: [newBooking, ...prev.bookings],
          notifications: [ntf, ...prev.notifications].slice(0, 30),
        };
      });

      addToast({
        title: `Booking Request ${id} Submitted`,
        description: autoApprove
          ? `${facility.name} • Approved`
          : `${facility.name} • ${input.date} (${input.timeSlot}) — Pending Admin approval`,
        variant: 'success',
      });
      return { ok: true };
    },
    [state.facilities, state.bookings, state.currentRole, currentUser, addToast]
  );

  const cancelMyBooking = useCallback(
    (bookingId: string) => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) return;
      if (target.userId !== currentUser.id && !isAdminActor(currentUser)) {
        addToast({
          title: 'Permission Denied',
          description: 'You can only cancel your own booking requests.',
          variant: 'error',
        });
        return;
      }

      setState((prev) => ({
        ...prev,
        bookings: prev.bookings.filter((b) => b.id !== bookingId),
      }));
      addToast({
        title: `Booking ${bookingId} Cancelled`,
        variant: 'info',
      });
    },
    [state.bookings, currentUser, addToast]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus, adminNote?: string) => {
      if (!requireAdmin('Update Facility Booking Status')) return;
      const target = state.bookings.find((b) => b.id === bookingId);
      if (status === 'Approved' && target) {
        const conflict = state.bookings.find(
          (b) =>
            b.id !== bookingId &&
            b.facilityId === target.facilityId &&
            b.date === target.date &&
            b.timeSlot === target.timeSlot &&
            b.status === 'Approved'
        );
        if (conflict) {
          addToast({
            title: 'Slot Conflict Detected',
            description: `${target.facilityName} is already approved for ${conflict.userName} (${conflict.id}) at ${target.timeSlot}.`,
            variant: 'error',
          });
          return;
        }
      }

      setState((prev) => {
        const updated = prev.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                status,
                adminNote:
                  adminNote !== undefined && adminNote.trim() !== ''
                    ? adminNote.trim()
                    : status === 'Approved'
                      ? 'Approved by Campus Operations.'
                      : 'Declined by Campus Operations.',
              }
            : b
        );

        const ntf = makeNotification(
          `Booking ${bookingId} ${status}`,
          `${target?.facilityName ?? 'Facility'} on ${target?.date ?? ''} has been ${status.toLowerCase()}.`,
          ['student', 'faculty', 'admin'],
          status === 'Approved' ? 'success' : 'warning',
          { targetUserId: target?.userId, linkTab: 'booking' }
        );

        return {
          ...prev,
          bookings: updated,
          notifications: [ntf, ...prev.notifications].slice(0, 30),
        };
      });

      addToast({
        title: `Booking ${bookingId} ${status}`,
        description: 'Requester notified with updated booking status.',
        variant: status === 'Approved' ? 'success' : 'warning',
      });
    },
    [requireAdmin, state.bookings, addToast]
  );

  // Admin-only Department CRUD
  const addDepartment = useCallback(
    (input: DepartmentInput) => {
      if (!requireAdmin('Add Department')) return;
      const newDept: Department = {
        id: `DEPT-${Date.now().toString().slice(-4)}`,
        ...input,
      };
      setState((prev) => ({
        ...prev,
        departments: [...prev.departments, newDept],
      }));
      addToast({
        title: `Department ${input.code} Added`,
        description: `${input.name} is now active in CampusOne.`,
        variant: 'success',
      });
    },
    [requireAdmin, addToast]
  );

  const updateDepartment = useCallback(
    (id: string, input: DepartmentInput) => {
      if (!requireAdmin('Update Department')) return;
      setState((prev) => ({
        ...prev,
        departments: prev.departments.map((d) =>
          d.id === id ? { ...d, ...input } : d
        ),
      }));
      addToast({
        title: `Department ${input.code} Updated`,
        variant: 'success',
      });
    },
    [requireAdmin, addToast]
  );

  const deleteDepartment = useCallback(
    (id: string) => {
      if (!requireAdmin('Delete Department')) return;
      setState((prev) => ({
        ...prev,
        departments: prev.departments.filter((d) => d.id !== id),
      }));
      addToast({ title: 'Department Removed', variant: 'info' });
    },
    [requireAdmin, addToast]
  );

  // Admin-only Semester CRUD
  const addSemester = useCallback(
    (input: SemesterInput) => {
      if (!requireAdmin('Add Semester')) return;
      const newSem: Semester = {
        id: `SEM-${Date.now().toString().slice(-4)}`,
        ...input,
      };
      setState((prev) => ({
        ...prev,
        semesters: [...prev.semesters, newSem].sort(
          (a, b) => a.number - b.number
        ),
      }));
      addToast({ title: `Semester ${input.number} Created`, variant: 'success' });
    },
    [requireAdmin, addToast]
  );

  const updateSemester = useCallback(
    (id: string, input: SemesterInput) => {
      if (!requireAdmin('Update Semester')) return;
      setState((prev) => ({
        ...prev,
        semesters: prev.semesters
          .map((s) => (s.id === id ? { ...s, ...input } : s))
          .sort((a, b) => a.number - b.number),
      }));
      addToast({ title: `Semester ${input.number} Updated`, variant: 'success' });
    },
    [requireAdmin, addToast]
  );

  const deleteSemester = useCallback(
    (id: string) => {
      if (!requireAdmin('Delete Semester')) return;
      setState((prev) => ({
        ...prev,
        semesters: prev.semesters.filter((s) => s.id !== id),
      }));
      addToast({ title: 'Semester Removed', variant: 'info' });
    },
    [requireAdmin, addToast]
  );

  // Admin-only Subject CRUD
  const addSubject = useCallback(
    (input: SubjectInput) => {
      if (!requireAdmin('Add Subject')) return;
      const fac = input.assignedFacultyId
        ? state.faculty.find((f) => f.id === input.assignedFacultyId)
        : undefined;
      const newSubject: Subject = {
        id: `SUB-${Date.now().toString().slice(-4)}`,
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        department: input.department,
        semester: Number(input.semester),
        credits: Number(input.credits),
        type: input.type,
        assignedFacultyId: fac?.id,
        assignedFacultyName: fac?.name,
      };
      setState((prev) => ({
        ...prev,
        subjects: [...prev.subjects, newSubject],
      }));
      addToast({
        title: `Subject ${newSubject.code} Added`,
        variant: 'success',
      });
    },
    [requireAdmin, state.faculty, addToast]
  );

  const updateSubject = useCallback(
    (id: string, input: SubjectInput) => {
      if (!requireAdmin('Update Subject')) return;
      const fac = input.assignedFacultyId
        ? state.faculty.find((f) => f.id === input.assignedFacultyId)
        : undefined;
      const nextCode = input.code.trim().toUpperCase();
      const nextName = input.name.trim();
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((sub) =>
          sub.id === id
            ? {
                ...sub,
                code: nextCode,
                name: nextName,
                department: input.department,
                semester: Number(input.semester),
                credits: Number(input.credits),
                type: input.type,
                assignedFacultyId: fac?.id,
                assignedFacultyName: fac?.name,
              }
            : sub
        ),
        classes: prev.classes.map((cls) =>
          cls.subjectId === id
            ? {
                ...cls,
                code: nextCode,
                name: nextName,
                department: input.department,
                semester: Number(input.semester),
              }
            : cls
        ),
      }));
      addToast({ title: `Subject ${nextCode} Updated`, variant: 'success' });
    },
    [requireAdmin, state.faculty, addToast]
  );

  const deleteSubject = useCallback(
    (id: string) => {
      if (!requireAdmin('Delete Subject')) return;
      setState((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((s) => s.id !== id),
      }));
      addToast({ title: 'Subject Removed', variant: 'info' });
    },
    [requireAdmin, addToast]
  );

  // Admin-only Class / Timetable CRUD
  const addClass = useCallback(
    (input: CourseClassInput): { ok: boolean; error?: string } => {
      if (!isAdminActor(currentUser)) {
        return { ok: false, error: 'Only Admin can create timetable classes.' };
      }
      const fac = state.faculty.find((f) => f.id === input.facultyId);
      const sec = input.sectionId
        ? state.sections.find((s) => s.id === input.sectionId)
        : undefined;
      const newClass: CourseClass = {
        id: `CLS-${input.code.trim().toUpperCase()}-${Date.now().toString().slice(-3)}`,
        code: input.code.trim().toUpperCase(),
        name: input.name.trim(),
        department: input.department,
        semester: input.semester,
        subjectId: input.subjectId,
        sectionId: sec?.id,
        sectionName: sec?.name,
        facultyId: input.facultyId,
        facultyName: fac?.name ?? 'TBA',
        room: input.room.trim(),
        timeSlot: input.timeSlot,
        credits: input.credits ?? 3,
        days: input.days,
        enrolledStudentIds:
          input.enrolledStudentIds.length > 0
            ? input.enrolledStudentIds
            : sec?.studentIds ?? [],
      };
      setState((prev) => ({
        ...prev,
        classes: [...prev.classes, newClass],
      }));
      addToast({ title: `Scheduled ${newClass.code}`, variant: 'success' });
      return { ok: true };
    },
    [currentUser, state.faculty, state.sections, addToast]
  );

  const updateClass = useCallback(
    (id: string, input: CourseClassInput): { ok: boolean; error?: string } => {
      if (!isAdminActor(currentUser)) {
        return { ok: false, error: 'Only Admin can edit timetable classes.' };
      }
      const fac = state.faculty.find((f) => f.id === input.facultyId);
      const sec = input.sectionId
        ? state.sections.find((s) => s.id === input.sectionId)
        : undefined;
      setState((prev) => ({
        ...prev,
        classes: prev.classes.map((cls) =>
          cls.id === id
            ? {
                ...cls,
                code: input.code.trim().toUpperCase(),
                name: input.name.trim(),
                department: input.department,
                semester: input.semester,
                subjectId: input.subjectId,
                sectionId: sec?.id,
                sectionName: sec?.name,
                facultyId: input.facultyId,
                facultyName: fac?.name ?? cls.facultyName,
                room: input.room.trim(),
                timeSlot: input.timeSlot,
                credits: input.credits ?? cls.credits ?? 3,
                days: input.days,
                enrolledStudentIds: input.enrolledStudentIds,
              }
            : cls
        ),
      }));
      addToast({
        title: `Timetable ${input.code.toUpperCase()} Updated`,
        variant: 'success',
      });
      return { ok: true };
    },
    [currentUser, state.faculty, state.sections, addToast]
  );

  const deleteClass = useCallback(
    (id: string) => {
      if (!requireAdmin('Delete Timetable Class')) return;
      setState((prev) => ({
        ...prev,
        classes: prev.classes.filter((c) => c.id !== id),
      }));
      addToast({ title: 'Timetable Entry Removed', variant: 'info' });
    },
    [requireAdmin, addToast]
  );

  // Admin-only Facility CRUD
  const addFacility = useCallback(
    (input: FacilityInput) => {
      if (!requireAdmin('Add Facility')) return;
      const newFacility: Facility = {
        id: `FACIL-${Date.now().toString().slice(-4)}`,
        name: input.name.trim(),
        type: input.type.trim(),
        location: input.location.trim(),
        capacity: Number(input.capacity),
        amenities: input.amenities,
        availableSlots: input.availableSlots,
        status: input.status,
      };
      setState((prev) => ({
        ...prev,
        facilities: [...prev.facilities, newFacility],
      }));
      addToast({ title: `Facility ${newFacility.name} Added`, variant: 'success' });
    },
    [requireAdmin, addToast]
  );

  const updateFacility = useCallback(
    (id: string, input: FacilityInput) => {
      if (!requireAdmin('Update Facility')) return;
      const nextName = input.name.trim();
      setState((prev) => ({
        ...prev,
        facilities: prev.facilities.map((f) =>
          f.id === id
            ? {
                ...f,
                name: nextName,
                type: input.type.trim(),
                location: input.location.trim(),
                capacity: Number(input.capacity),
                amenities: input.amenities,
                availableSlots: input.availableSlots,
                status: input.status,
              }
            : f
        ),
        bookings: prev.bookings.map((b) =>
          b.facilityId === id ? { ...b, facilityName: nextName } : b
        ),
      }));
      addToast({ title: `Facility ${nextName} Updated`, variant: 'success' });
    },
    [requireAdmin, addToast]
  );

  const deleteFacility = useCallback(
    (id: string) => {
      if (!requireAdmin('Delete Facility')) return;
      setState((prev) => ({
        ...prev,
        facilities: prev.facilities.filter((f) => f.id !== id),
      }));
      addToast({ title: 'Facility Removed', variant: 'info' });
    },
    [requireAdmin, addToast]
  );

  const markNotificationRead = useCallback(
    (notificationId: string) => {
      setState((prev) => ({
        ...prev,
        notifications: prev.notifications.map((n) => {
          if (n.id !== notificationId) return n;
          const nextReadBy = n.readBy.includes(prev.currentRole)
            ? n.readBy
            : [...n.readBy, prev.currentRole];
          const existingIds = n.readByIds ?? [];
          const nextReadByIds = existingIds.includes(currentUser.id)
            ? existingIds
            : [...existingIds, currentUser.id];
          return { ...n, readBy: nextReadBy, readByIds: nextReadByIds };
        }),
      }));
    },
    [currentUser.id]
  );

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => {
        if (!n.targetRoles.includes(prev.currentRole)) return n;
        const nextReadBy = n.readBy.includes(prev.currentRole)
          ? n.readBy
          : [...n.readBy, prev.currentRole];
        const existingIds = n.readByIds ?? [];
        const nextReadByIds = existingIds.includes(currentUser.id)
          ? existingIds
          : [...existingIds, currentUser.id];
        return { ...n, readBy: nextReadBy, readByIds: nextReadByIds };
      }),
    }));
  }, [currentUser.id]);

  const getStudentAttendanceStats = useCallback(
    (studentId: string): StudentAttendanceStats => {
      const records = state.attendanceRecords.filter(
        (r) => r.studentId === studentId
      );
      const presentCount = records.filter((r) => r.status === 'present').length;
      const lateCount = records.filter((r) => r.status === 'late').length;
      const absentCount = records.filter((r) => r.status === 'absent').length;
      const totalSessions = records.length;
      const attended = presentCount + lateCount;
      const percentage =
        totalSessions === 0 ? 100 : Math.round((attended / totalSessions) * 100);

      const enrolledClasses = state.classes.filter((c) =>
        c.enrolledStudentIds.includes(studentId)
      );

      const byClass = enrolledClasses.map((cls) => {
        const clsRecords = records.filter((r) => r.classId === cls.id);
        const clsAttended = clsRecords.filter(
          (r) => r.status === 'present' || r.status === 'late'
        ).length;
        const clsTotal = clsRecords.length;
        return {
          classId: cls.id,
          classCode: cls.code,
          className: cls.name,
          facultyName: cls.facultyName,
          room: cls.room,
          timeSlot: cls.timeSlot,
          credits: cls.credits ?? 3,
          total: clsTotal,
          attended: clsAttended,
          percentage:
            clsTotal === 0 ? 100 : Math.round((clsAttended / clsTotal) * 100),
        };
      });

      return {
        percentage,
        totalSessions,
        presentCount,
        lateCount,
        absentCount,
        byClass,
      };
    },
    [state.attendanceRecords, state.classes]
  );

  const value: CampusContextValue = {
    state,
    currentUser,
    currentStudentProfile,
    toasts,
    visibleNotifications,
    unreadNotificationCount,
    isNotificationRead,
    addToast,
    dismissToast,
    loginAs,
    switchRole,
    logout,
    resetDemoData,
    createAttendanceSession,
    markSessionAttendance,
    markAttendanceBatch,
    submitComplaint,
    assignComplaint,
    updateComplaintStatus,
    publishAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    togglePinAnnouncement,
    submitBooking,
    cancelMyBooking,
    updateBookingStatus,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addSemester,
    updateSemester,
    deleteSemester,
    addSubject,
    updateSubject,
    deleteSubject,
    addClass,
    updateClass,
    deleteClass,
    addFacility,
    updateFacility,
    deleteFacility,
    markNotificationRead,
    markAllNotificationsRead,
    getStudentAttendanceStats,
  };

  return (
    <CampusContext.Provider value={value}>{children}</CampusContext.Provider>
  );
};

export function useCampus(): CampusContextValue {
  const ctx = useContext(CampusContext);
  if (!ctx) {
    throw new Error('useCampus must be used within a CampusProvider');
  }
  return ctx;
}
