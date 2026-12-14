import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { describeShopItem, shop } from "./shop";

const baseItem = {
  id: 61,
  name: "Bônus R$10",
  description: "Bônus na conta",
  icon: "🎁",
  image: null,
  price: 1000,
  type: "platform_credit" as const,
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

describe("shop service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.patch).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("lista itens da loja", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { items: [] } } as never);

    await expect(shop.index("project_207")).resolves.toMatchObject({ items: [] });
    expect(api.get).toHaveBeenCalledWith("/gamification/shop", { params: { filter_id: "project_207" } });
  });

  it("descreve os tipos de recompensa", () => {
    expect(describeShopItem(baseItem)).toBe("R$ 10.00");
    expect(
      describeShopItem({
        ...baseItem,
        type: "freespin",
        freespinConfig: { quantity: 25 } as never,
        bonusAmount: null,
      }),
    ).toContain("25 giros");
    expect(
      describeShopItem({
        ...baseItem,
        type: "gift_card",
        giftCardPlatform: "iFood",
        bonusAmount: null,
      }),
    ).toBe("Gift Card iFood");
  });

  it("alterna o item ativo", async () => {
    await shop.setActive(61, "project_207", false);

    expect(api.patch).toHaveBeenCalledWith("/gamification/shop/61/status", {
      filter_id: "project_207",
      active: false,
    });
  });
});
