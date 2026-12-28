import api from "./base";

export type McpUsageStatus = "success" | "error";

export interface McpUsageUser {
  id: number | null;
  name: string;
  email: string | null;
}

export interface McpUsageWorkspace {
  filter_id: string | null;
  label: string;
  type: "project" | "group" | "all" | "none" | "other" | string;
}

export interface McpUsageItem {
  id: number;
  user: McpUsageUser;
  tool: string;
  status: McpUsageStatus;
  duration_ms: number;
  client: string | null;
  workspace: McpUsageWorkspace;
  error: string | null;
  occurred_at: string | null;
}

export interface McpUsageStats {
  calls: number;
  successes: number;
  failures: number;
  success_rate: number | null;
  avg_duration_ms: number | null;
  active_users: number;
  tools_used: number;
}

export interface McpUsageSeriesPoint {
  date: string;
  calls: number;
  failures: number;
}

export interface McpUsageByTool {
  tool: string;
  calls: number;
  failures: number;
  avg_duration_ms: number | null;
}

export interface McpUsageByUser {
  user_id: number | null;
  main_api_user_id: number | null;
  name: string;
  email: string | null;
  calls: number;
  failures: number;
  last_used_at: string | null;
}

export interface McpUsageByProject {
  filter_id: string | null;
  label: string;
  type: string;
  calls: number;
  failures: number;
}

export interface McpUsageFilterOption {
  filter_id: string;
  label: string;
  type: string;
}

export interface McpUsagePagination {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface McpUsageOptions {
  tools: string[];
  filters: McpUsageFilterOption[];
  users: McpUsageUser[];
}

export interface McpUsageResponse {
  items: McpUsageItem[];
  pagination: McpUsagePagination;
  stats: McpUsageStats;
  series: McpUsageSeriesPoint[];
  by_tool: McpUsageByTool[];
  by_user: McpUsageByUser[];
  by_project: McpUsageByProject[];
  options: McpUsageOptions;
}

export interface McpUsageParams {
  days?: number;
  user_id?: number | null;
  filter?: string | null;
  tool?: string | null;
  status?: McpUsageStatus | null;
  page?: number;
  per_page?: number;
}

export const EMPTY_MCP_USAGE_STATS: McpUsageStats = {
  calls: 0,
  successes: 0,
  failures: 0,
  success_rate: null,
  avg_duration_ms: null,
  active_users: 0,
  tools_used: 0,
};

/**
 * Visão administrativa (proprietário) do uso global do MCP.
 */
export default {
  async list(params: McpUsageParams = {}): Promise<McpUsageResponse> {
    const query: Record<string, string | number> = {};

    Object.entries(params).forEach(([key, value]) => {
      if (value === null || value === undefined || value === "") return;
      query[key] = value as string | number;
    });

    const { data } = await api.get("/mcp/usage", { params: query });
    const payload = data?.data ?? {};

    return {
      items: payload.items ?? [],
      pagination: payload.pagination ?? {
        current_page: 1,
        last_page: 1,
        per_page: params.per_page ?? 25,
        total: 0,
      },
      stats: { ...EMPTY_MCP_USAGE_STATS, ...(payload.stats ?? {}) },
      series: payload.series ?? [],
      by_tool: payload.by_tool ?? [],
      by_user: payload.by_user ?? [],
      by_project: payload.by_project ?? [],
      options: {
        tools: payload.options?.tools ?? [],
        filters: payload.options?.filters ?? [],
        users: payload.options?.users ?? [],
      },
    };
  },
};
