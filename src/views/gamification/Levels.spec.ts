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

vi.mock("@/services/gamification/levels", () => ({
  levels: { index: vi.fn(), save: vi.fn(), reset: vi.fn() },
}));

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { levels as levelsService } from "@/services/gamification/levels";
import Levels from "./Levels.vue";
import LevelCard from "@/components/gamification/levels/LevelCard.vue";

const makeLevel = (level: number, name: string, xpRequired: number) => ({
  level,
  name,
  icon: "🥉",
  iconImage: null,
  color: "#cd7f32",
  xpRequired,
  dailySpins: 3,
  pointsMultiplier: 1,
  xpMultiplier: 1,
});

const payload = {
  levels: [makeLevel(1, "Bronze", 0), makeLevel(2, "Prata", 150), makeLevel(3, "Ouro", 500)],
  maxLevels: 20,
  baseLevels: 5,
  topLevelPlayers: 0,
};

const bodyText = () => document.body.textContent ?? "";

describe("Levels page", () => {
  beforeEach(() => {
    vi.mocked(levelsService.index).mockReset().mockResolvedValue(payload as never);
    vi.mocked(levelsService.save).mockReset().mockResolvedValue();
    vi.mocked(levelsService.reset).mockReset().mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("carrega e renderiza os cards", async () => {
    const wrapper = mount(Levels, { attachTo: document.body });
    await flushPromises();

    expect(levelsService.index).toHaveBeenCalledWith("project_207");
    expect(wrapper.findAllComponents(LevelCard)).toHaveLength(3);
    expect(wrapper.findAllComponents(LevelCard)[0].props("level")).toMatchObject({ name: "Bronze" });
  });

  it("bloqueia salvar quando o XP não é crescente", async () => {
    const wrapper = mount(Levels, { attachTo: document.body });
    await flushPromises();

    const cards = wrapper.findAllComponents(LevelCard);
    cards[1].vm.$emit("update", makeLevel(2, "Prata", 0));
    await flushPromises();

    expect(bodyText()).toContain("O XP precisa ser maior que o nível anterior.");
    expect(levelsService.save).not.toHaveBeenCalled();
  });

  it("remove nível e reindexa a lista", async () => {
    const wrapper = mount(Levels, { attachTo: document.body });
    await flushPromises();

    await wrapper.get('[data-test="remove-level-2"]').trigger("click");
    await flushPromises();

    const confirm = document.body.querySelector('[data-test="confirm-action"]') as HTMLButtonElement;
    confirm.click();
    await flushPromises();

    const cards = wrapper.findAllComponents(LevelCard);
    expect(cards).toHaveLength(2);
    expect(cards[1].props("level")).toMatchObject({ level: 2, name: "Ouro" });
  });

  it("resetar chama o serviço após confirmação", async () => {
    const wrapper = mount(Levels, { attachTo: document.body });
    await flushPromises();

    await wrapper.get('[data-test="reset-levels"]').trigger("click");
    await flushPromises();

    const confirm = document.body.querySelector('[data-test="confirm-action"]') as HTMLButtonElement;
    confirm.click();
    await flushPromises();

    expect(levelsService.reset).toHaveBeenCalledWith("project_207");
  });
});
