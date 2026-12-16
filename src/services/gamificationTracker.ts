import api from "./base";

export type GamificationIdentifySource = {
  storage: "localStorage" | "sessionStorage" | "cookie" | "window";
  key: string;
  path?: string | null;
  jwt?: string | null;
};

export type GamificationConsentConfig = {
  mode: "none" | "required";
  storage?: string | null;
  key?: string | null;
  path?: string | null;
  match?: string | null;
};

export type GamificationLauncherIcon = "gift" | "gamepad" | "trophy";

export interface GamificationLauncherConfig {
  selector?: string | null;
  icon?: GamificationLauncherIcon | null;
}

export interface GamificationTrackerSettings {
  public_key: string;
  is_active: boolean;
  allowed_domains: string[];
  identify_source: GamificationIdentifySource | null;
  consent_config: GamificationConsentConfig | null;
  launcher_config?: GamificationLauncherConfig | null;
  snippet: string;
  created_at: string | null;
}

export interface GamificationTrackerState {
  tracker: GamificationTrackerSettings | null;
  status: "not_installed" | "waiting" | "active" | "idle" | "disabled";
  last_seen_at: string | null;
}

export type GamificationTrackerSettingsPayload = {
  is_active?: boolean;
  allowed_domains?: string[];
  identify_source?: GamificationIdentifySource | null;
  consent_config?: GamificationConsentConfig;
  launcher_config?: GamificationLauncherConfig | null;
};

const base = (projectId: number) => `/projects/${projectId}/gamification/tracker`;

export default {
  async show(projectId: number): Promise<GamificationTrackerState> {
    const { data } = await api.get<GamificationTrackerState>(base(projectId));
    return data;
  },

  async activate(projectId: number): Promise<GamificationTrackerState> {
    const { data } = await api.post<GamificationTrackerState>(base(projectId));
    return data;
  },

  async updateSettings(projectId: number, payload: GamificationTrackerSettingsPayload): Promise<GamificationTrackerState> {
    const { data } = await api.put<GamificationTrackerState>(`${base(projectId)}/settings`, payload);
    return data;
  },

  async rotateKey(projectId: number): Promise<GamificationTrackerState> {
    const { data } = await api.post<GamificationTrackerState>(`${base(projectId)}/rotate-key`);
    return data;
  },
};
