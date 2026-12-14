import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

vi.mock("@/composables/useWorkspaceScope", () => ({
  useWorkspaceScope: () => ({ filterId: computed(() => "project_207") }),
}));

vi.mock("@/composables/useGamificationPermissions", () => ({
  useGamificationPermissions: () => ({
    canAccess: computed(() => true),
    canManage: computed(() => true),
  }),
}));

vi.mock("@/services/gamification/tournaments", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/tournaments")>();
  return {
    ...actual,
    tournaments: {
      ...actual.tournaments,
      index: vi.fn(),
      store: vi.fn(),
      update: vi.fn(),
      duplicate: vi.fn(),
      destroy: vi.fn(),
      close: vi.fn(),
      ranking: vi.fn(),
      winners: vi.fn(),
    },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { tournaments } from "@/services/gamification/tournaments";
import Tournaments from "./Tournaments.vue";

const record = {
  id: 56,
  name: "TORNEIO-MILHAO-OUT26",
  publicName: "TORNEIO DO MILHÃO 🏆",
  description: "",
  icon: "🏆",
  image: null,
  status: "finished",
  startsAt: "2026-10-01T13:53:00.000Z",
  endsAt: "2026-10-31T13:54:00.000Z",
  registrationType: "auto",
  allowLateRegistration: true,
  rankingType: "players",
  minPlayers: 0,
  maxPlayers: 0,
  scoreEvent: "bet",
  scoreConditions: [],
  scoreFormula: "wager / 10",
  scoreFormulaPreset: { presetId: "per_wager", params: { perPoint: 10 }, modifiers: { capMax: null, round: false }, showRules: true },
  scoreAggregation: "sum",
  scoreRulesText: "",
  prizePlaces: [{ from: 1, to: 1, xp: 0, points: 200, badgeId: null }],
  clanPrizePlaces: [],
  botEnabled: false,
  visibilityLevels: [],
  participationLevels: [],
  visibilityTagIds: [],
  participationTagIds: [],
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("Tournaments page", () => {
  beforeEach(() => {
    vi.mocked(tournaments.index).mockReset().mockResolvedValue({
      tournaments: [record],
      playerCounts: { 56: { total: 2705, scored: 2705 } },
      levels: [],
      availableTags: [],
      badges: [],
      provider: "itech",
      gameCatalog: true,
    } as never);
    vi.mocked(tournaments.store).mockReset().mockResolvedValue(record as never);
    vi.mocked(tournaments.ranking).mockReset().mockResolvedValue({ data: [], current_page: 1, last_page: 1, per_page: 15, total: 0 } as never);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("lista torneios com jogadores e faixas", async () => {
    mount(Tournaments, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("TORNEIO-MILHAO-OUT26");
    expect(bodyText()).toContain("2705 jogadores");
    expect(bodyText()).toContain("1º: 200 pts");
    expect(bodyText()).toContain("Encerrado");
  });

  it("não salva torneio sem nome e sem datas", async () => {
    mount(Tournaments, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="new-tournament"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="save-tournament"]') as HTMLElement).click();
    await flushPromises();

    expect(bodyText()).toContain("Informe o nome interno do torneio.");
    expect(tournaments.store).not.toHaveBeenCalled();
  });

  it("abre o ranking do torneio", async () => {
    mount(Tournaments, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="ranking-tournament"]') as HTMLElement).click();
    await flushPromises();

    expect(tournaments.ranking).toHaveBeenCalledWith(56, "project_207", { page: 1, search: "" });
    expect(bodyText()).toContain("Ranking — TORNEIO-MILHAO-OUT26");
  });
});
