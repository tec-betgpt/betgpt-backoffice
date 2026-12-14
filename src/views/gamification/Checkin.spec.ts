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

vi.mock("@/services/gamification/checkin", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/checkin")>();
  return {
    ...actual,
    checkin: {
      ...actual.checkin,
      index: vi.fn(),
      store: vi.fn(),
      update: vi.fn(),
      setStatus: vi.fn(),
      duplicate: vi.fn(),
      destroy: vi.fn(),
      claims: vi.fn(),
    },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { checkin as checkinService, CHECKIN_THEMES } from "@/services/gamification/checkin";
import Checkin from "./Checkin.vue";

const record = {
  id: 5,
  name: "Recompensa Diária",
  title: "Recompensa Diária",
  description: "Entre todos os dias",
  status: "active",
  priority: 0,
  missRule: "mark",
  onComplete: "restart",
  days: [
    { label: "", icon: "coins", iconType: "svg", image: "", highlight: false, rewards: { xp: 0, points: 10 } },
    { label: "", icon: "star", iconType: "svg", image: "", highlight: false, rewards: { xp: 0, points: 20 } },
  ],
  theme: { ...CHECKIN_THEMES.default },
  autoOpen: true,
  autoOpenFrequency: "session",
  autoOpenDelay: 2,
  visibilityLevels: [],
  visibilityTagIds: [],
  excludedTagIds: [],
  startsAt: null,
  endsAt: null,
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("Checkin page", () => {
  beforeEach(() => {
    vi.mocked(checkinService.index).mockReset().mockResolvedValue({
      checkins: [record],
      stats: { 5: { participants: 30973, claimsToday: 826, totalClaims: 205650 } },
      levels: [],
      availableTags: [],
      widgetColors: { primary: "#f5c842", accent: "#fde68a" },
      schedule: {},
    } as never);
    vi.mocked(checkinService.store).mockReset().mockResolvedValue(record as never);
    vi.mocked(checkinService.update).mockReset().mockResolvedValue(record as never);
    vi.mocked(checkinService.setStatus).mockReset().mockResolvedValue();
    vi.mocked(checkinService.claims).mockReset().mockResolvedValue({ data: [], current_page: 1, last_page: 1, per_page: 15, total: 0 } as never);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renderiza estatísticas do check-in", async () => {
    mount(Checkin, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("Recompensa Diária");
    expect(bodyText()).toContain("30.973 participantes");
    expect(bodyText()).toContain("826 resgates hoje");
  });

  it("pausa um check-in ativo", async () => {
    mount(Checkin, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="pause-checkin"]') as HTMLElement).click();
    await flushPromises();

    expect(checkinService.setStatus).toHaveBeenCalledWith(5, "project_207", "paused");
  });

  it("abre o formulário com preview dos dias", async () => {
    mount(Checkin, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="new-checkin"]') as HTMLElement).click();
    await flushPromises();

    expect(bodyText()).toContain("Novo check-in");
    expect(document.body.querySelector('[data-test="day-0"]')).toBeTruthy();
  });
});
