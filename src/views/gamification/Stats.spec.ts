import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

vi.mock("@/composables/useWorkspaceScope", () => ({
  useWorkspaceScope: () => ({ filterId: computed(() => "project_207") }),
}));

vi.mock("@/services/gamification/stats", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/stats")>();
  return {
    ...actual,
    stats: { show: vi.fn() },
    exportCsv: vi.fn(),
  };
});

import { exportCsv, stats } from "@/services/gamification/stats";
import Stats from "./Stats.vue";

const payload = {
  general: {
    totalLeads: 34136,
    activeLeads: 22350,
    totalXp: 910450000,
    totalXpEarned: 910245243,
    totalPoints: 137592004,
    totalPointsEarned: 468097572,
    totalPointsSpent: 142861500,
    avgXp: 26689,
    avgPoints: 4031,
    avgLevel: "3.5",
    totalGamesPlayed: 195089,
    totalGamesWon: 140298,
    winRate: "71.9",
    totalMissionsCompleted: 167352,
    totalBadgesEarned: 135682,
    maxStreak: 77,
  },
  levelDistribution: [
    { level: 1, count: 7703, levelName: "Bronze", levelIcon: "🥉", levelIconImage: null, levelColor: "#cd7f32" },
  ],
  missions: { total: 148537, completed: 76729, claimed: 18682, completionRate: "51.7", claimRate: "24.3", topMissions: [] },
  badges: { total: 136534, topBadges: [] },
  store: {
    totalPurchases: 25754,
    totalRevenue: 139049000,
    completed: 22486,
    pending: 3227,
    byType: [{ type: "platform_credit", count: 22503, revenue: 55172000 }],
    topItems: [],
  },
  raffles: {
    total: 1,
    active: 1,
    completed: 0,
    cancelled: 0,
    draft: 0,
    totalTicketsSold: 10000,
    totalTickets: 10000,
    sellRate: "100.0",
    topRaffles: [],
  },
  topPlayers: [
    { position: 1, leadId: 1, name: "Marlene Ibarra", xp: 6760252, points: 1855384, level: 5, gamesPlayed: 2, gamesWon: 2, missionsCompleted: 29, streak: 1 },
  ],
  dailyActivity: [
    { date: "2026-11-14", transactions: 2217523, xpEarned: 24454097, pointsEarned: 639730, pointsSpent: 2770000 },
  ],
};

const bodyText = () => document.body.textContent ?? "";

describe("Stats page", () => {
  beforeEach(() => {
    vi.mocked(stats.show).mockReset().mockResolvedValue(payload as never);
    vi.mocked(exportCsv).mockReset().mockResolvedValue(new Blob(["a;b"]));
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("mostra KPIs e top jogadores", async () => {
    mount(Stats, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("Leads Engajados");
    expect(bodyText()).toContain("34,1K");
    expect(bodyText()).toContain("Marlene Ibarra");
    expect(bodyText()).toContain("71,9% taxa de vitória");
  });

  it("troca o período e refaz a consulta", async () => {
    mount(Stats, { attachTo: document.body });
    await flushPromises();

    const select = document.body.querySelector('[data-test="period"]') as HTMLSelectElement;
    select.value = "7";
    select.dispatchEvent(new Event("change"));
    await flushPromises();

    expect(stats.show).toHaveBeenLastCalledWith("project_207", 7);
  });

  it("exporta CSV", async () => {
    mount(Stats, { attachTo: document.body });
    await flushPromises();

    (document.body.querySelector('[data-test="export-csv"]') as HTMLElement).click();
    await flushPromises();

    expect(exportCsv).toHaveBeenCalledWith("project_207", 30);
  });
});
