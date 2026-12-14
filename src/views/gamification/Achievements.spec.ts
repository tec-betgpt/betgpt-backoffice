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

vi.mock("@/services/gamification/achievements", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/achievements")>();
  return {
    ...actual,
    achievements: { ...actual.achievements, index: vi.fn(), store: vi.fn(), update: vi.fn(), destroy: vi.fn() },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { achievements } from "@/services/gamification/achievements";
import Achievements from "./Achievements.vue";

const badge = {
  id: 554,
  name: "Gastão",
  description: "Gastou 10.000 pontos na loja",
  icon: "💎",
  image: null,
  rarity: "rare",
  category: "store",
  systemCode: "big_spender",
  sortOrder: 11,
  active: true,
  leadCount: 3561,
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("Achievements page", () => {
  beforeEach(() => {
    vi.mocked(achievements.index).mockReset().mockResolvedValue({
      badges: [badge],
      systemBadgeDefinitionsByCode: {
        big_spender: {
          name: "Gastão",
          description: "Gastou 10.000 pontos na loja",
          icon: "💎",
          rarity: "rare",
          category: "store",
          sortOrder: 11,
          grantDescription: "o usuário gasta 10.000 pontos na loja",
        },
      },
    } as never);
    vi.mocked(achievements.store).mockReset().mockResolvedValue({} as never);
    vi.mocked(achievements.update).mockReset().mockResolvedValue({} as never);
    vi.mocked(achievements.destroy).mockReset().mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renderiza conquistas com raridade e leads", async () => {
    mount(Achievements, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("Sistema");
    expect(bodyText()).toContain("Gastão");
    expect(bodyText()).toContain("Raro");
    expect(bodyText()).toContain("3561");
  });

  it("abre o formulário e bloqueia salvar sem nome", async () => {
    mount(Achievements, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="new-achievement"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="save-achievement"]') as HTMLElement).click();
    await flushPromises();

    expect(bodyText()).toContain("Informe o nome da conquista.");
    expect(achievements.store).not.toHaveBeenCalled();
  });

  it("desabilita raridade e categoria ao editar conquista do sistema", async () => {
    mount(Achievements, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="edit-achievement"]') as HTMLElement).click();
    await flushPromises();

    expect((query('[data-test="rarity-select"]') as HTMLSelectElement).disabled).toBe(true);
    expect((query('[data-test="category-select"]') as HTMLSelectElement).disabled).toBe(true);
  });
});
