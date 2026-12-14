import { setActivePinia, createPinia } from "pinia";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/gamification/settings", () => ({
  settings: { show: vi.fn() },
}));

import { settings } from "@/services/gamification/settings";
import { useGamificationStore } from "./gamification";

const rawLevels = [
  { level: 1, name: "Bronze", xpRequired: 0, color: "#cd7f32" },
  { level: 2, name: "Prata", xpRequired: 150, color: "#c0c0c0" },
];

describe("useGamificationStore", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.mocked(settings.show).mockReset();
  });

  it("carrega níveis normalizados, provedor e settings", async () => {
    vi.mocked(settings.show).mockResolvedValue({
      config: { enabled: true, widgetLanguage: "pt-br" } as never,
      levels: rawLevels as never,
      provider: "itech",
      supports: { freespin: true, bonus: true, realBalance: true, coupon: false },
      hasApiConfigured: true,
    });

    const store = useGamificationStore();
    await store.load("project_207");

    expect(settings.show).toHaveBeenCalledWith("project_207");
    expect(store.provider).toBe("itech");
    expect(store.levels[1]).toMatchObject({
      level: 2,
      name: "Prata",
      icon: null,
      dailySpins: 0,
      pointsMultiplier: 1,
    });
    expect(store.supports.coupon).toBe(false);
  });

  it("invalidate limpa o cache", async () => {
    vi.mocked(settings.show).mockResolvedValue({
      config: { enabled: true } as never,
      levels: rawLevels as never,
      provider: "itech",
      supports: { freespin: true, bonus: true, realBalance: true, coupon: true },
      hasApiConfigured: true,
    });

    const store = useGamificationStore();
    await store.load("project_207");
    store.invalidate();

    expect(store.levels).toEqual([]);
    expect(store.provider).toBe("");
  });
});
