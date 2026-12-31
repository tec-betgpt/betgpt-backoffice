import api from "@/services/base";
import type { FreespinConfig, LevelScope } from "@/contracts/gamification";

export type ShopItemType =
  | "platform_credit"
  | "real_balance"
  | "freespin"
  | "coupon"
  | "pix"
  | "gift_card"
  | "physical";

export type ShopItem = LevelScope & {
  id: number;
  name: string;
  description: string;
  icon: string;
  image: string | null;
  price: number;
  type: ShopItemType;
  category: string;
  stock: number;
  active: boolean;
  sortOrder: number;
  maxPurchasesPerLead: number;
  bonusAmount: string | null;
  bonusRollover: string | null;
  couponCode: string | null;
  freespinConfig: Partial<FreespinConfig> | null;
  freespinCount: number | null;
  freespinGameId: string | null;
  pixValue: string | null;
  giftCardPlatform: string | null;
  giftCardValue: string | null;
  requiresShipping: boolean;
};

export type PlatformFreespinGame = { name: string; code: string };
export type PlatformCoupon = { id?: string; code?: string; name?: string } & Record<string, unknown>;

export type ShopResponse = {
  items: ShopItem[];
  levels: Array<{ level: number; name: string; color: string }>;
  availableTags: Array<{ id: number; name: string }>;
  provider: string;
  supports: { coupon: boolean; freespin: boolean; bonus: boolean; realBalance: boolean };
  hasApiConfigured: boolean;
};

export const SHOP_TYPES: Record<ShopItemType, { label: string; icon: string }> = {
  platform_credit: { label: "Bônus", icon: "🎁" },
  real_balance: { label: "Saldo real", icon: "💵" },
  freespin: { label: "Giros", icon: "🎰" },
  coupon: { label: "Cupom", icon: "🎟️" },
  pix: { label: "PIX", icon: "🏦" },
  gift_card: { label: "Gift Card", icon: "💳" },
  physical: { label: "Físico", icon: "📦" },
};

const money = (value: string | number | null | undefined) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  return `R$ ${parsed.toFixed(2)}`;
};

export function describeShopItem(item: Partial<ShopItem>): string {
  switch (item.type) {
    case "platform_credit":
      return money(item.bonusAmount) ?? "Bônus";
    case "real_balance":
      return money(item.bonusAmount) ?? "Saldo real";
    case "pix":
      return money(item.pixValue) ?? "PIX";
    case "gift_card":
      return item.giftCardPlatform ? `Gift Card ${item.giftCardPlatform}` : "Gift Card";
    case "freespin": {
      const quantity = item.freespinConfig?.quantity ?? item.freespinCount ?? 0;
      return quantity ? `${quantity} giros` : "Giros grátis";
    }
    case "coupon":
      return "Cupom";
    case "physical":
      return "Item físico";
    default:
      return "Recompensa";
  }
}

export const shop = {
  async index(filterId: string): Promise<ShopResponse> {
    const { data } = await api.get<Partial<ShopResponse>>("/gamification/shop", {
      params: { filter_id: filterId },
    });

    return {
      items: data.items ?? [],
      levels: data.levels ?? [],
      availableTags: data.availableTags ?? [],
      provider: data.provider ?? "",
      supports: data.supports ?? { coupon: false, freespin: false, bonus: false, realBalance: false },
      hasApiConfigured: Boolean(data.hasApiConfigured),
    };
  },

  async store(filterId: string, item: Partial<ShopItem>): Promise<ShopItem> {
    const { data } = await api.post<{ item: ShopItem }>("/gamification/shop", {
      filter_id: filterId,
      ...item,
    });
    return data.item;
  },

  async update(filterId: string, id: number, item: Partial<ShopItem>): Promise<ShopItem> {
    const { data } = await api.put<{ item: ShopItem }>(`/gamification/shop/${id}`, {
      filter_id: filterId,
      ...item,
    });
    return data.item;
  },

  async setActive(id: number, filterId: string, active: boolean): Promise<void> {
    await api.patch(`/gamification/shop/${id}/status`, { filter_id: filterId, active });
  },

  async duplicate(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/shop/${id}/duplicate`, { filter_id: filterId });
  },

  async destroy(id: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/shop/${id}`, { params: { filter_id: filterId } });
  },

  async freespinGames(filterId: string): Promise<PlatformFreespinGame[]> {
    const { data } = await api.get<{ games?: PlatformFreespinGame[] }>("/gamification/platform/freespin-games", {
      params: { filter_id: filterId },
    });
    return data.games ?? [];
  },

  async coupons(filterId: string): Promise<PlatformCoupon[]> {
    const { data } = await api.get<{ coupons?: PlatformCoupon[] }>("/gamification/platform/coupons", {
      params: { filter_id: filterId },
    });
    return data.coupons ?? [];
  },
};

export function emptyShopItem(): Partial<ShopItem> {
  return {
    name: "",
    description: "",
    icon: "🎁",
    image: null,
    price: 100,
    type: "platform_credit",
    category: "bonus",
    stock: -1,
    active: true,
    sortOrder: 0,
    maxPurchasesPerLead: 0,
    bonusAmount: null,
    bonusRollover: null,
    couponCode: null,
    freespinConfig: null,
    pixValue: null,
    giftCardPlatform: null,
    giftCardValue: null,
    requiresShipping: false,
    visibilityLevels: [],
    participationLevels: [],
    visibilityTagIds: [],
    participationTagIds: [],
  };
}

export default shop;
