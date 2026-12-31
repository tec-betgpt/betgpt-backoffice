import api from "@/services/base";
import type { GameRef, LevelScope, Paginated } from "@/contracts/gamification";

export type MissionType = "one_time" | "recurring_daily" | "recurring_weekly" | "recurring_monthly";
export type TriggerEvent =
  | "bet"
  | "deposit"
  | "first_deposit"
  | "withdrawal"
  | "coupon"
  | "freespin"
  | "minigame_win"
  | "minigame_play"
  | "login";

export type ReconcileResult = {
  ok: boolean;
  players: number;
  created: number;
  skipped: number;
  errors: string[];
};

export type MissionObjective = {
  label: string;
  triggerEvent: TriggerEvent;
  progressType: "count" | "sum";
  targetValue: number;
  minValue: number;
  gameFilters: GameRef[];
  streakDays?: number;
};

export type Mission = LevelScope & {
  id: number;
  name: string;
  description: string;
  icon: string;
  image: string | null;
  type: MissionType;
  active: boolean;
  featured: boolean;
  sortOrder: number;
  triggerEvent: TriggerEvent;
  triggerConditions: Record<string, unknown>;
  targetValue: number;
  progressType: "count" | "sum";
  minValue: number;
  objectives: MissionObjective[];
  gameFilters?: GameRef[];
  requiresOptIn: boolean;
  ctaLabel: string | null;
  rewardXp: number;
  rewardPoints: number;
  rewardBadgeId: number | null;
  rewardCustom: Record<string, unknown> | null;
  validFrom: string | null;
  validUntil: string | null;
  requiredMissionIds: number[];
  requiredMissionsMode: "all" | "any";
  hideWhenLocked: boolean;
  lockedDescription: string | null;
};

export type MissionLead = {
  leadId: number;
  name: string;
  email: string;
  status: "in_progress" | "completed" | "claimed";
  progress: number;
  target: number;
  startedAt: string | null;
  completedAt: string | null;
};

export type MissionsResponse = {
  missions: Mission[];
  badges: Array<{ id: number; name: string }>;
  levels: Array<{ level: number; name: string; color: string }>;
  availableTags: Array<{ id: number; name: string }>;
  missionLeadCounts: Record<number, { completed: number; inProgress: number }>;
  hideClaimedMissions: boolean;
};

const asList = <T>(value: T[] | undefined): T[] => value ?? [];

export const missions = {
  async index(filterId: string, hideClaimed = false): Promise<MissionsResponse> {
    const { data } = await api.get<Partial<MissionsResponse>>("/gamification/missions", {
      params: { filter_id: filterId, hide_claimed: hideClaimed ? 1 : 0 },
    });

    return {
      missions: asList(data.missions),
      badges: asList(data.badges),
      levels: asList(data.levels),
      availableTags: asList(data.availableTags),
      missionLeadCounts: data.missionLeadCounts ?? {},
      hideClaimedMissions: Boolean(data.hideClaimedMissions),
    };
  },

  async store(filterId: string, mission: Partial<Mission>): Promise<Mission> {
    const { data } = await api.post<{ mission: Mission }>("/gamification/missions", {
      filter_id: filterId,
      ...mission,
    });
    return data.mission;
  },

  async update(filterId: string, id: number, mission: Partial<Mission>): Promise<Mission> {
    const { data } = await api.put<{ mission: Mission }>(`/gamification/missions/${id}`, {
      filter_id: filterId,
      ...mission,
    });
    return data.mission;
  },

  async setActive(id: number, filterId: string, active: boolean): Promise<void> {
    await api.patch(`/gamification/missions/${id}/status`, { filter_id: filterId, active });
  },

  async reconcile(filterId: string, params: { leadId?: number; days?: number } = {}): Promise<ReconcileResult> {
    const { data } = await api.post<ReconcileResult>("/gamification/missions/reconcile", {
      filter_id: filterId,
      ...params,
    });
    return data;
  },

  async duplicate(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/missions/${id}/duplicate`, { filter_id: filterId });
  },

  async destroy(id: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/missions/${id}`, { params: { filter_id: filterId } });
  },

  async leads(
    id: number,
    filterId: string,
    params: { page?: number; search?: string; status?: string } = {},
  ): Promise<Paginated<MissionLead>> {
    const { data } = await api.get<Paginated<MissionLead>>(`/gamification/missions/${id}/leads`, {
      params: { filter_id: filterId, ...params },
    });
    return data;
  },

  async removeLead(id: number, leadId: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/missions/${id}/leads/${leadId}`, {
      params: { filter_id: filterId },
    });
  },

  async importJson(filterId: string, file: File): Promise<{ imported: number; ignored: number }> {
    const form = new FormData();
    form.append("file", file);
    form.append("filter_id", filterId);

    const { data } = await api.post<{ imported: number; ignored: number }>(
      "/gamification/missions/import",
      form,
      { headers: { "Content-Type": "multipart/form-data" } },
    );

    return data;
  },

  async exportJson(filterId: string): Promise<void> {
    const { data } = await api.get("/gamification/missions/export", {
      params: { filter_id: filterId },
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "missoes.json";
    link.click();
    URL.revokeObjectURL(url);
  },
};

export function emptyMission(): Partial<Mission> {
  return {
    name: "",
    description: "",
    icon: "🎯",
    image: null,
    type: "one_time",
    active: true,
    featured: false,
    sortOrder: 0,
    triggerEvent: "bet",
    targetValue: 10,
    progressType: "count",
    minValue: 0,
    objectives: [],
    requiresOptIn: false,
    ctaLabel: null,
    rewardXp: 50,
    rewardPoints: 100,
    rewardBadgeId: null,
    rewardCustom: null,
    validFrom: null,
    validUntil: null,
    visibilityLevels: [],
    participationLevels: [],
    visibilityTagIds: [],
    participationTagIds: [],
    requiredMissionIds: [],
    requiredMissionsMode: "all",
    hideWhenLocked: false,
    lockedDescription: null,
  };
}

export default missions;
