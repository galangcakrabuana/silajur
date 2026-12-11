export type UserRole = 'admin' | 'supervisor' | 'field_officer' | 'maintenance_officer' | 'analyst';

export interface AuthUser {
  id: number;
  username: string;
  name: string;
  email: string | null;
  roles: {
    name: UserRole;
    label: string;
    dashboard_url: string;
  }[];
  permissions: string[];
}

export type MenuView =
  | 'portal-select'
  | 'login'
  | 'report'
  | 'landing'
  | 'overview'
  | 'map'
  | 'events'
  | 'maintenance'
  | 'analytics'
  | 'ai-monitor'
  | 'settings';

export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';

/**
 * Display status. This intentionally covers both the report lifecycle and the
 * work-order lifecycle so the UI never has to invent a third vocabulary.
 */
export type EventStatus =
  | 'Pending'
  | 'In progress'
  | 'Verification Pending'
  | 'Resolved'
  | 'Rejected'
  | 'Scheduled'
  | 'Awaiting Review'
  | 'Monitoring';

export type ReportCategory =
  | 'water'
  | 'pothole'
  | 'debris'
  | 'guardrail'
  | 'signal'
  | 'sensor'
  | 'cracking'
  | 'other';

export interface AiDetection {
  class_name: string;
  confidence: number;
  severity?: string;
  box?: number[];
}

export interface RoadEvent {
  id: string;
  /** Database primary key of the underlying citizen report (when available). */
  reportId?: number;
  title: string;
  location: string;
  city: string;
  priority: Priority;
  timeAgo: string;
  timestamp: string;
  category: ReportCategory;
  assignedTeam: string;
  status: EventStatus;
  /** AI confidence in percent (0-100). 0 when no AI analysis is available. */
  confidence: number;
  observedMinutes: number;
  corroboratingReports: number;
  trafficExposure: 'High' | 'Medium' | 'Low';
  cameraFeedUrl: string;
  hasBoundingBox?: boolean;
  boundingBoxLabel?: string;
  aiDetections?: AiDetection[];
  description: string;
  severityScore: number;
  persistenceScore?: number;
  recurrenceScore?: number;
  exposureScore?: number;
  corroborationScore?: number;
  recommendedAction: string;
  responsibleTeam: string;
  mapCoordinates: { x: number; y: number; lat?: number; lng?: number };
}

export interface MaintenanceTask {
  /** Backend numeric id rendered as a string; used for API calls. */
  id: string;
  backendId?: number;
  workOrderCode?: string;
  issue: string;
  priority: Priority;
  assignedTeam: string;
  status: EventStatus;
  lastUpdate: string;
  category: string;
  location: string;
}

export interface CitizenReportRecord {
  id: number;
  tracking_code: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  category: string;
  description: string;
  reporter_name: string | null;
  media_path: string | null;
  ai_detection_results: { detections?: AiDetection[] } | null;
  ai_predicted_class: string | null;
  ai_confidence: number | null;
  severity: string;
  severity_score: number;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

export interface WorkOrderRecord {
  id: number;
  work_order_code: string;
  citizen_report_id: number | null;
  issue: string;
  location: string;
  latitude?: number | null;
  longitude?: number | null;
  category: string;
  priority: string;
  assigned_team: string;
  status: string;
  notes: string | null;
  created_at: string;
}

export interface AnalyticsData {
  range_days: number;
  totals: {
    reports: number;
    work_orders: number;
    reports_open: number;
    reports_closed: number;
  };
  status_breakdown: { status: string; count: number }[];
  category_breakdown: { category: string; count: number }[];
  daily_series: { date: string; reported: number; resolved: number }[];
  avg_resolution_hours: number | null;
  avg_ai_confidence_pct: number | null;
  detection_rate_pct: number | null;
  maintenance_efficiency_pct: number | null;
}
