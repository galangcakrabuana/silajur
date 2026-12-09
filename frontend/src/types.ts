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

export type EventStatus = 'In progress' | 'Scheduled' | 'Awaiting Review' | 'Resolved' | 'Monitoring';

export interface RoadEvent {
  id: string;
  title: string;
  location: string;
  city: string;
  priority: Priority;
  timeAgo: string;
  timestamp: string;
  category: 'water' | 'pothole' | 'debris' | 'guardrail' | 'signal' | 'sensor';
  assignedTeam: string;
  status: EventStatus;
  confidence: number;
  observedMinutes: number;
  corroboratingReports: number;
  trafficExposure: 'High' | 'Medium' | 'Low';
  cameraFeedUrl: string;
  hasBoundingBox?: boolean;
  boundingBoxLabel?: string;
  description: string;
  severityScore: number;
  persistenceScore: number;
  recurrenceScore: number;
  exposureScore: number;
  corroborationScore: number;
  recommendedAction: string;
  responsibleTeam: string;
  mapCoordinates: { x: number; y: number; lat?: number; lng?: number };
}

export interface MaintenanceTask {
  id: string;
  issue: string;
  priority: Priority;
  assignedTeam: string;
  status: EventStatus;
  lastUpdate: string;
  category: string;
  location: string;
}

export interface TransparencyLogEntry {
  id: string;
  timestamp: string;
  eventId: string;
  decisionType: string;
  confidence: number;
  verification: 'Verified - True Pos' | 'Pending Review' | 'False Positive' | 'Under Investigation';
}

export interface RecurringIssue {
  locationId: string;
  issueType: string;
  frequency: string;
  status: 'Requires Structural Review' | 'Monitoring' | 'Scheduled Maint.' | 'Repaired';
}
