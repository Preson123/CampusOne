import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CampusProvider, useCampus } from './context/CampusContext';
import { LoginScreen } from './components/LoginScreen';
import {
  LayoutShell,
  getNavIconForId,
  type NavItem,
} from './components/LayoutShell';
import { ToastContainer } from './components/ToastContainer';
import { AnnouncementsView } from './components/AnnouncementsView';
import { FacilityBookingView } from './components/FacilityBookingView';
import { AiAssistantView } from './components/AiAssistantView';
import { ComplaintReviewPanel } from './components/ComplaintReviewPanel';
import { StudentOverview } from './pages/student/StudentOverview';
import { StudentComplaints } from './pages/student/StudentComplaints';
import { FacultyOverview } from './pages/faculty/FacultyOverview';
import { FacultyAttendance } from './pages/faculty/FacultyAttendance';
import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminDepartments } from './pages/admin/AdminDepartments';
import { AdminBookings } from './pages/admin/AdminBookings';
import type { Role } from './types/campus';

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: 'Smart Campus Dashboard',
    subtitle: 'Live unified overview across academics, facilities & operations',
  },
  attendance: {
    title: 'Attendance & Student Roster',
    subtitle: 'Mark session attendance and inspect student compliance',
  },
  complaints: {
    title: 'Complaints & Resolution Center',
    subtitle: 'AI-assisted issue triage, tracking, and resolution workflow',
  },
  announcements: {
    title: 'Campus Announcements',
    subtitle: 'Official academic, event, and facility broadcasts',
  },
  booking: {
    title: 'Smart Facility Booking',
    subtitle: 'Reserve auditoriums, compute labs, and collaborative pods',
  },
  bookings: {
    title: 'Facility Booking Approvals',
    subtitle: 'Review and approve campus facility reservations',
  },
  departments: {
    title: 'Department Management',
    subtitle: 'Academic departments, faculty allocation, and lab resources',
  },
  assistant: {
    title: 'AI Campus Assistant',
    subtitle: 'Instant campus FAQs, live stats & smart complaint categorization',
  },
};

function parseHashRoute(hash: string): { role?: Role; tab?: string } {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (!cleaned || cleaned === 'login') return {};
  const [rolePart, tabPart] = cleaned.split('/');
  if (rolePart === 'student' || rolePart === 'faculty' || rolePart === 'admin') {
    return { role: rolePart, tab: tabPart || 'overview' };
  }
  return {};
}

const CampusWorkspace: React.FC = () => {
  const { state, currentUser, addToast } = useCampus();
  const [activeTab, setActiveTab] = useState<string>(() => {
    const parsed = parseHashRoute(window.location.hash);
    return parsed.tab ?? 'overview';
  });

  const pendingComplaintsCount = useMemo(
    () => state.complaints.filter((c) => c.status !== 'Resolved').length,
    [state.complaints]
  );

  const pendingBookingsCount = useMemo(
    () => state.bookings.filter((b) => b.status === 'Pending').length,
    [state.bookings]
  );

  const navItems: NavItem[] = useMemo(() => {
    if (state.currentRole === 'student') {
      return [
        { id: 'overview', label: 'Dashboard', icon: getNavIconForId('overview') },
        {
          id: 'announcements',
          label: 'Announcements',
          icon: getNavIconForId('announcements'),
        },
        {
          id: 'complaints',
          label: 'Complaints',
          icon: getNavIconForId('complaints'),
          badge: state.complaints.filter(
            (c) => c.studentId === currentUser.id && c.status !== 'Resolved'
          ).length,
        },
        {
          id: 'booking',
          label: 'Facility Booking',
          icon: getNavIconForId('booking'),
        },
        {
          id: 'assistant',
          label: 'AI Campus Assistant',
          icon: getNavIconForId('assistant'),
        },
      ];
    }

    if (state.currentRole === 'faculty') {
      return [
        { id: 'overview', label: 'Dashboard', icon: getNavIconForId('overview') },
        {
          id: 'attendance',
          label: 'Attendance & Roster',
          icon: getNavIconForId('attendance'),
        },
        {
          id: 'announcements',
          label: 'Announcements',
          icon: getNavIconForId('announcements'),
        },
        {
          id: 'complaints',
          label: 'Review Complaints',
          icon: getNavIconForId('complaints'),
          badge: pendingComplaintsCount,
        },
      ];
    }

    return [
      {
        id: 'overview',
        label: 'Operations Overview',
        icon: getNavIconForId('overview'),
      },
      {
        id: 'departments',
        label: 'Departments',
        icon: getNavIconForId('departments'),
      },
      {
        id: 'complaints',
        label: 'Complaint Management',
        icon: getNavIconForId('complaints'),
        badge: pendingComplaintsCount,
      },
      {
        id: 'bookings',
        label: 'Booking Approvals',
        icon: getNavIconForId('bookings'),
        badge: pendingBookingsCount,
      },
      {
        id: 'announcements',
        label: 'Announcements',
        icon: getNavIconForId('announcements'),
      },
      {
        id: 'assistant',
        label: 'AI Assistant',
        icon: getNavIconForId('assistant'),
      },
    ];
  }, [
    state.currentRole,
    state.complaints,
    currentUser.id,
    pendingComplaintsCount,
    pendingBookingsCount,
  ]);

  const navigateToTab = useCallback(
    (tabId: string) => {
      const validTab = navItems.some((item) => item.id === tabId)
        ? tabId
        : 'overview';
      setActiveTab(validTab);
      const targetHash = `#/${state.currentRole}/${validTab}`;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    },
    [navItems, state.currentRole]
  );

  // Sync URL hash with auth state, active role, and active tab
  useEffect(() => {
    if (!state.isAuthenticated) {
      if (window.location.hash !== '#/login') {
        window.location.hash = '#/login';
      }
      return;
    }

    const validTab = navItems.some((item) => item.id === activeTab)
      ? activeTab
      : 'overview';

    if (validTab !== activeTab) {
      setActiveTab(validTab);
    }

    const desiredHash = `#/${state.currentRole}/${validTab}`;
    if (window.location.hash !== desiredHash) {
      window.location.hash = desiredHash;
    }
  }, [state.isAuthenticated, state.currentRole, activeTab, navItems]);

  // Listen to browser hash navigation & enforce role-based route protection
  useEffect(() => {
    const handleHashChange = () => {
      if (!state.isAuthenticated) {
        if (window.location.hash !== '#/login') {
          window.location.hash = '#/login';
        }
        return;
      }

      const parsed = parseHashRoute(window.location.hash);
      if (parsed.role && parsed.role !== state.currentRole) {
        addToast({
          title: 'Role Route Guard',
          description: `Route #/${parsed.role} requires ${parsed.role} access. Stayed in ${state.currentRole} portal.`,
          variant: 'warning',
        });
        window.location.hash = `#/${state.currentRole}/${activeTab}`;
        return;
      }

      if (parsed.tab && navItems.some((item) => item.id === parsed.tab)) {
        setActiveTab(parsed.tab);
      } else {
        setActiveTab('overview');
        window.location.hash = `#/${state.currentRole}/overview`;
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [state.isAuthenticated, state.currentRole, activeTab, navItems, addToast]);

  if (!state.isAuthenticated) {
    return <LoginScreen />;
  }

  const meta = PAGE_META[activeTab] ?? PAGE_META.overview;

  const renderContent = () => {
    if (state.currentRole === 'student') {
      switch (activeTab) {
        case 'announcements':
          return <AnnouncementsView canPublish={false} />;
        case 'complaints':
          return <StudentComplaints />;
        case 'booking':
          return <FacilityBookingView />;
        case 'assistant':
          return <AiAssistantView onNavigateTab={navigateToTab} />;
        default:
          return <StudentOverview onNavigateTab={navigateToTab} />;
      }
    }

    if (state.currentRole === 'faculty') {
      switch (activeTab) {
        case 'attendance':
          return <FacultyAttendance />;
        case 'announcements':
          return <AnnouncementsView canPublish />;
        case 'complaints':
          return (
            <ComplaintReviewPanel
              title="Student Complaint Review"
              subtitle="Inspect department tickets, add faculty notes, or mark resolved"
            />
          );
        default:
          return <FacultyOverview onNavigateTab={navigateToTab} />;
      }
    }

    switch (activeTab) {
      case 'departments':
        return <AdminDepartments />;
      case 'complaints':
        return (
          <ComplaintReviewPanel
            title="Campus Complaint Management"
            subtitle="Review, triage, and resolve student issues across all departments"
          />
        );
      case 'bookings':
        return <AdminBookings />;
      case 'announcements':
        return <AnnouncementsView canPublish />;
      case 'assistant':
        return <AiAssistantView onNavigateTab={navigateToTab} />;
      default:
        return <AdminOverview onNavigateTab={navigateToTab} />;
    }
  };

  return (
    <LayoutShell
      activeTab={activeTab}
      onSelectTab={navigateToTab}
      navItems={navItems}
      pageTitle={meta.title}
      pageSubtitle={meta.subtitle}
    >
      {renderContent()}
    </LayoutShell>
  );
};

export function App() {
  return (
    <CampusProvider>
      <CampusWorkspace />
      <ToastContainer />
    </CampusProvider>
  );
}

export default App;
