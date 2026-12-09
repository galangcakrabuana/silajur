import React, { useState, useEffect } from 'react';
import { MenuView, RoadEvent, MaintenanceTask, EventStatus, AuthUser } from './types';
import { 
  INITIAL_EVENTS, 
  INITIAL_MAINTENANCE_TASKS 
} from './data/mockData';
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
import { NewTaskModal } from './components/modals/NewTaskModal';
import { UploadPhotoModal } from './components/modals/UploadPhotoModal';
import { CheckCircle2, X } from 'lucide-react';
import { CopilotAssistant } from './components/layout/CopilotAssistant';

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(() => {
    const saved = localStorage.getItem('auth_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [currentView, setCurrentView] = useState<MenuView>(() => {
    return localStorage.getItem('auth_token') ? 'overview' : 'landing';
  });
  const [events, setEvents] = useState<RoadEvent[]>(INITIAL_EVENTS);
  const [tasks, setTasks] = useState<MaintenanceTask[]>(INITIAL_MAINTENANCE_TASKS);
  const [selectedEvent, setSelectedEvent] = useState<RoadEvent | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  // Modals state
  const [isWorkOrderModalOpen, setIsWorkOrderModalOpen] = useState(false);
  const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [modalTargetEvent, setModalTargetEvent] = useState<RoadEvent | null>(null);

  // Toast notification state
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'info' } | null>(null);

  const showToast = (text: string, type: 'success' | 'info' = 'success') => {
    setToastMessage({ text, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Fetch real citizen reports from backend and sync to events/map
  useEffect(() => {
    const fetchRealCitizenReports = async () => {
      try {
        const token = localStorage.getItem('auth_token');
        const res = await fetch('/api/v1/supervisor/citizen-reports', {
          headers: token ? {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
          } : {
            'Accept': 'application/json',
          }
        });
        if (!res.ok) return;
        const text = await res.text();
        if (!text) return;
        const data = JSON.parse(text);
        if (data.success && Array.isArray(data.data)) {
          const mappedEvents: RoadEvent[] = data.data.map((r: any) => ({
            id: r.tracking_code,
            title: `Laporan Warga: ${(r.ai_predicted_class || r.category || 'JALAN').toUpperCase()}`,
            location: r.location,
            city: 'Surabaya',
            priority: r.severity === 'HIGH' ? 'HIGH' : (r.severity === 'LOW' ? 'LOW' : 'MEDIUM'),
            timeAgo: new Date(r.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            timestamp: r.created_at,
            category: (r.ai_predicted_class || r.category) as any,
            assignedTeam: 'Tim Reaksi Cepat PU',
            status: r.status === 'Accepted' ? 'In progress' : (r.status === 'Closed' ? 'Resolved' : 'Awaiting Review'),
            confidence: r.ai_confidence ? Math.round(r.ai_confidence * 100) : 85,
            observedMinutes: 1,
            corroboratingReports: 1,
            trafficExposure: 'High',
            cameraFeedUrl: r.media_path ? `/storage/${r.media_path}` : 'https://images.unsplash.com/photo-1584467735815-f778f274e296?auto=format&fit=crop&w=800&q=80',
            description: r.description,
            severityScore: r.severity_score || 80,
            persistenceScore: 60,
            recurrenceScore: 40,
            exposureScore: 80,
            corroborationScore: 75,
            recommendedAction: r.admin_notes || 'Menunggu verifikasi lapangan dari dinas terkait.',
            responsibleTeam: 'Dinas Sumber Daya Air & Bina Marga Kota Surabaya',
            mapCoordinates: {
              x: 50,
              y: 50,
              lat: r.latitude ? Number(r.latitude) : -7.2601,
              lng: r.longitude ? Number(r.longitude) : 112.7388
            }
          }));

          setEvents(mappedEvents);
          if (mappedEvents.length > 0) {
            setSelectedEvent(mappedEvents[0]);
          }
        }
      } catch (err) {
        console.warn('Could not fetch citizen reports for map sync:', err);
      }
    };

    fetchRealCitizenReports();
  }, [currentView]);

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

  const handleCreateWorkOrder = (newTask: MaintenanceTask) => {
    setTasks((prev) => [newTask, ...prev]);
    setEvents((prev) =>
      prev.map((e) =>
        e.title === newTask.issue ? { ...e, status: 'In progress' } : e
      )
    );
    showToast(`Work Order Issued: ${newTask.id} assigned to ${newTask.assignedTeam}`);
  };

  const handleCreateTask = (newTask: MaintenanceTask) => {
    setTasks((prev) => [newTask, ...prev]);
    showToast(`Repair Task Created: ${newTask.id} added to Surabaya queue`);
  };

  const handleUpdateTaskStatus = (taskId: string, newStatus: EventStatus) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, status: newStatus, lastUpdate: 'Just now' } : t
      )
    );
    showToast(`Task ${taskId} status changed to ${newStatus}`);
  };

  const handleAcknowledgeEvent = (eventId: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId ? { ...e, status: 'In progress' } : e
      )
    );
    showToast(`Incident ${eventId} acknowledged by Surabaya Operator #042`);
  };

  const handleUpdateEventPhoto = (eventId: string, newPhotoUrl: string) => {
    setEvents((prev) =>
      prev.map((e) =>
        e.id === eventId ? { ...e, cameraFeedUrl: newPhotoUrl } : e
      )
    );
    if (selectedEvent.id === eventId) {
      setSelectedEvent((prev) => ({ ...prev, cameraFeedUrl: newPhotoUrl }));
    }
    showToast(`Incident photo ${eventId} updated successfully`);
  };

  const handleUploadPhotoSuccess = (newEvent: RoadEvent) => {
    setEvents((prev) => [newEvent, ...prev]);
    setSelectedEvent(newEvent);
    setCurrentView('events');
    showToast(`Surabaya Photo Uploaded & AI Analyzed: ${newEvent.title}`);
  };

  const handleResetDemoData = () => {
    setEvents([]);
    setTasks([]);
    setSelectedEvent(null);
    showToast('Data dikosongkan.');
  };

  const handleLoginSuccess = (user: AuthUser, token: string) => {
    setCurrentUser(user);
    const roleName = user.roles?.[0]?.name;
    // Map initial role landing according to PRD Section 3 & 4.3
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
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json',
        },
      }).catch(() => {});
    }
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setCurrentUser(null);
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
    return (
      <PublicReportView
        onBackToLanding={() => setCurrentView('portal-select')}
      />
    );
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

  return (
    <div className="min-h-screen bg-[#f9f9ff] flex flex-col font-['Inter',sans-serif]">
      {/* Mobile Drawer Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        >
          <div
            className="w-64 h-full bg-[#131b2e]"
            onClick={(e) => e.stopPropagation()}
          >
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
          demoMode={demoMode}
          onToggleDemoMode={() => {
            setDemoMode(!demoMode);
            showToast(demoMode ? 'Simulation paused' : 'Telemetry stream active');
          }}
          onResetDemoData={handleResetDemoData}
          onOpenUploadModal={() => setIsUploadModalOpen(true)}
        />

        {/* View Switcher based on Role & Current View */}
        <main className="flex-1 flex flex-col">
          {currentUser?.roles?.[0]?.name === 'admin' && currentView === 'overview' ? (
            <AdminDashboard currentUser={currentUser} />
          ) : currentUser?.roles?.[0]?.name === 'analyst' && (currentView === 'overview' || currentView === 'analytics') ? (
            <AnalystDashboard currentUser={currentUser} />
          ) : currentUser?.roles?.[0]?.name === 'field_officer' && (currentView === 'overview' || currentView === 'map') ? (
            <FieldDashboard
              events={events}
              currentUser={currentUser}
              onNewObservation={(obs) => {
                const newEvt: RoadEvent = {
                  id: `EVT-${Math.floor(1000 + Math.random() * 9000)}`,
                  title: obs.title || 'Laporan Lapangan Baru',
                  location: obs.location || 'Surabaya',
                  city: 'Surabaya',
                  priority: obs.priority || 'HIGH',
                  timeAgo: 'Baru saja',
                  timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  category: obs.category || 'pothole',
                  assignedTeam: 'Tim Reaksi Cepat PU',
                  status: 'Awaiting Review',
                  confidence: 0.94,
                  observedMinutes: 1,
                  corroboratingReports: 1,
                  trafficExposure: 'High',
                  cameraFeedUrl: 'https://images.unsplash.com/photo-1584467735815-f778f274e296?auto=format&fit=crop&w=800&q=80',
                  description: obs.description || '',
                  severityScore: 82,
                  persistenceScore: 70,
                  recurrenceScore: 60,
                  exposureScore: 85,
                  corroborationScore: 90,
                  recommendedAction: 'Perlu verifikasi teknis supervisor',
                  responsibleTeam: 'Dinas Sumber Daya Air & Bina Marga',
                  mapCoordinates: { x: 50, y: 50, lat: -7.275, lng: 112.745 },
                };
                setEvents((prev) => [newEvt, ...prev]);
                showToast('Laporan observasi berhasil dikirim ke antrean pusat');
              }}
            />
          ) : currentUser?.roles?.[0]?.name === 'maintenance_officer' && (currentView === 'overview' || currentView === 'maintenance') ? (
            <MaintenanceDashboard
              tasks={tasks}
              currentUser={currentUser}
              onUpdateStatus={handleUpdateTaskStatus}
            />
          ) : currentUser?.roles?.[0]?.name === 'supervisor' && currentView === 'overview' ? (
            <SupervisorDashboard
              events={events}
              tasks={tasks}
              currentUser={currentUser}
              onNavigate={(view) => setCurrentView(view)}
              onSelectEvent={handleSelectEvent}
              onOpenWorkOrderModal={handleOpenWorkOrderModal}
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
                  inMaintCount={tasks.filter((t) => t.status === 'In progress').length}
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
                    onUpdateEventPhoto={handleUpdateEventPhoto}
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

              {currentView === 'maintenance' && (
                <MaintenanceView
                  tasks={tasks}
                  onOpenNewTaskModal={() => setIsNewTaskModalOpen(true)}
                  onUpdateTaskStatus={handleUpdateTaskStatus}
                />
              )}

              {currentView === 'analytics' && (
                <AnalyticsView
                  onInspectLocation={(loc) => {
                    showToast(`Inspecting location: ${loc}`);
                    setCurrentView('map');
                  }}
                />
              )}

              {currentView === 'ai-monitor' && (
                <AIMonitorView />
              )}

              {currentView === 'settings' && (
                <SettingsView />
              )}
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
        onSubmit={handleCreateWorkOrder}
      />

      <NewTaskModal
        isOpen={isNewTaskModalOpen}
        onClose={() => setIsNewTaskModalOpen(false)}
        onSubmit={handleCreateTask}
      />

      <UploadPhotoModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onUploadSuccess={handleUploadPhotoSuccess}
      />

      <CopilotAssistant 
        currentView={currentView}
        onNavigate={setCurrentView}
        events={events}
        onOpenUploadModal={() => setIsUploadModalOpen(true)}
        onResetDemoData={handleResetDemoData}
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
