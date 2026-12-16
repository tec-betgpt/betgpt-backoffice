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
  period: {
    sessions: number;
    identified_sessions: number;
    identification_rate: number | null;
    avg_duration_seconds: number | null;
    avg_identified_duration_seconds: number | null;
  };
  granularity: "day" | "hour";
  daily: SiteTrackingSessionDay[];
}

export interface PulsePeriod {
  start_date?: string;
  end_date?: string;
}

export interface SiteTrackingState {
  status: SiteTrackingStatus;
  tracker: (SiteTrackerSettings & { created_at: string | null }) | null;
  activity: {
    last_event_at: string | null;
    range: { from: string; to: string };
    period: {
      visitors: number;
      identified_players: number;
      sessions: number;
      pageviews: number;
      top_pages: { path: string; pageviews: number }[];
    };
    top_favorites: { game: string | null; favorited: number; unfavorited: number; visitors: number }[];
    online_now: number;
    sessions: SiteTrackingSessions;
  } | null;
}

export type SiteRuleTrigger = "pageview" | "click" | "time_on_page" | "scroll";
export type SiteRuleAction = "popup" | "code" | "iframe";
export type SiteRuleAudience = "all" | "logged_in" | "anonymous" | "target_audience";
export type SiteRuleFrequency = "session" | "day" | "once" | "always";

export interface SiteRuleInput {
  name: string;
  is_active: boolean;
  trigger_type: SiteRuleTrigger;
  trigger_config: {
    page_match?: "any" | "equals" | "contains" | "starts_with";
    page_value?: string | null;
    selector?: string | null;
    seconds?: number | null;
    percent?: number | null;
  };
  action_type: SiteRuleAction;
  action_config: {
    marketing_asset_id?: number | null;
    html?: string | null;
    url?: string | null;
    width?: number | null;
    height?: number | null;
  };
  audience: SiteRuleAudience;
  target_audience_id: number | null;
  frequency: SiteRuleFrequency;
  starts_at: string | null;
  ends_at: string | null;
}

export interface SiteRule extends SiteRuleInput {
  id: number;
  created_at: string | null;
  stats: { shown: number; clicked: number; closed: number };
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

export type PulseDeliveryTarget =
  | { target: "players"; player_ids: number[] }
  | ({ target: "list"; list: PulseList; path?: string | null } & PulsePeriod)
  | { target: "target_audience"; target_audience_id?: number | null };

export interface PulseDelivery {
  id: string;
  popup: string | null;
  created_by: string | null;
  created_at: string;
  expires_at: string;
  total: number;
  delivered: number;
  shown: number;
  clicked: number;
  closed: number;
}

export interface SiteFavoriteConfig {
  selector?: string | null;
  active_selector?: string | null;
  name_selector?: string | null;
}

export interface SiteIdentifySource {
  /** request: token (JWT) que o site manda nas chamadas à própria API; key é o endereço da API. */
  storage: "localStorage" | "sessionStorage" | "cookie" | "window" | "request";
  key: string;
  path?: string | null;
  jwt?: string | null;
  prefix?: string | null;
}

export type SiteSocketWhen = "always" | "change" | "down" | "up";

export interface SiteSocketRule {
  message: string;
  event?: string | null;
  value_path?: string | null;
  divide_by?: number | null;
  when?: SiteSocketWhen;
  fields?: string[] | null;
  remember?: boolean;
  needs_context?: boolean;
  only_if_path?: string | null;
  only_if_value?: string | null;
  once_path?: string | null;
}

export interface SiteSocketConfig {
  url?: string | null;
  rules: SiteSocketRule[];
}

export interface SiteNotificationConfig {
  enabled: boolean;
  selector?: string | null;
  color?: string | null;
  icon?: "envelope" | "bell" | null;
}

export type PulseNotificationTarget = "everyone" | "list" | "target_audience";

export interface PulseNotificationInput {
  title: string;
  body?: string | null;
  image_url?: string | null;
  link_url?: string | null;
  link_label?: string | null;
  target: PulseNotificationTarget;
  list?: PulseList | null;
  target_audience_id?: number | null;
  expires_days: number;
}

export interface PulseNotification {
  id: number;
  title: string;
  body: string | null;
  image_url: string | null;
  link_url: string | null;
  link_label: string | null;
  audience: string | null;
  recipients: number;
  reads: number;
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
}

export interface SiteTrackerSettings {
  public_key: string;
  is_active: boolean;
  allowed_domains: string[];
  detects_login: boolean;
  identify_source: SiteIdentifySource | null;
  favorite_config: SiteFavoriteConfig | null;
  consent_config: SiteConsentConfig | null;
  socket_config?: SiteSocketConfig | null;
  datalayer_config?: SiteSocketConfig | null;
  notification_config?: SiteNotificationConfig | null;
  snippet: string;
}

export interface SiteConsentConfig {
  mode: "none" | "required";
  storage?: "cookie" | "localStorage" | "sessionStorage" | "window" | "google" | null;
  key?: string | null;
  path?: string | null;
  match?: string | null;
}

export interface SiteTrackingSettingsPayload {
  is_active?: boolean;
  allowed_domains?: string[];
  identify_source?: { storage: string; key: string; path?: string; jwt?: string; prefix?: string } | null;
  favorite_config?: SiteFavoriteConfig | null;
  consent_config?: SiteConsentConfig | null;
  socket_config?: SiteSocketConfig | null;
  datalayer_config?: SiteSocketConfig | null;
  notification_config?: SiteNotificationConfig | null;
}

export default {
  async activate(projectId: number): Promise<SiteTrackerSettings> {
    const { data } = await api.post(`/projects/${projectId}/site-tracking`);
    return data.data;
  },

  async updateSettings(projectId: number, payload: SiteTrackingSettingsPayload): Promise<SiteTrackerSettings> {
    const { data } = await api.put(`/projects/${projectId}/site-tracking/settings`, payload);
    return data.data;
  },

  async rotateKey(projectId: number): Promise<SiteTrackerSettings> {
    const { data } = await api.post(`/projects/${projectId}/site-tracking/rotate-key`);
    return data.data;
  },

  async show(projectId: number, period: PulsePeriod = {}): Promise<SiteTrackingState> {
    const { data } = await api.get(`/projects/${projectId}/site-tracking`, { params: period });
    return data.data;
  },

  async rules(projectId: number): Promise<SiteRule[]> {
    const { data } = await api.get(`/projects/${projectId}/site-rules`);
    return data.data;
  },

  async createRule(projectId: number, payload: SiteRuleInput): Promise<SiteRule> {
    const { data } = await api.post(`/projects/${projectId}/site-rules`, payload);
    return data.data;
  },

  async updateRule(projectId: number, id: number, payload: SiteRuleInput): Promise<SiteRule> {
    const { data } = await api.put(`/projects/${projectId}/site-rules/${id}`, payload);
    return data.data;
  },

  async deleteRule(projectId: number, id: number): Promise<void> {
    await api.delete(`/projects/${projectId}/site-rules/${id}`);
  },
  async notifications(projectId: number): Promise<PulseNotification[]> {
    const { data } = await api.get(`/projects/${projectId}/site-notifications`);
    return data.data;
  },

  async sendNotification(projectId: number, payload: PulseNotificationInput): Promise<{ message: string; recipients: number }> {
    const { data } = await api.post(`/projects/${projectId}/site-notifications`, payload);
    return { message: data.message, recipients: data.data.recipients };
  },

  async deleteNotification(projectId: number, id: number): Promise<void> {
    await api.delete(`/projects/${projectId}/site-notifications/${id}`);
  },

  async deliveries(projectId: number): Promise<PulseDelivery[]> {
    const { data } = await api.get(`/projects/${projectId}/site-deliveries`);
    return data.data;
  },

  async sendPopup(
    projectId: number,
    payload: Record<string, unknown> & { marketing_asset_id: number; expires_minutes: number },
  ): Promise<{ id: string; total: number }> {
    const { data } = await api.post(`/projects/${projectId}/site-deliveries`, payload);
    return data.data;
  },

  async players(
    projectId: number,
    params: { list: PulseList; path?: string | null; page?: number; per_page?: number } & PulsePeriod,
  ): Promise<PulsePlayersPage> {
    const { data } = await api.get(`/projects/${projectId}/site-tracking/players`, { params });
    return data.data;
  },
};

export interface PulsePlayerProfile {
  days: number;
  summary: {
    is_online: boolean;
    last_seen_at: string | null;
    current_page: string | null;
    last_page: string | null;
    sessions: number;
    pageviews: number;
    avg_duration_seconds: number | null;
    first_seen_at: string | null;
    first_attribution: Record<string, string> | null;
  };
  sessions: {
    id: number;
    started_at: string | null;
    duration_seconds: number;
    pageviews: number;
    landing_path: string | null;
    origin: string;
    campaign: { id: number; name: string; channel: string | null } | null;
    device: string;
  }[];
  top_pages: { path: string; views: number; last_at: string | null }[];
  searches: { term: string | null; path: string; at: string | null }[];
  favorites: { action: string; game: string | null; path: string; at: string | null }[];
  actions: { action: string; name: string | null; source: "regra" | "envio"; path: string; at: string | null }[];
  conversations: {
    id: number;
    status: "bot" | "waiting" | "human" | "closed";
    handoff_reason: string | null;
    player_messages: number;
    started_at: string | null;
    last_message_at: string | null;
  }[];
}

export async function erasePulsePlayerData(projectId: number, playerId: number): Promise<{ sessions: number; visitors: number; conversations: number; deliveries: number }> {
  const { data } = await api.delete(`/projects/${projectId}/site-tracking/players/${playerId}`);
  return data.data;
}

export async function getPulsePlayerProfile(projectId: number, playerId: number): Promise<PulsePlayerProfile> {
  const { data } = await api.get(`/projects/${projectId}/site-tracking/players/${playerId}`, { silent: true });
  return data.data;
}
