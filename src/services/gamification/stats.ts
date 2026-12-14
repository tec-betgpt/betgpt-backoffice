import api from "@/services/base";
import type { ShopItemType } from "./shop";

export type Period = 7 | 30 | 90;

type TopMission = {
  id: number;
  name: string;
  icon: string;
  started: number;
  completed: number;
  claimed: number;
  avgProgress: number;
  completionRate: string;
  claimRate: string;
};

export type GamificationStats = {
  general: {
    totalLeads: number;
    activeLeads: number;
    totalXp: number;
    totalXpEarned: number;
    totalPoints: number;
    totalPointsEarned: number;
    totalPointsSpent: number;
    avgXp: number;
    avgPoints: number;
    avgLevel: string;
    totalGamesPlayed: number;
    totalGamesWon: number;
    winRate: string;
    totalMissionsCompleted: number;
    totalBadgesEarned: number;
    maxStreak: number;
  };
  levelDistribution: Array<{
    level: number;
    count: number;
    levelName: string;
    levelIcon: string;
    levelIconImage: string | null;
    levelColor: string;
  }>;
  missions: {
    total: number;
    completed: number;
    claimed: number;
    completionRate: string;
    claimRate: string;
    topMissions: TopMission[];
  };
  badges: {
    total: number;
    topBadges: Array<{ id: number; name: string; icon: string; rarity: string; earned: number }>;
  };
  store: {
    totalPurchases: number;
    totalRevenue: number;
    completed: number;
    pending: number;
    byType: Array<{ type: ShopItemType; count: number; revenue: number }>;
    topItems: Array<{
      id: number;
      name: string;
      type: ShopItemType;
      sold: number;
      revenue: number;
      completed: number;
      shipped: number;
      pending: number;
      cancelled: number;
      refunded: number;
      failed: number;
    }>;
  };
  raffles: {
    total: number;
    active: number;
    completed: number;
    cancelled: number;
    draft: number;
    totalTicketsSold: number;
    totalTickets: number;
    sellRate: string;
    topRaffles: Array<{
      id: number;
      name: string;
      prizeName: string;
      ticketsSold: number;
      totalTickets: number;
      status: string;
      progress: string;
    }>;
  };
  topPlayers: Array<{
    position: number;
    leadId: number;
    name: string;
    xp: number;
    points: number;
    level: number;
    gamesPlayed: number;
    gamesWon: number;
    missionsCompleted: number;
    streak: number;
  }>;
  dailyActivity: Array<{
    date: string;
    transactions: number;
    xpEarned: number;
    pointsEarned: number;
    pointsSpent: number;
  }>;
};

const plain = new Intl.NumberFormat("pt-BR");

function withSuffix(value: number, divisor: number, suffix: string): string {
  return `${(value / divisor).toFixed(1).replace(".", ",")}${suffix}`;
}

export function compactNumber(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const absolute = Math.abs(value);
  if (absolute >= 1_000_000_000) return withSuffix(value, 1_000_000_000, "B");
  if (absolute >= 1_000_000) return withSuffix(value, 1_000_000, "M");
  if (absolute >= 1_000) return withSuffix(value, 1_000, "K");
  return plain.format(value);
}

export function percent(value: string | number): string {
  const parsed = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(parsed)) return "—";
  return `${parsed.toFixed(1).replace(".", ",")}%`;
}

export function points(value: number): string {
  return compactNumber(value);
}

export const stats = {
  async show(filterId: string, period: Period): Promise<GamificationStats> {
    const { data } = await api.get<{ stats: GamificationStats }>("/gamification/stats", {
      params: { filter_id: filterId, period },
    });
    return data.stats;
  },
};

export async function exportCsv(filterId: string, period: Period): Promise<Blob> {
  const { data } = await api.get<Blob>("/gamification/stats/export", {
    params: { filter_id: filterId, period },
    responseType: "blob",
  });
  return data;
}

export default stats;
