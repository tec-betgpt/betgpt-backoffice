import api from "@/services/base";

export type AchievementRarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export type AchievementCategory =
  | "milestones"
  | "store"
  | "raffles"
  | "levels"
  | "missions"
  | "general";

export type Achievement = {
  id: number;
  name: string;
  description: string;
  icon: string;
  image: string | null;
  rarity: AchievementRarity;
  category: AchievementCategory;
  systemCode: string | null;
  sortOrder: number;
  active: boolean;
  leadCount: number;
};

export type SystemAchievementDefinition = {
  name: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  category: AchievementCategory;
  sortOrder: number;
  grantDescription: string;
};

export type AchievementsResponse = {
  badges: Achievement[];
  systemBadgeDefinitionsByCode: Record<string, SystemAchievementDefinition>;
};

export const achievements = {
  async index(filterId: string): Promise<AchievementsResponse> {
    const { data } = await api.get<Partial<AchievementsResponse>>("/gamification/achievements", {
      params: { filter_id: filterId },
    });

    return {
      badges: data.badges ?? [],
      systemBadgeDefinitionsByCode: data.systemBadgeDefinitionsByCode ?? {},
    };
  },

  async store(filterId: string, achievement: Partial<Achievement>): Promise<Achievement> {
    const { data } = await api.post<{ badge: Achievement }>("/gamification/achievements", {
      filter_id: filterId,
      ...achievement,
    });
    return data.badge;
  },

  async update(
    filterId: string,
    id: number,
    achievement: Partial<Achievement>,
    systemCode?: string | null,
  ): Promise<Achievement> {
    let payload: Partial<Achievement> = achievement;
    if (systemCode) {
      const { category: _category, rarity: _rarity, ...cosmetics } = achievement;
      payload = cosmetics;
    }

    const { data } = await api.put<{ badge: Achievement }>(`/gamification/achievements/${id}`, {
      filter_id: filterId,
      ...payload,
    });
    return data.badge;
  },

  async setActive(id: number, filterId: string, active: boolean): Promise<void> {
    await api.patch(`/gamification/achievements/${id}/status`, { filter_id: filterId, active });
  },

  async destroy(id: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/achievements/${id}`, { params: { filter_id: filterId } });
  },

  async leads(id: number, filterId: string): Promise<Array<{ leadId: number; name: string; email: string; earnedAt: string }>> {
    const { data } = await api.get<{ leads?: Array<{ leadId: number; name: string; email: string; earnedAt: string }> }>(
      `/gamification/achievements/${id}/leads`,
      { params: { filter_id: filterId } },
    );
    return data.leads ?? [];
  },
};

export const RARITY_META: Record<
  AchievementRarity,
  { label: string; cardClass: string; badgeClass: string }
> = {
  common: {
    label: "Comum",
    cardClass: "border-zinc-600/60 bg-zinc-900/40",
    badgeClass: "border-zinc-500/40 bg-zinc-500/15 text-zinc-300",
  },
  uncommon: {
    label: "Incomum",
    cardClass: "border-emerald-600/60 bg-emerald-950/40",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-400",
  },
  rare: {
    label: "Raro",
    cardClass: "border-sky-600/60 bg-sky-950/40",
    badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-400",
  },
  epic: {
    label: "Épico",
    cardClass: "border-violet-600/60 bg-violet-950/40",
    badgeClass: "border-violet-500/40 bg-violet-500/15 text-violet-400",
  },
  legendary: {
    label: "Lendário",
    cardClass: "border-amber-600/70 bg-amber-950/40",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-400",
  },
};

export const CATEGORY_LABEL: Record<AchievementCategory, string> = {
  milestones: "Marcos",
  store: "Loja",
  raffles: "Rifas",
  levels: "Níveis",
  missions: "Missões",
  general: "Geral",
};

export default achievements;
