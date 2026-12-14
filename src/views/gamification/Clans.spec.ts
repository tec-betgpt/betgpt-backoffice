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

vi.mock("@/services/gamification/clans", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/clans")>();
  return {
    ...actual,
    clans: {
      ...actual.clans,
      index: vi.fn(),
      store: vi.fn(),
      update: vi.fn(),
      duplicate: vi.fn(),
      destroy: vi.fn(),
      saveSettings: vi.fn(),
      members: vi.fn(),
    },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { clans } from "@/services/gamification/clans";
import Clans from "./Clans.vue";

const clan = {
  id: 17,
  name: "BOTAFOGO",
  description: "O Glorioso",
  icon: "🛡️",
  image: null,
  status: "active",
  entryFeeType: "free",
  entryFeeAmount: 0,
  capacity: 1000,
  visibilityTagIds: [],
  joinTagIds: [],
  visibilityLevels: [],
  joinLevels: [],
  sortOrder: 0,
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("Clans page", () => {
  beforeEach(() => {
    vi.mocked(clans.index).mockReset().mockResolvedValue({
      clans: [clan],
      settings: { maxClans: 20, cooldownDays: 7, revokeOnLeave: true, ratingWindowDays: 30, penaltyPointsOnSkip: 5 },
      memberCounts: { 17: 29 },
      ratings: { 17: { rating: 0, tournamentsPlayed: 0 } },
      levels: [],
      availableTags: [],
    } as never);
    vi.mocked(clans.store).mockReset().mockResolvedValue(clan as never);
    vi.mocked(clans.saveSettings).mockReset().mockResolvedValue();
    vi.mocked(clans.update).mockReset().mockResolvedValue(clan as never);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("lista clãs com membros e entrada", async () => {
    mount(Clans, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("BOTAFOGO");
    expect(bodyText()).toContain("29 / 1000 membros");
    expect(bodyText()).toContain("Entrada gratuita");
  });

  it("cria clã somente com nome", async () => {
    mount(Clans, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="new-clan"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="save-clan"]') as HTMLElement).click();
    await flushPromises();
    expect(clans.store).not.toHaveBeenCalled();

    const name = query('[data-test="clan-name"]') as HTMLInputElement;
    name.value = "Os Parças";
    name.dispatchEvent(new Event("input"));
    await flushPromises();

    (query('[data-test="save-clan"]') as HTMLElement).click();
    await flushPromises();

    expect(clans.store).toHaveBeenCalledWith(
      "project_207",
      expect.objectContaining({ name: "Os Parças", capacity: 30 }),
    );
  });

  it("bloqueia capacidade menor que os membros atuais", async () => {
    mount(Clans, { attachTo: document.body });
    await flushPromises();

    (document.body.querySelector('[data-test="edit-clan"]') as HTMLElement).click();
    await flushPromises();

    const capacity = document.body.querySelector("#clan-capacity") as HTMLInputElement;
    capacity.value = "10";
    capacity.dispatchEvent(new Event("input"));
    await flushPromises();

    (document.body.querySelector('[data-test="save-clan"]') as HTMLElement).click();
    await flushPromises();

    expect(clans.update).not.toHaveBeenCalled();
    expect(bodyText()).toContain("A capacidade não pode ser menor que os 29 membros atuais.");
  });

  it("salva configurações de clãs", async () => {
    mount(Clans, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="clan-settings"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="save-clan-settings"]') as HTMLElement).click();
    await flushPromises();

    expect(clans.saveSettings).toHaveBeenCalledWith(
      "project_207",
      expect.objectContaining({ maxClans: 20, cooldownDays: 7 }),
    );
  });
});
