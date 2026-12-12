import api from "./base";

export type SiteTrackingStatus = "not_installed" | "waiting" | "active" | "idle" | "disabled";

export interface SiteTrackingSessionDay {
  date: string;
  sessions: number;
  identified_sessions: number;
  avg_duration_seconds: number | null;
  avg_identified_duration_seconds: number | null;
}

export interface SiteTrackingSessions {
  active_now: number;
  identified_active_now: number;
  last_24h: {
    sessions: number;
    identified_sessions: number;
    identification_rate: number | null;
    avg_duration_seconds: number | null;
    avg_identified_duration_seconds: number | null;
  };
  daily: SiteTrackingSessionDay[];
}

export interface SiteTrackingState {
  status: SiteTrackingStatus;
  tracker: {
    public_key: string;
    is_active: boolean;
    allowed_domains: string[];
    detects_login: boolean;
    snippet: string;
    created_at: string | null;
  } | null;
  activity: {
    last_event_at: string | null;
    last_24h: {
      visitors: number;
      identified_players: number;
      sessions: number;
      pageviews: number;
      top_pages: { path: string; pageviews: number }[];
    };
    online_now: number;
    sessions: SiteTrackingSessions;
  } | null;
}

export type PulseList = "online" | "active" | "visited" | "page";

export interface PulsePlayer {
  player_id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  current_page: { path: string | null; title: string | null; at: string | null } | null;
  session: {
    started_at: string | null;
    last_activity_at: string | null;
    duration_seconds: number;
    active: boolean;
    identified: boolean;
    utm_source: string | null;
  } | null;
  stats: { sessions?: number; seconds?: number; views?: number };
}

export interface PulsePlayersPage {
  data: PulsePlayer[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export default {
  async show(projectId: number): Promise<SiteTrackingState> {
    const { data } = await api.get(`/projects/${projectId}/site-tracking`);
    return data.data;
  },
  async players(projectId: number, params: { list: PulseList; path?: string | null; page?: number; per_page?: number }): Promise<PulsePlayersPage> {
    const { data } = await api.get(`/projects/${projectId}/site-tracking/players`, { params });
    return data.data;
  },
};
