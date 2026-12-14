import api from "@/services/base";
import type { LevelScope, Paginated } from "@/contracts/gamification";

export type ClanStatus = "draft" | "active" | "archived";

export type Clan = LevelScope & {
  id: number;
  name: string;
  description: string;
  icon: string;
  image: string | null;
  status: ClanStatus;
  entryFeeType: "free" | "points";
  entryFeeAmount: number;
  capacity: number;
  joinLevels: number[];
  joinTagIds: number[];
  sortOrder: number;
};

export type ClanSettings = {
  maxClans: number;
  cooldownDays: number;
  revokeOnLeave: boolean;
  ratingWindowDays: number;
  penaltyPointsOnSkip: number;
};

export type ClanMember = {
  leadId: number;
  name: string;
  email: string;
  level: number;
  points: number;
  joinedAt: string;
};

export type ClansResponse = {
  clans: Clan[];
  settings: ClanSettings;
  memberCounts: Record<number, number>;
  ratings: Record<number, { rating: number; tournamentsPlayed: number }>;
  levels: Array<{ level: number; name: string; color: string }>;
  availableTags: Array<{ id: number; name: string }>;
};

const DEFAULT_SETTINGS: ClanSettings = {
  maxClans: 20,
  cooldownDays: 7,
  revokeOnLeave: true,
  ratingWindowDays: 30,
  penaltyPointsOnSkip: 5,
};

export const clans = {
  async index(filterId: string): Promise<ClansResponse> {
    const { data } = await api.get<Partial<ClansResponse>>("/gamification/clans", {
      params: { filter_id: filterId },
    });

    return {
      clans: data.clans ?? [],
      settings: { ...DEFAULT_SETTINGS, ...(data.settings ?? {}) },
      memberCounts: data.memberCounts ?? {},
      ratings: data.ratings ?? {},
      levels: data.levels ?? [],
      availableTags: data.availableTags ?? [],
    };
  },

  async store(filterId: string, clan: Partial<Clan>): Promise<Clan> {
    const { data } = await api.post<{ clan: Clan }>("/gamification/clans", {
      filter_id: filterId,
      ...clan,
    });
    return data.clan;
  },

  async update(filterId: string, id: number, clan: Partial<Clan>): Promise<Clan> {
    const { data } = await api.put<{ clan: Clan }>(`/gamification/clans/${id}`, {
      filter_id: filterId,
      ...clan,
    });
    return data.clan;
  },

  async duplicate(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/clans/${id}/duplicate`, { filter_id: filterId });
  },

  async destroy(id: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/clans/${id}`, { params: { filter_id: filterId } });
  },

  async saveSettings(filterId: string, settings: ClanSettings): Promise<void> {
    await api.put("/gamification/clans/settings", { filter_id: filterId, ...settings });
  },

  async members(id: number, filterId: string, params: { page?: number; search?: string } = {}): Promise<Paginated<ClanMember>> {
    const { data } = await api.get<Paginated<ClanMember>>(`/gamification/clans/${id}/members`, {
      params: { filter_id: filterId, ...params },
    });
    return data;
  },

  async addMember(id: number, filterId: string, leadId: number): Promise<void> {
    await api.post(`/gamification/clans/${id}/members`, { filter_id: filterId, leadId });
  },

  async removeMember(id: number, filterId: string, leadId: number): Promise<void> {
    await api.delete(`/gamification/clans/${id}/members/${leadId}`, {
      params: { filter_id: filterId },
    });
  },

  async searchLeads(filterId: string, search: string): Promise<Array<{ id: number; name: string; email: string }>> {
    const { data } = await api.get<{ leads?: Array<{ id: number; name: string; email: string }> }>(
      "/gamification/leads/search",
      { params: { filter_id: filterId, search } },
    );
    return data.leads ?? [];
  },
};

export default clans;
