import api from "@/services/base";

export type PushSegment =
  | "all"
  | "neverDeposited"
  | "onlyDeposited"
  | "activeLastDays"
  | "inactivePlayDays"
  | "lastLoginDays"
  | "inactiveDepositorsDays";

export type PushNotification = {
  id: string;
  title?: string | null;
  body?: string | null;
  url?: string | null;
  image?: string | null;
  channels?: string[] | null;
  segment?: string | null;
  user_ids?: string[] | null;
  schedule_at?: string | null;
  status?: string | null;
  target_count?: number | null;
  sent_count?: number | null;
  failed_count?: number | null;
  clicked_count?: number | null;
  pending_count?: number | null;
  created_at?: string | null;
  [key: string]: unknown;
};

export type PushPayload = {
  title?: string;
  body?: string;
  url?: string | null;
  image?: string | null;
  channels?: string[];
  user_ids?: string[];
  segment?: PushSegment;
  schedule_at?: string | null;
};

export type PushPagination = {
  page?: number;
  limit?: number;
  has_more?: boolean;
};

export type PushListResponse = {
  pushes: PushNotification[];
  pagination: PushPagination | null;
};

export const PUSH_SEGMENTS: Array<{ value: PushSegment; label: string }> = [
  { value: "all", label: "Todos os jogadores" },
  { value: "neverDeposited", label: "Nunca depositaram" },
  { value: "onlyDeposited", label: "Já depositaram" },
  { value: "activeLastDays", label: "Ativos nos últimos dias" },
  { value: "inactivePlayDays", label: "Inativos em apostas" },
  { value: "lastLoginDays", label: "Sem login recente" },
  { value: "inactiveDepositorsDays", label: "Depositantes inativos" },
];

export const notifications = {
  async index(filterId: string, params: { page?: number; limit?: number } = {}): Promise<PushListResponse> {
    const { data } = await api.get<Partial<PushListResponse>>("/gamification/platform/push", {
      params: { filter_id: filterId, page: params.page ?? 1, limit: params.limit ?? 20 },
    });

    return {
      pushes: data.pushes ?? [],
      pagination: data.pagination ?? null,
    };
  },

  async show(filterId: string, id: string): Promise<PushNotification> {
    const { data } = await api.get<{ push: PushNotification }>(`/gamification/platform/push/${id}`, {
      params: { filter_id: filterId },
    });
    return data.push;
  },

  async preview(filterId: string, payload: PushPayload): Promise<Record<string, unknown>> {
    const { data } = await api.post<{ preview: Record<string, unknown> }>("/gamification/platform/push/preview", {
      filter_id: filterId,
      ...payload,
    });
    return data.preview ?? {};
  },

  async send(filterId: string, payload: PushPayload): Promise<PushNotification> {
    const { data } = await api.post<{ push: PushNotification }>("/gamification/platform/push", {
      filter_id: filterId,
      ...payload,
    });
    return data.push;
  },

  async cancel(filterId: string, id: string): Promise<PushNotification> {
    const { data } = await api.post<{ push: PushNotification }>(`/gamification/platform/push/${id}/cancel`, {
      filter_id: filterId,
    });
    return data.push;
  },
};

export default notifications;
