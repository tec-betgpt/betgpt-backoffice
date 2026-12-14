import api from "@/services/base";
import type { GamificationLevel } from "@/contracts/gamification";

export type LevelsResponse = {
  levels: GamificationLevel[];
  maxLevels: number;
  baseLevels: number;
  topLevelPlayers: number;
};

const DEFAULT_MAX_LEVELS = 20;

export const levels = {
  async index(filterId: string): Promise<LevelsResponse> {
    const { data } = await api.get<Partial<LevelsResponse>>("/gamification/levels", {
      params: { filter_id: filterId },
    });

    return {
      levels: data.levels ?? [],
      maxLevels: data.maxLevels ?? DEFAULT_MAX_LEVELS,
      baseLevels: data.baseLevels ?? 5,
      topLevelPlayers: data.topLevelPlayers ?? 0,
    };
  },

  async save(filterId: string, list: GamificationLevel[]): Promise<void> {
    await api.put("/gamification/levels", { filter_id: filterId, levels: list });
  },

  async reset(filterId: string): Promise<void> {
    await api.post("/gamification/levels/reset", { filter_id: filterId });
  },
};

export default levels;
