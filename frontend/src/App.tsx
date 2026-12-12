import { useState, useEffect } from 'react';
import {
  MenuView,
  RoadEvent,
  MaintenanceTask,
  EventStatus,
  AuthUser,
  Priority,
  ReportCategory,
  CitizenReportRecord,
  WorkOrderRecord,
} from './types';
import { SideNavBar } from './components/layout/SideNavBar';
import { TopHeader } from './components/layout/TopHeader';
import { Footer } from './components/layout/Footer';
import { LandingView } from './components/menus/LandingView';
import { PortalSelectView } from './components/menus/PortalSelectView';
import { LoginView } from './components/menus/LoginView';
import { PublicReportView } from './components/menus/PublicReportView';
import { OverviewView } from './components/menus/OverviewView';
import { SupervisorDashboard } from './components/menus/SupervisorDashboard';
import { FieldDashboard } from './components/menus/FieldDashboard';
import { MaintenanceDashboard } from './components/menus/MaintenanceDashboard';
import { AnalystDashboard } from './components/menus/AnalystDashboard';
import { AdminDashboard } from './components/menus/AdminDashboard';
import { MapView } from './components/menus/MapView';
import { EventsView } from './components/menus/EventsView';
import { MaintenanceView } from './components/menus/MaintenanceView';
import { AnalyticsView } from './components/menus/AnalyticsView';
import { AIMonitorView } from './components/menus/AIMonitorView';
import { SettingsView } from './components/menus/SettingsView';
import { CreateWorkOrderModal } from './components/modals/CreateWorkOrderModal';
import { UploadPhotoModal } from './components/modals/UploadPhotoModal';
import { CheckCircle2, X } from 'lucide-react';
import { CopilotAssistant } from './components/layout/CopilotAssistant';

const CATEGORIES: ReportCategory[] = [
  'water',
  'pothole',
  'debris',
  'guardrail',
  'signal',
  'sensor',
  'cracking',
  'other',
];

const TASK_STATUSES: EventStatus[] = [
  'Pending',
  'In progress',
  'Verification Pending',
  'Resolved',
  'Rejected',
];

function toPriority(value: string | null | undefined): Priority {
  const normalized = (value || '').toUpperCase();
  return normalized === 'HIGH' || normalized === 'LOW' ? normalized : 'MEDIUM';
}

function mapReportStatus(status: string): EventStatus {
  switch (status) {
    case 'Accepted':
    case 'Linked to Event':
      return 'In progress';
    case 'Closed':
      return 'Resolved';
    case 'Rejected':
      return 'Rejected';
    default:
      return 'Awaiting Review';
  }
}

function mapTaskStatus(status: string): EventStatus {
  return (TASK_STATUSES as string[]).includes(status)
    ? (status as EventStatus)
    : 'Pending';
}

function mapReportToEvent(report: CitizenReportRecord): RoadEvent {
  const severity = (report.severity || 'UNKNOWN').toUpperCase();
  const priority: Priority =
    severity === 'HIGH' ? 'HIGH' : severity === 'LOW' || severity === 'UNKNOWN' ? 'LOW' : 'MEDIUM';

  const category = (
    CATEGORIES.includes(report.category as ReportCategory) ? report.category : 'other'
  ) as ReportCategory;

  const detections = report.ai_detection_results?.detections ?? [];
  const confidence = report.ai_confidence != null ? Math.round(report.ai_confidence * 100) : 0;

  return {
    id: report.tracking_code,
    reportId: report.id,
    title: `Laporan Warga: ${(report.ai_predicted_class || report.category || 'JALAN').toUpperCase()}`,
    location: report.location,
    city: 'Surabaya',
    priority,
    timeAgo: new Date(report.created_at).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    timestamp: report.created_at,
    category,
    assignedTeam: 'Tim Reaksi Cepat PU',
    status: mapReportStatus(report.status),
    confidence,
    observedMinutes: 0,
    corroboratingReports: 1,
    trafficExposure: priority === 'HIGH' ? 'High' : priority === 'LOW' ? 'Low' : 'Medium',
    cameraFeedUrl: report.media_path ? `/storage/${report.media_path}` : '',
    aiDetections: detections,
    description: report.description,
    severityScore: report.severity_score ?? 0,
    recommendedAction: report.admin_notes || 'Menunggu verifikasi lapangan dari dinas terkait.',
    responsibleTeam: 'Dinas Sumber Daya Air & Bina Marga Kota Surabaya',
    mapCoordinates: {
      x: 0,
      y: 0,
      lat: report.latitude != null ? Number(report.latitude) : undefined,
      lng: report.longitude != null ? Number(report.longitude) : undefined,
    },
  };
}

function mapWorkOrderToTask(workOrder: WorkOrderRecord): MaintenanceTask {
  return {
    id: String(workOrder.id),
    backendId: workOrder.id,
    workOrderCode: workOrder.work_order_code,
    issue: workOrder.issue,
    priority: toPriority(workOrder.priority),
    assignedTeam: workOrder.assigned_team,
    status: mapTaskStatus(workOrder.status),
    lastUpdate: new Date(workOrder.created_at).toLocaleString('id-ID'),
    category: workOrder.category,
    location: workOrder.location,
  };
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('auth_user');
      return saved ? (JSON.parse(saved) as AuthUser) : null;
    } catch {
      // Corrupt storage should show the login screen, not crash the app.
      localStorage.removeItem('auth_user');
      localStorage.removeItem('auth_token');
      return null;
    }
  });
  const [currentView, setCurrentView] = useState<MenuView>(() => {
    const hasToken = Boolean(localStorage.getItem('auth_token'));
    const hasUser = Boolean(localStorage.getItem('auth_user'));
    return hasToken && hasUser ? 'overview' : 'landing';
  });
  const [events, setEvents] = useState<RoadEvent[]>([]);
  const [tasks, setTasks] = useState<MaintenanceTask[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<RoadEvent | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Modals state
  const [isWorkOrderModalOpen, setIsWorkOrderModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [modalTargetEvent, setModalTargetEvent] = useState<RoadEvent | null>(null);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  const authHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('auth_token');
    return token
      ? { Authorization: `Bearer ${token}`, Accept: 'application/json' }
      : { Accept: 'application/json' };
  };

  const loadData = async () => {
    if (!currentUser) {
      setEvents([]);
      setTasks([]);
      setSelectedEvent(null);
      return;
    }

    const role = currentUser.roles?.[0]?.name;

    // Reports are readable by every operational role.
    try {
      const res = await fetch('/api/v1/internal/reports', { headers: authHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.success && Array.isArray(data.data)) {
          const mapped = (data.data as CitizenReportRecord[]).map(mapReportToEvent);
          setEvents(mapped);
          setSelectedEvent((prev) => {
            if (prev) return mapped.find((e) => e.id === prev.id) ?? mapped[0] ?? null;
            return mapped[0] ?? null;
          });
        }
      }
    } catch (err) {
      console.warn('Gagal memuat laporan warga:', err);
    }

    // Work orders are only readable by these roles.
    if (role === 'admin' || role === 'supervisor' || role === 'maintenance_officer') {
      try {
        const res = await fetch('/api/v1/maintenance/work-orders', { headers: authHeaders() });
        if (res.ok) {
          const data = await res.json();
          if (data.success && Array.isArray(data.data)) {
            setTasks((data.data as WorkOrderRecord[]).map(mapWorkOrderToTask));
          }
        }
      } catch (err) {
        console.warn('Gagal memuat work order:', err);
      }
    } else {
      setTasks([]);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser, currentView]);

  // The fetch patch in lib/http.ts fires this when the Bearer token is rejected.
  useEffect(() => {
    const onUnauthorized = () => {
      setCurrentUser(null);
      setEvents([]);
      setTasks([]);
      setSelectedEvent(null);
      setCurrentView('login');
      showToast('Sesi berakhir. Silakan login kembali.', 'info');
    };

    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRefreshData = async () => {
    await loadData();
    showToast('Data terbaru berhasil dimuat ulang.', 'info');
  };

  // Handlers
  const handleSelectEvent = (event: RoadEvent) => {
    setSelectedEvent(event);
    setCurrentView('events');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWorkOrderModal = (event: RoadEvent) => {
    setModalTargetEvent(event);
    setIsWorkOrderModalOpen(true);
  };

  const handleWorkOrderCreated = async () => {
    await loadData();
    showToast('Surat Perintah Kerja (WO) berhasil diterbitkan.');
  };

  const handleObservationSubmitted = async () => {
    await loadData();
    showToast('Laporan berhasil disimpan dan dianalisis AI.');
  };

  const handleUpdateTaskStatus = async (taskId: string, newStatus: EventStatus) => {
    try {
      const res = await fetch(`/api/v1/maintenance/work-orders/${taskId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        showToast(data.message || 'Gagal memperbarui status work order.', 'info');
        return;
      }
      await loadData();
      showToast(`Status work order diperbarui menjadi ${newStatus}.`);
    } catch {
      showToast('Gagal memperbarui status work order.', 'info');
    }
  };

  const handleAcknowledgeEvent = async (eventId: string) => {
    const target = events.find((e) => e.id === eventId);
    if (!target?.reportId) {
      showToast('Tiket ini tidak terhubung ke laporan database.', 'info');
      return;
    }

    try {
      const res = await fetch(`/api/v1/supervisor/citizen-reports/${target.reportId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ status: 'Under Review' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        showToast('Hanya supervisor/admin yang dapat mengubah status tiket.', 'info');
        return;
      }
      await loadData();
      showToast(`Tiket ${eventId} ditandai sedang ditinjau.`);
    } catch {
      showToast('Gagal memperbarui status tiket.', 'info');
    }
  };

  const handleLoginSuccess = (user: AuthUser, _token: string) => {
    setCurrentUser(user);
    const roleName = user.roles?.[0]?.name;
    if (roleName === 'field_officer') {
      setCurrentView('map');
    } else if (roleName === 'maintenance_officer') {
      setCurrentView('maintenance');
    } else if (roleName === 'analyst') {
      setCurrentView('analytics');
    } else {
      setCurrentView('overview');
    }
    showToast(`Autentikasi berhasil sebagai ${user.name} (${user.roles?.[0]?.label})`);
  };

  const handleLogout = () => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: authHeaders(),
      }).catch(() => {});
    }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setCurrentUser(null);
    setEvents([]);
    setTasks([]);
    setSelectedEvent(null);
    setCurrentView('portal-select');
    showToast('Sesi Anda telah berakhir.');
  };

  // If user is on portal selection page
  if (currentView === 'portal-select') {
    return (
      <PortalSelectView
        onSelectCitizen={() => setCurrentView('report')}
        onSelectInternal={() => setCurrentView('login')}
        onBackToPresentation={() => setCurrentView('landing')}
      />
    );
  }

  // If user is on login view
  if (currentView === 'login') {
    return (
      <LoginView
        onLoginSuccess={handleLoginSuccess}
        onBackToLanding={() => setCurrentView('portal-select')}
      />
    );
  }

  // If user is on public citizen report view (PRD Section 14)
  if (currentView === 'report') {
    return <PublicReportView onBackToLanding={() => setCurrentView('portal-select')} />;
  }

  // If user is on landing view, render full-screen presentation
  if (currentView === 'landing') {
    return (
      <div className="min-h-screen bg-[#f9f9ff] flex flex-col font-['Inter',sans-serif]">
        <LandingView
          onEnterCommandCenter={() => setCurrentView('portal-select')}
          onSelectView={(view) => setCurrentView(view)}
        />
        <Footer />
      </div>
    );
  }

  const roleName = currentUser?.roles?.[0]?.name;

  return (
    <div className="min-h-screen bg-[#f9f9ff] flex flex-col font-['Inter',sans-serif]">
      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div className="w-64 h-full bg-[#131b2e]" onClick={(e) => e.stopPropagation()}>
            <SideNavBar
              currentView={currentView}
              onSelectView={(view) => {
                setCurrentView(view);
                setIsMobileMenuOpen(false);
              }}
              unreadEventsCount={events.filter((e) => e.priority === 'HIGH').length}
              currentUser={currentUser}
              onLogout={handleLogout}
            />
          </div>
        </div>
      )}

      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <SideNavBar
          currentView={currentView}
          onSelectView={(view) => setCurrentView(view)}
          unreadEventsCount={events.filter((e) => e.priority === 'HIGH').length}
          currentUser={currentUser}
          onLogout={handleLogout}
        />
      </div>

      {/* Main Content Area (Offset by sidebar width on desktop) */}
      <div className="flex-1 flex flex-col md:pl-64 min-w-0 transition-all duration-200">
        <TopHeader
          currentView={currentView}
          onSelectView={(view) => setCurrentView(view)}
          onToggleMobileMenu={() => setIsMobileMenuOpen(true)}
          currentUser={currentUser}
          events={events}
          onOpenUploadModal={() => setIsUploadModalOpen(true)}
        />

        {/* View Switcher based on Role & Current View */}
        <main className="flex-1 flex flex-col">
          {roleName === 'admin' && currentView === 'overview' ? (
            <AdminDashboard currentUser={currentUser} />
          ) : roleName === 'analyst' && (currentView === 'overview' || currentView === 'analytics') ? (
            <AnalystDashboard currentUser={currentUser} />
          ) : roleName === 'field_officer' && currentView === 'overview' ? (
            <FieldDashboard
              events={events}
              currentUser={currentUser}
              onSubmitted={handleObservationSubmitted}
            />
          ) : roleName === 'maintenance_officer' && (currentView === 'overview' || currentView === 'maintenance') ? (
            <MaintenanceDashboard
              tasks={tasks}
              currentUser={currentUser}
              onUpdateStatus={handleUpdateTaskStatus}
            />
          ) : roleName === 'supervisor' && currentView === 'overview' ? (
            <SupervisorDashboard
              events={events}
              currentUser={currentUser}
              onNavigate={(view) => setCurrentView(view)}
              onSelectEvent={handleSelectEvent}
              onOpenWorkOrderModal={handleOpenWorkOrderModal}
              onDataChanged={loadData}
            />
          ) : (
            <>
              {currentView === 'overview' && (
                <OverviewView
                  events={events}
                  onSelectEvent={handleSelectEvent}
                  onNavigate={(view) => setCurrentView(view)}
                  onOpenUploadModal={() => setIsUploadModalOpen(true)}
                  activeCount={events.length}
                  highPriorityCount={events.filter((e) => e.priority === 'HIGH').length}
                  inMaintCount={tasks.filter((t) => t.status === 'In progress' || t.status === 'Verification Pending').length}
                  resolvedCount={tasks.filter((t) => t.status === 'Resolved').length}
                />
              )}

              {currentView === 'map' && (
                <MapView
                  events={events}
                  onSelectEvent={handleSelectEvent}
                  onNavigate={(view) => setCurrentView(view)}
                />
              )}

              {/* Events & Incidents */}
              {currentView === 'events' && (
                selectedEvent ? (
                  <EventsView
                    events={events}
                    selectedEvent={selectedEvent}
                    onSelectEvent={(e) => setSelectedEvent(e)}
                    onOpenWorkOrderModal={handleOpenWorkOrderModal}
                    onAcknowledgeEvent={handleAcknowledgeEvent}
                    canManage={roleName === 'admin' || roleName === 'supervisor'}
                  />
                ) : (
                  <div className="p-8 text-center text-slate-500 font-['Inter',sans-serif]">
                    <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-8 shadow-2xs space-y-3">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mx-auto">
                        !
                      </div>
                      <h2 className="text-base font-bold text-slate-800">Belum Ada Insiden Terverifikasi</h2>
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Seluruh insiden dan observasi saat ini bersumber murni dari pengaduan warga yang masuk via portal laporan.
                      </p>
                    </div>
                  </div>
                )
              )}

              {currentView === 'maintenance' && <MaintenanceView tasks={tasks} />}

              {currentView === 'analytics' && <AnalyticsView />}

              {currentView === 'ai-monitor' && <AIMonitorView />}

              {currentView === 'settings' && <SettingsView currentUser={currentUser} />}
            </>
          )}
        </main>

        <Footer />
      </div>

      {/* Global Modals */}
      <CreateWorkOrderModal
        isOpen={isWorkOrderModalOpen}
        onClose={() => {
          setIsWorkOrderModalOpen(false);
          setModalTargetEvent(null);
        }}
        event={modalTargetEvent}
        onSubmit={handleWorkOrderCreated}
      />

      <UploadPhotoModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onSuccess={handleObservationSubmitted}
      />

      <CopilotAssistant
        currentView={currentView}
        onNavigate={setCurrentView}
        events={events}
        onOpenUploadModal={() => setIsUploadModalOpen(true)}
        onRefreshData={handleRefreshData}
        onTriggerToast={(msg) => showToast(msg, 'info')}
      />

      {/* Global Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0F172A] text-white px-4 py-3 rounded-lg shadow-2xl border border-slate-700 flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage.text}</span>
          <button
            onClick={() => setToastMessage(null)}
            className="text-slate-400 hover:text-white ml-2"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
