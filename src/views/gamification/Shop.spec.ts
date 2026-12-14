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

vi.mock("@/services/gamification/shop", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/shop")>();
  return {
    ...actual,
    shop: {
      ...actual.shop,
      index: vi.fn(),
      store: vi.fn(),
      update: vi.fn(),
      setActive: vi.fn(),
      duplicate: vi.fn(),
      destroy: vi.fn(),
    },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { shop } from "@/services/gamification/shop";
import Shop from "./Shop.vue";

const item = {
  id: 61,
  name: "Bônus R$10",
  description: "Bônus na conta",
  icon: "🎁",
  image: null,
  price: 1000,
  type: "platform_credit",
  category: "bonus",
  stock: -1,
  active: true,
  sortOrder: 0,
  maxPurchasesPerLead: 2,
  bonusAmount: "10.00",
  freespinConfig: null,
  freespinCount: null,
  freespinGameId: null,
  pixValue: null,
  giftCardPlatform: null,
  giftCardValue: null,
  requiresShipping: false,
  visibilityLevels: [],
  participationLevels: [],
  visibilityTagIds: [],
  participationTagIds: [],
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("Shop page", () => {
  beforeEach(() => {
    vi.mocked(shop.index).mockReset().mockResolvedValue({
      items: [item],
      levels: [],
      availableTags: [],
      provider: "itech",
      supports: { coupon: true, freespin: true, bonus: true, realBalance: true },
      hasApiConfigured: true,
    } as never);
    vi.mocked(shop.store).mockReset().mockResolvedValue(item as never);
    vi.mocked(shop.update).mockReset().mockResolvedValue(item as never);
    vi.mocked(shop.setActive).mockReset().mockResolvedValue();
    vi.mocked(shop.duplicate).mockReset().mockResolvedValue();
    vi.mocked(shop.destroy).mockReset().mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renderiza preço, estoque e tipo", async () => {
    mount(Shop, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("Bônus R$10");
    expect(bodyText()).toContain("1.000 pts");
    expect(bodyText()).toContain("Estoque ilimitado");
    expect(bodyText()).toContain("máx. 2 por usuário");
  });

  it("não salva item sem nome", async () => {
    mount(Shop, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="new-item"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="save-item"]') as HTMLElement).click();
    await flushPromises();

    expect(bodyText()).toContain("Informe o nome do item.");
    expect(shop.store).not.toHaveBeenCalled();
  });

  it("cria item informando nome e preço", async () => {
    mount(Shop, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="new-item"]') as HTMLElement).click();
    await flushPromises();

    const name = query('[data-test="item-name"]') as HTMLInputElement;
    name.value = "Gift Card R$50";
    name.dispatchEvent(new Event("input"));

    const bonus = query('[data-test="item-bonus-amount"]') as HTMLInputElement;
    bonus.value = "50.00";
    bonus.dispatchEvent(new Event("input"));
    await flushPromises();

    (query('[data-test="save-item"]') as HTMLElement).click();
    await flushPromises();

    expect(shop.store).toHaveBeenCalledWith(
      "project_207",
      expect.objectContaining({ name: "Gift Card R$50", price: 100, type: "platform_credit" }),
    );
  });
});
