import api from "@/services/base";
import type { GamificationLevel, GamificationSettings } from "@/contracts/gamification";

export type GamificationSupports = {
  freespin: boolean;
  bonus: boolean;
  realBalance: boolean;
  coupon: boolean;
};

export type GamificationSettingsPayload = {
  config: GamificationSettings;
  levels: GamificationLevel[];
  provider: string;
  supports: GamificationSupports;
  hasApiConfigured: boolean;
  gameCatalog?: boolean;
};

export type PlatformSettingsPayload = {
  provider: string;
  baseUrl: string | null;
  token?: string | null;
  blockRestrictedPlayers?: boolean;
  requireKycApproved?: boolean;
  blockLinkedAccountsCheckin?: boolean;
};

export type RoundEligibility = {
  minDepositRequired: boolean;
  minDepositAmount: number;
  minDepositWindowDays: number;
  freeSpinsForNewUsers: boolean;
  freeSpinsQuantity: number;
  freeSpinsWindowDays: number;
};

export type PointCaps = {
  games: Record<string, number>;
  providers: Record<string, number>;
};

export type ScoringPayload = GamificationSettings["scoring"] & {
  lockedPointsRolloverPercent: number;
  resetLockedPointsOnWithdrawal: boolean;
  dailyPointCaps: PointCaps;
  weeklyPointCaps: PointCaps;
  roundEligibility: RoundEligibility;
};

export const settings = {
  async show(filterId: string): Promise<GamificationSettingsPayload> {
    const { data } = await api.get<Partial<GamificationSettingsPayload>>("/gamification/settings", {
      params: { filter_id: filterId },
    });

    return {
      config: (data.config ?? {}) as GamificationSettings,
      levels: data.levels ?? [],
      provider: data.provider ?? "",
      supports: data.supports ?? { freespin: false, bonus: false, realBalance: false, coupon: false },
      hasApiConfigured: Boolean(data.hasApiConfigured),
      gameCatalog: Boolean(data.gameCatalog),
    };
  },

  async save(filterId: string, patch: Partial<GamificationSettings>): Promise<void> {
    await api.put("/gamification/settings", { filter_id: filterId, ...patch });
  },

  async savePlatform(filterId: string, platform: PlatformSettingsPayload): Promise<void> {
    await api.put("/gamification/settings/platform", { filter_id: filterId, ...platform });
  },

  async saveScoring(filterId: string, scoring: ScoringPayload): Promise<void> {
    await api.put("/gamification/settings/scoring", { filter_id: filterId, ...scoring });
  },

  async saveWhitelist(filterId: string, leadIds: number[]): Promise<void> {
    await api.put("/gamification/settings/whitelist", { filter_id: filterId, leadIds });
  },

  async reset(filterId: string, confirm: string): Promise<void> {
    await api.post("/gamification/reset", { filter_id: filterId, confirm });
  },
};

export default settings;
