import { mount, flushPromises } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

vi.mock("@/services/gamification/games", () => ({
  games: { index: vi.fn(), setEnabled: vi.fn() },
}));

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { games } from "@/services/gamification/games";
import Games from "./Games.vue";

const payload = {
  games: [
    { code: "spin", name: "Slot Machine", description: "Gire", icon: "https://x/s.png", type: "spin" },
    { code: "wheel", name: "Roleta da Sorte", description: "Gire a roleta", icon: "https://x/w.png", type: "wheel" },
  ],
  enabled: ["spin"],
  configs: {},
};

describe("Games page", () => {
  beforeEach(() => {
    vi.mocked(games.index).mockReset();
    vi.mocked(games.setEnabled).mockReset();
  });

  it("lista os jogos do projeto", async () => {
    vi.mocked(games.index).mockResolvedValue(payload as never);

    const wrapper = mount(Games);
    await flushPromises();

    expect(games.index).toHaveBeenCalledWith("project_207");
    expect(wrapper.text()).toContain("Slot Machine");
    expect(wrapper.text()).toContain("Roleta da Sorte");
    expect(wrapper.get('[data-test="toggle-spin"]').attributes("aria-checked")).toBe("true");
    expect(wrapper.get('[data-test="toggle-wheel"]').attributes("aria-checked")).toBe("false");
  });

  it("liga um jogo e atualiza o card", async () => {
    vi.mocked(games.index).mockResolvedValue(payload as never);
    vi.mocked(games.setEnabled).mockResolvedValue();

    const wrapper = mount(Games);
    await flushPromises();

    await wrapper.get('[data-test="toggle-wheel"]').trigger("click");
    await flushPromises();

    expect(games.setEnabled).toHaveBeenCalledWith("wheel", "project_207", true);
    expect(wrapper.get('[data-test="toggle-wheel"]').attributes("aria-checked")).toBe("true");
  });

  it("mantém o estado anterior quando a API falha", async () => {
    vi.mocked(games.index).mockResolvedValue(payload as never);
    vi.mocked(games.setEnabled).mockRejectedValue(new Error("boom"));

    const wrapper = mount(Games);
    await flushPromises();

    await wrapper.get('[data-test="toggle-wheel"]').trigger("click");
    await flushPromises();

    expect(wrapper.get('[data-test="toggle-wheel"]').attributes("aria-checked")).toBe("false");
  });
});
