import api from "./base.js";

export interface ClickMinuteLinkClicks {
  link_id: number;
  code: string;
  short_url: string;
  clicks: number;
}

export interface ClickMinutePoint {
  minute: string;
  clicks: number;
  by_link?: ClickMinuteLinkClicks[];
}

export interface RedirectLatency {
  p50_ms: number | null;
  p95_ms: number | null;
  p99_ms: number | null;
  sample_size: number;
}

export interface RedirectErrors {
  "4xx": number;
  "5xx": number;
}

export interface UnhealthyLinkItem {
  link_id: number;
  link_destination_id: number;
  url: string;
  status: "ok" | "unreachable" | "timeout" | "error" | string;
  http_status: number | null;
  response_time_ms: number | null;
  error_message: string | null;
  checked_at: string | null;
}

export interface CanonicalCampaignClicks {
  campaign_id: string;
  link_id: number;
  clicks: number;
}

export interface CanonicalClicks {
  total: number;
  by_campaign: CanonicalCampaignClicks[];
  since: string;
}

export interface LinkEngineMonitorResponse {
  total_clicks?: number | null;
  clicks_last_1h?: number | null;
  clicks_last_24h?: number | null;
  clicks_last_5min: number;
  clicks_per_minute_24h: ClickMinutePoint[];
  canonical_clicks: CanonicalClicks;
  queue_pending: number;
  avg_processing_delay_ms: number | null;
  redirect_latency: RedirectLatency;
  redirect_errors: RedirectErrors;
  unhealthy_links: UnhealthyLinkItem[];
}

export interface LinkEngineDailyClicks {
  date: string;
  clicks: number;
}

export interface LinkEngineMonthlyClicks {
  month: string;
  clicks: number;
  cumulative: number;
}

export interface LinkEngineMonitorHistoryResponse {
  clicks_per_day?: LinkEngineDailyClicks[];
  clicks_per_day_30d: LinkEngineDailyClicks[];
  monthly_clicks: LinkEngineMonthlyClicks[];
}

export interface LinkEngineMonitorParams {
  filter_id?: string | number;
  days?: number;
}

export default {
  async monitor(
    params: LinkEngineMonitorParams = {},
  ): Promise<LinkEngineMonitorResponse> {
    const { data } = await api.get("/link-engine/monitor", { params });
    return data;
  },

  async history(
    params: LinkEngineMonitorParams = {},
  ): Promise<LinkEngineMonitorHistoryResponse> {
    const { data } = await api.get("/link-engine/monitor/history", { params });
    return data;
  },
};
