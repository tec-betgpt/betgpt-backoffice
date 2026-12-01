import api from "./base.js";

// Mesmos perfis que a API aceita em /campaign-mail-settings.
export const CAMPAIGN_MAIL_ROLES = ["member-proprietor", "member-admin", "member-developer"];

export type CampaignMailSettings = {
  is_enabled: boolean;
  host: string | null;
  port: number | null;
  encryption: string | null;
  username: string | null;
  from_address: string | null;
  from_name: string | null;
  has_password: boolean;
  updated_at?: string | null;
  resolved?: {
    is_ready: boolean;
    source: string;
    host: string | null;
    port: number | null;
    encryption: string | null;
    from_address: string | null;
    from_name: string | null;
  };
};

export type CampaignMailSettingsPayload = {
  is_enabled: boolean;
  host?: string | null;
  port?: number | null;
  encryption?: string | null;
  username?: string | null;
  password?: string | null;
  from_address?: string | null;
  from_name?: string | null;
};

const CampaignMailSettingsService = {
  get() {
    return api.get("/campaign-mail-settings").then((res) => {
      const body = res.data;
      // RespondsApi: { success, message, data }
      if (body?.data && typeof body.data === "object" && ("is_enabled" in body.data || "host" in body.data)) {
        return body.data as CampaignMailSettings;
      }
      // Fallback se a API devolver o payload na raiz
      if (body && typeof body === "object" && ("is_enabled" in body || "host" in body)) {
        return body as CampaignMailSettings;
      }
      return body?.data as CampaignMailSettings;
    });
  },
  save(payload: CampaignMailSettingsPayload) {
    return api.put("/campaign-mail-settings", payload).then((res) => {
      const body = res.data;
      if (body?.data && typeof body.data === "object" && ("is_enabled" in body.data || "host" in body.data)) {
        return body.data as CampaignMailSettings;
      }
      if (body && typeof body === "object" && ("is_enabled" in body || "host" in body)) {
        return body as CampaignMailSettings;
      }
      return body?.data as CampaignMailSettings;
    });
  },
};

export default CampaignMailSettingsService;
