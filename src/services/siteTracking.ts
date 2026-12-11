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

export default {
  async show(projectId: number): Promise<SiteTrackingState> {
    const { data } = await api.get(`/projects/${projectId}/site-tracking`);
    return data.data;
  },
};
