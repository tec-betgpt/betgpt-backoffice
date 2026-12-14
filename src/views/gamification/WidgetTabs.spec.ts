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

vi.mock("@/services/gamification/tabs", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/tabs")>();
  return {
    ...actual,
    tabs: {
      ...actual.tabs,
      index: vi.fn(),
      store: vi.fn(),
      update: vi.fn(),
      reorder: vi.fn(),
      duplicate: vi.fn(),
      destroy: vi.fn(),
      generate: vi.fn(),
    },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { tabs } from "@/services/gamification/tabs";
import WidgetTabs from "./WidgetTabs.vue";

const tab = {
  id: 1,
  title: "Regras",
  sortOrder: 0,
  iconType: "emoji",
  iconEmoji: "📜",
  iconImage: null,
  contentHtml: "<p>Regras</p>",
  active: true,
  featured: false,
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("WidgetTabs page", () => {
  beforeEach(() => {
    vi.mocked(tabs.index).mockReset().mockResolvedValue({ tabs: [tab] } as never);
    vi.mocked(tabs.store).mockReset().mockResolvedValue(tab as never);
    vi.mocked(tabs.reorder).mockReset().mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("lista abas", async () => {
    mount(WidgetTabs, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("Regras");
    expect(bodyText()).toContain("Ativa");
  });

  it("valida título ao criar aba", async () => {
    mount(WidgetTabs, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="new-tab"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="save-tab"]') as HTMLElement).click();
    await flushPromises();

    expect(bodyText()).toContain("Informe o título da aba.");
    expect(tabs.store).not.toHaveBeenCalled();
  });

  it("move aba para baixo e persiste a ordem", async () => {
    vi.mocked(tabs.index).mockResolvedValue({ tabs: [tab, { ...tab, id: 2, title: "Sobre", sortOrder: 1 }] } as never);

    mount(WidgetTabs, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="move-down-1"]') as HTMLElement).click();
    await flushPromises();

    expect(tabs.reorder).toHaveBeenCalledWith("project_207", [2, 1]);
  });
});
