import type {
  CampusState,
  ComplaintCategory,
  ComplaintPriority,
  StudentMember,
} from '../types/campus';
import type { StudentAttendanceStats } from '../context/CampusContext';

export interface CategorizationResult {
  category: ComplaintCategory;
  priority: ComplaintPriority;
  confidence: number;
  reason: string;
}

export interface AssistantReply {
  text: string;
  categorization?: CategorizationResult;
  suggestedAction?: {
    label: string;
    tab: string;
  };
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

const CATEGORY_RULES: Array<{
  category: ComplaintCategory;
  keywords: string[];
  highKeywords: string[];
}> = [
  {
    category: 'IT & Wi-Fi',
    keywords: [
      'wifi',
      'wi-fi',
      'internet',
      'eduroam',
      'network',
      'router',
      'login',
      'portal',
      'lms',
      'projector',
      'software',
      'computer',
      'pc',
      'slow',
      'disconnect',
    ],
    highKeywords: ['down', 'outage', 'no internet', 'exam', 'crash', 'disconnect'],
  },
  {
    category: 'Hostel & Housing',
    keywords: [
      'hostel',
      'dorm',
      'room',
      'water',
      'geyser',
      'mess',
      'food',
      'laundry',
      'bed',
      'wing',
      'bath',
      'plumbing',
    ],
    highKeywords: ['leak', 'flood', 'no water', 'locked out', 'power cut'],
  },
  {
    category: 'Academics',
    keywords: [
      'grade',
      'marks',
      'exam',
      'syllabus',
      'attendance',
      'assignment',
      'faculty',
      'timetable',
      'schedule',
      'course',
      'credit',
      'lab',
    ],
    highKeywords: ['wrong grade', 'missing marks', 'deadline', 'exam clash'],
  },
  {
    category: 'Infrastructure',
    keywords: [
      'ac',
      'air conditioning',
      'fan',
      'light',
      'chair',
      'desk',
      'elevator',
      'lift',
      'door',
      'broken',
      'clean',
      'washroom',
      'parking',
      'hdmi',
    ],
    highKeywords: ['spark', 'short circuit', 'elevator stuck', 'broken glass'],
  },
  {
    category: 'Library',
    keywords: [
      'library',
      'book',
      'journal',
      'pod',
      'quiet',
      'borrow',
      'return',
      'reading',
    ],
    highKeywords: ['fine error', 'lost card'],
  },
  {
    category: 'Security',
    keywords: [
      'security',
      'id card',
      'gate',
      'guard',
      'theft',
      'lost',
      'cctv',
      'harassment',
      'safety',
      'emergency',
    ],
    highKeywords: ['theft', 'stolen', 'emergency', 'unsafe', 'harassment', 'unauthorized'],
  },
];

export function categorizeComplaintText(text: string): CategorizationResult {
  const lower = text.toLowerCase();
  let bestCategory: ComplaintCategory = 'Other';
  let bestScore = 0;
  let matchedKeywords: string[] = [];
  let isHigh = false;

  for (const rule of CATEGORY_RULES) {
    const hits = rule.keywords.filter((kw) => lower.includes(kw));
    if (hits.length > bestScore) {
      bestScore = hits.length;
      bestCategory = rule.category;
      matchedKeywords = hits;
      isHigh = rule.highKeywords.some((kw) => lower.includes(kw));
    }
  }

  if (lower.includes('urgent') || lower.includes('immediately') || lower.includes('broken')) {
    isHigh = true;
  }

  const priority: ComplaintPriority = isHigh
    ? 'High'
    : bestScore >= 2
      ? 'Medium'
      : 'Low';

  const confidence =
    bestScore === 0 ? 58 : Math.min(97, 74 + bestScore * 8);

  const reason =
    matchedKeywords.length > 0
      ? `Detected keywords: ${matchedKeywords.slice(0, 3).join(', ')}.`
      : 'General campus operations inquiry.';

  return {
    category: bestCategory,
    priority,
    confidence,
    reason,
  };
}

export const CAMPUS_FAQ_PROMPTS = [
  'What is my current attendance?',
  "Show today's class timetable",
  'Check my academic profile & GPA',
  'Track my submitted complaints',
  'Library hours & study pod rules',
  'Categorize: Wi-Fi keeps disconnecting in Turing Block',
];

export function generateAiReply(
  query: string,
  state: CampusState,
  studentStats?: StudentAttendanceStats,
  studentProfile?: StudentMember | null,
  currentUserId?: string
): AssistantReply {
  const q = query.trim();
  const lower = q.toLowerCase();
  const isStudent = state.currentRole === 'student';

  // 1. Explicit complaint categorization request
  if (
    lower.startsWith('categorize:') ||
    lower.includes('categorize') ||
    lower.includes('complaint about') ||
    lower.includes('report issue') ||
    lower.includes('broken') ||
    lower.includes('not working') ||
    lower.includes('leaking')
  ) {
    const cleanText = q.replace(/^categorize:\s*/i, '');
    const cat = categorizeComplaintText(cleanText);
    return {
      text: `I analyzed your issue and classified it as **${cat.category}** with **${cat.priority}** priority (${cat.confidence}% confidence). ${cat.reason} You can attach an optional photo and submit this directly in the Complaints portal.`,
      categorization: cat,
      suggestedAction: {
        label: 'Open Complaints Portal',
        tab: 'complaints',
      },
    };
  }

  // 2. Live Attendance Query (scoped to current student only)
  if (lower.includes('attendance') || lower.includes('percentage')) {
    if (studentStats) {
      const below75 = studentStats.byClass.filter((c) => c.percentage < 75);
      const breakdown = studentStats.byClass
        .map((c) => `• **${c.classCode}**: ${c.percentage}% (${c.attended}/${c.total})`)
        .join('\n');
      const alertText =
        below75.length > 0
          ? `Heads up: **${below75.map((c) => c.classCode).join(', ')}** is below the 75% threshold.`
          : 'Great standing — all your enrolled courses meet the 75% minimum requirement.';
      return {
        text: `Your live overall attendance is **${studentStats.percentage}%** (${studentStats.presentCount} Present, ${studentStats.lateCount} Late, ${studentStats.absentCount} Absent across ${studentStats.totalSessions} recorded sessions).\n${breakdown}\n${alertText}`,
        suggestedAction: {
          label: 'View Attendance & Overview',
          tab: 'overview',
        },
      };
    }
    return {
      text: `CampusOne tracks live attendance across ${state.classes.length} active courses and ${state.attendanceRecords.length} logged sessions. Faculty updates sync instantaneously to student portals.`,
    };
  }

  // 3. Timetable / Schedule Query (scoped to enrolled courses for student)
  if (lower.includes('timetable') || lower.includes('schedule') || lower.includes('class')) {
    const todayAbbr = WEEKDAYS[new Date().getDay()];
    const relevantClasses =
      isStudent && currentUserId
        ? state.classes.filter((c) => c.enrolledStudentIds.includes(currentUserId))
        : state.classes;

    const todayList = relevantClasses.filter((c) => c.days.includes(todayAbbr));
    const displayList = todayList.length > 0 ? todayList : relevantClasses;
    const heading =
      todayList.length > 0
        ? `Here is your **${todayAbbr}** class timetable:`
        : `No classes are scheduled for **${todayAbbr}**. Here is your full weekly course schedule:`;

    const classList = displayList
      .map(
        (c) =>
          `• **${c.code}** (${c.name}) — ${c.timeSlot} in ${c.room} [${c.days.join(', ')}]`
      )
      .join('\n');
    return {
      text: `${heading}\n${classList}`,
      suggestedAction: {
        label: 'Go to Dashboard',
        tab: 'overview',
      },
    };
  }

  // 4. Student Profile / GPA / Credits Query (strictly own profile)
  if (
    lower.includes('gpa') ||
    lower.includes('cgpa') ||
    lower.includes('profile') ||
    lower.includes('advisor') ||
    lower.includes('credit') ||
    lower.includes('roll')
  ) {
    if (isStudent && studentProfile) {
      return {
        text: `**Your Private Academic Snapshot:**\n• **Name:** ${studentProfile.name} (${studentProfile.rollNo})\n• **Program:** ${studentProfile.program ?? studentProfile.department} • Semester ${studentProfile.semester}\n• **CGPA:** ${studentProfile.gpa.toFixed(2)} / 10.0 (${studentProfile.standing ?? 'Good Standing'})\n• **Credits:** ${studentProfile.creditsCompleted ?? 96} / ${studentProfile.totalCreditsRequired ?? 160} completed\n• **Advisor:** ${studentProfile.advisor ?? 'Dr. Elena Vance'}`,
        suggestedAction: {
          label: 'Go to Dashboard',
          tab: 'overview',
        },
      };
    }
  }

  // 5. Facility / Booking Query (scoped for students to own requests)
  if (
    lower.includes('book') ||
    lower.includes('facility') ||
    lower.includes('auditorium') ||
    lower.includes('lab') ||
    lower.includes('pod')
  ) {
    const scopedBookings =
      isStudent && currentUserId
        ? state.bookings.filter((b) => b.userId === currentUserId)
        : state.bookings;
    const pendingCount = scopedBookings.filter((b) => b.status === 'Pending').length;
    const approvedCount = scopedBookings.filter((b) => b.status === 'Approved').length;
    const summaryLine = isStudent
      ? `You currently have **${pendingCount} Pending** and **${approvedCount} Approved** booking request(s).`
      : `Currently ${pendingCount} booking request(s) are awaiting admin review.`;

    return {
      text: `We have **${state.facilities.length} smart campus facilities** available for booking (Innovation Auditorium, Quantum & AI Compute Lab, Seminar Hall B, Library Pod A, and Indoor Sports Arena). ${summaryLine}`,
      suggestedAction: {
        label: isStudent ? 'Book a Facility' : 'Review Bookings',
        tab: isStudent ? 'booking' : 'bookings',
      },
    };
  }

  // 6. Announcements / Upcoming Events Query
  if (lower.includes('announcement') || lower.includes('event') || lower.includes('upcoming') || lower.includes('notice')) {
    const top = state.announcements.slice(0, 3);
    const lines = top
      .map(
        (a) =>
          `• **${a.title}** (${a.category}${a.eventDate ? ` • ${a.eventDate}` : ''})`
      )
      .join('\n');
    return {
      text: `Here are the latest campus announcements:\n${lines}`,
      suggestedAction: {
        label: 'View Announcements',
        tab: 'announcements',
      },
    };
  }

  // 7. Library FAQ
  if (lower.includes('library')) {
    return {
      text: `**Central Library Hours:**\n• Mon–Fri: 7:30 AM – 11:30 PM\n• Sat–Sun: 9:00 AM – 9:00 PM\n• Exam Weeks: Open 24/7 on Level 1 & 2.\nCollaborative Pods on Level 3 can be reserved up to 7 days in advance via Facility Booking.`,
      suggestedAction: {
        label: 'Reserve a Library Pod',
        tab: 'booking',
      },
    };
  }

  // 8. Wi-Fi / IT FAQ
  if (lower.includes('wifi') || lower.includes('wi-fi') || lower.includes('eduroam') || lower.includes('internet')) {
    return {
      text: `**EduRoam Campus Wi-Fi Setup:**\n1. Select SSID **CampusOne-Secure** or **eduroam**.\n2. Authenticate using your \`@campusone.edu\` email and SSO password.\n3. Set EAP method to **PEAP** (MSCHAPv2).\nIf you experience packet loss in any building, submit an **IT & Wi-Fi** complaint so Network Ops can inspect the access point.`,
      suggestedAction: {
        label: 'Report Wi-Fi Issue',
        tab: 'complaints',
      },
    };
  }

  // 9. Shuttle / Transport / Parking FAQ
  if (lower.includes('shuttle') || lower.includes('bus') || lower.includes('parking') || lower.includes('transport')) {
    return {
      text: `**Campus Shuttle & Transit:**\n• Green Loop (Hostels ↔ Turing Block ↔ Library): Every 12 mins (7:00 AM – 10:30 PM).\n• Metro Express Shuttle: Every 20 mins from Main Gate.\n• EV & Student Parking: Zone B & Zone C (digital ID badge required at boom barrier).`,
    };
  }

  // 10. Scholarships / Fees / Exams / ID card
  if (lower.includes('exam') || lower.includes('fee') || lower.includes('scholarship') || lower.includes('id card')) {
    return {
      text: `**Academic & Campus Services:**\n• Mid-Semester Assessments begin next month; hall tickets release 7 days prior.\n• Duplicate ID cards are issued at the Admin Desk (Executive Center, Room 104) within 24 hours.\n• Merit scholarship renewals require ≥75% attendance and ≥7.5 CGPA.`,
    };
  }

  // 11. Complaints summary query (scoped to current student only)
  if (lower.includes('complaint') || lower.includes('ticket') || lower.includes('status')) {
    const scopedComplaints =
      isStudent && currentUserId
        ? state.complaints.filter((c) => c.studentId === currentUserId)
        : state.complaints;
    const pending = scopedComplaints.filter((c) => c.status === 'Pending').length;
    const review = scopedComplaints.filter((c) => c.status === 'In Review').length;
    const resolved = scopedComplaints.filter((c) => c.status === 'Resolved').length;
    const prefix = isStudent
      ? 'Your Complaint Tickets Summary'
      : 'Current CampusOne Ticket Summary';
    return {
      text: `${prefix}: **${pending} Pending**, **${review} In Review**, and **${resolved} Resolved**. You can also type *"Categorize: [describe your issue]"* and I will classify its department and priority automatically!`,
      suggestedAction: {
        label: 'Track Complaints',
        tab: 'complaints',
      },
    };
  }

  // Default helpful response
  return {
    text: `I'm the **CampusOne AI Assistant**. I can help you check your live attendance, inspect today's timetable, review your academic profile, track complaints, answer campus FAQs (Library, Wi-Fi, Shuttles, Exams), or automatically categorize a complaint. Try one of the quick prompts below!`,
  };
}
