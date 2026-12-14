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

vi.mock("@/services/gamification/missions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/missions")>();
  return {
    ...actual,
    missions: {
      ...actual.missions,
      index: vi.fn(),
      duplicate: vi.fn(),
      setActive: vi.fn(),
      update: vi.fn(),
      destroy: vi.fn(),
      exportJson: vi.fn(),
      importJson: vi.fn(),
    },
  };
});

vi.mock("@/services/gamification/catalog", () => ({
  catalog: { games: vi.fn().mockResolvedValue({ games: [], providers: [] }) },
}));

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { missions } from "@/services/gamification/missions";
import Missions from "./Missions.vue";

const mission = {
  id: 12,
  name: "Maratonista de Apostas",
  description: "Faça 10 apostas",
  icon: "🚀",
  image: null,
  type: "recurring_daily",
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
  rewardXp: 90,
  rewardPoints: 180,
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

const payload = {
  missions: [mission],
  badges: [],
  levels: [{ level: 1, name: "Bronze", color: "#cd7f32" }],
  availableTags: [],
  missionLeadCounts: { 12: { completed: 3, inProgress: 2 } },
  hideClaimedMissions: false,
};

const bodyText = () => document.body.textContent ?? "";

describe("Missions page", () => {
  beforeEach(() => {
    vi.mocked(missions.index).mockReset().mockResolvedValue(payload as never);
    vi.mocked(missions.duplicate).mockReset().mockResolvedValue();
    vi.mocked(missions.setActive).mockReset().mockResolvedValue();
    vi.mocked(missions.update).mockReset().mockResolvedValue({} as never);
    vi.mocked(missions.destroy).mockReset().mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("carrega missões e mostra contadores", async () => {
    mount(Missions, { attachTo: document.body });
    await flushPromises();

    expect(missions.index).toHaveBeenCalledWith("project_207", false);
    expect(bodyText()).toContain("Maratonista de Apostas");
    expect(bodyText()).toContain("3 completaram");
  });

  it("alterna o filtro de missões resgatadas", async () => {
    mount(Missions, { attachTo: document.body });
    await flushPromises();

    const toggle = document.body.querySelector('[data-test="hide-claimed"]') as HTMLElement;
    toggle.click();
    await flushPromises();

    expect(missions.index).toHaveBeenLastCalledWith("project_207", true);
  });

  it("alterna o destaque sem desativar a missão", async () => {
    mount(Missions, { attachTo: document.body });
    await flushPromises();

    (document.body.querySelector('[data-test="toggle-mission"]') as HTMLElement).click();
    await flushPromises();

    expect(missions.update).toHaveBeenCalledWith("project_207", 12, { featured: true });
    expect(missions.setActive).not.toHaveBeenCalled();
  });

  it("duplica uma missão", async () => {
    mount(Missions, { attachTo: document.body });
    await flushPromises();

    (document.body.querySelector('[data-test="duplicate-mission"]') as HTMLElement).click();
    await flushPromises();

    expect(missions.duplicate).toHaveBeenCalledWith(12, "project_207");
  });

  it("exclui uma missão após confirmação", async () => {
    mount(Missions, { attachTo: document.body });
    await flushPromises();

    (document.body.querySelector('[data-test="remove-mission"]') as HTMLElement).click();
    await flushPromises();

    (document.body.querySelector('[data-test="confirm-action"]') as HTMLElement).click();
    await flushPromises();

    expect(missions.destroy).toHaveBeenCalledWith(12, "project_207");
  });
});
