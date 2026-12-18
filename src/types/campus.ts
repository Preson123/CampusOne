export type Role = 'student' | 'faculty' | 'admin';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: string;
  avatarInitials: string;
  badgeLabel: string;
}

export interface ServiceResult<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export type StudentStatus = 'Active' | 'On Leave' | 'Graduated';

export interface StudentMember {
  id: string;
  rollNo: string;
  name: string;
  email: string;
  department: string;
  semester: number;
  gpa: number;
  sectionId?: string;
  sectionName?: string;
  status?: StudentStatus;
  phone?: string;
  program?: string;
  standing?: string;
  creditsCompleted?: number;
  totalCreditsRequired?: number;
  advisor?: string;
}

export type FacultyStatus = 'Active' | 'On Leave';

export interface FacultyMember {
  id: string;
  name: string;
  email: string;
  department: string;
  designation: string;
  specialization?: string;
  status?: FacultyStatus;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  head: string;
  studentCount: number;
  facultyCount: number;
  labsCount: number;
  building: string;
}

export type SemesterStatus = 'Active' | 'Upcoming' | 'Completed';

export interface Semester {
  id: string;
  number: number;
  name: string;
  academicYear: string;
  status: SemesterStatus;
  startDate: string;
  endDate: string;
}

export type SubjectType = 'Core' | 'Elective' | 'Lab';

export interface Subject {
  id: string;
  code: string;
  name: string;
  department: string;
  semester: number;
  credits: number;
  type: SubjectType;
  assignedFacultyId?: string;
  assignedFacultyName?: string;
}

export interface Section {
  id: string;
  code?: string;
  name: string;
  department: string;
  semester: number;
  advisorFacultyId?: string;
  advisorFacultyName?: string;
  room: string;
  capacity: number;
  studentIds: string[];
}

export interface CourseClass {
  id: string;
  code: string;
  name: string;
  department: string;
  semester?: number;
  subjectId?: string;
  sectionId?: string;
  sectionName?: string;
  facultyId: string;
  facultyName: string;
  room: string;
  timeSlot: string;
  credits?: number;
  type?: SubjectType;
  days: string[];
  enrolledStudentIds: string[];
}

export type AttendanceStatus = 'present' | 'absent' | 'late';
export type AttendanceSessionType = 'Lecture' | 'Lab' | 'Tutorial';

export interface AttendanceSession {
  id: string;
  classId: string;
  classCode: string;
  className: string;
  facultyId: string;
  facultyName: string;
  date: string;
  timeSlot: string;
  topic: string;
  sessionType: AttendanceSessionType;
  createdBy: string;
  createdAt: string;
  status: 'Open' | 'Saved';
}

export interface AttendanceRecord {
  id: string;
  sessionId?: string;
  sessionTopic?: string;
  classId: string;
  classCode: string;
  className: string;
  date: string; // YYYY-MM-DD
  studentId: string;
  studentName: string;
  status: AttendanceStatus;
  markedById?: string;
  markedBy: string;
  markedAt: string;
}

export type AnnouncementCategory = 'Academic' | 'Event' | 'Urgent' | 'Facility';
export type AnnouncementAudience = 'All' | 'Student' | 'Faculty';
export type AnnouncementAudienceType = 'all' | 'department' | 'class';

export interface Announcement {
  id: string;
  title: string;
  content: string;
  category: AnnouncementCategory;
  authorId: string;
  authorName: string;
  authorRole: Role;
  department: string;
  audienceType?: AnnouncementAudienceType;
  targetClassId?: string;
  targetClassCode?: string;
  targetLabel?: string;
  targetAudience?: AnnouncementAudience;
  eventDate?: string;
  createdAt: string;
  pinned?: boolean;
}

export type ComplaintCategory =
  | 'IT & Wi-Fi'
  | 'Hostel & Housing'
  | 'Academics'
  | 'Infrastructure'
  | 'Library'
  | 'Security'
  | 'Other';

export type ComplaintPriority = 'Low' | 'Medium' | 'High';
export type ComplaintStatus = 'Pending' | 'In Review' | 'Resolved';

export interface ComplaintStatusHistoryEntry {
  status: ComplaintStatus;
  timestamp: string;
  updatedBy: string;
  role: Role;
  note?: string;
}

export interface Complaint {
  id: string;
  title: string;
  description: string;
  category: ComplaintCategory;
  priority: ComplaintPriority;
  status: ComplaintStatus;
  studentId: string;
  studentName: string;
  department: string;
  location: string;
  createdAt: string;
  updatedAt: string;
  adminNote?: string;
  reviewedBy?: string;
  assignedFacultyId?: string;
  assignedTo?: string;
  assignedAt?: string;
  imageUrl?: string;
  imageName?: string;
  statusHistory?: ComplaintStatusHistoryEntry[];
}

export type FacilityStatus = 'Available' | 'Maintenance';

export interface Facility {
  id: string;
  name: string;
  type: string;
  location: string;
  capacity: number;
  amenities: string[];
  availableSlots: string[];
  status?: FacilityStatus;
}

export type BookingStatus = 'Pending' | 'Approved' | 'Rejected';

export interface FacilityBooking {
  id: string;
  facilityId: string;
  facilityName: string;
  userId: string;
  userName: string;
  userRole: Role;
  department: string;
  date: string;
  timeSlot: string;
  purpose: string;
  attendees: number;
  status: BookingStatus;
  createdAt: string;
  adminNote?: string;
}

export interface CampusNotification {
  id: string;
  title: string;
  message: string;
  targetRoles: Role[];
  targetUserId?: string;
  targetDepartments?: string[];
  readBy: Role[];
  readByIds?: string[];
  type: 'info' | 'success' | 'warning';
  linkTab?: string;
  createdAt: string;
}

export interface CampusState {
  isAuthenticated: boolean;
  currentRole: Role;
  students: StudentMember[];
  faculty: FacultyMember[];
  departments: Department[];
  semesters: Semester[];
  subjects: Subject[];
  sections: Section[];
  classes: CourseClass[];
  attendanceSessions?: AttendanceSession[];
  attendanceRecords: AttendanceRecord[];
  announcements: Announcement[];
  complaints: Complaint[];
  facilities: Facility[];
  bookings: FacilityBooking[];
  notifications: CampusNotification[];
}

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}
