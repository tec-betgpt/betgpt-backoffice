import api from "@/services/base";
import type { Paginated } from "@/contracts/gamification";
import type { ShopItemType } from "./shop";

export type OrderStatus = "pending" | "completed" | "shipped" | "cancelled" | "refunded" | "failed";
export type OrderAction = "approve" | "cancel" | "refund" | "retry" | "ship";

export type ShopOrder = {
  id: number;
  leadId: number;
  projectId: number;
  itemId: number;
  itemType: ShopItemType;
  itemName: string;
  price: number;
  status: OrderStatus;
  recipientName: string;
  recipientPhone: string;
  recipientEmail: string;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingState: string | null;
  shippingZipCode: string | null;
  shippingCountry: string | null;
  pixKey: string | null;
  pixKeyType: string | null;
  pixValue: string | null;
  pixTransactionId: string | null;
  pixProofUrl: string | null;
  giftCardPlatform: string | null;
  giftCardCode: string | null;
  giftCardValue: string | null;
  bonusAmount: string | null;
  bonusRollover?: string | null;
  couponCode?: string | null;
  bonusApplied: boolean;
  bonusTransactionId: string | null;
  freespinCount: number | null;
  freespinGameCode?: string | null;
  freespinBetLevel?: number | null;
  freespinMinCashout?: number | null;
  freespinExpiresInDays?: number | null;
  freespinApplied: boolean;
  freespinTransactionId: string | null;
  couponApplied?: boolean;
  apiResponse: unknown;
  apiError: string | null;
  retryCount: number;
  trackingCode: string | null;
  trackingUrl: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  adminNotes: string | null;
  processedBy: number | null;
  processedAt: string | null;
  createdAt: string;
  lead: { name: string; email: string; phone: string };
  project: { name: string };
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badgeClass: string; actions: OrderAction[] }
> = {
  pending: {
    label: "Pendente",
    badgeClass: "border-amber-500/40 bg-amber-500/15 text-amber-400",
    actions: ["approve", "cancel"],
  },
  completed: {
    label: "Concluído",
    badgeClass: "border-emerald-500/40 bg-emerald-500/15 text-emerald-400",
    actions: ["refund"],
  },
  shipped: {
    label: "Enviado",
    badgeClass: "border-sky-500/40 bg-sky-500/15 text-sky-400",
    actions: ["approve", "refund"],
  },
  cancelled: {
    label: "Cancelado",
    badgeClass: "border-zinc-500/40 bg-zinc-500/15 text-zinc-300",
    actions: [],
  },
  refunded: {
    label: "Reembolsado",
    badgeClass: "border-violet-500/40 bg-violet-500/15 text-violet-400",
    actions: [],
  },
  failed: {
    label: "Falha",
    badgeClass: "border-red-500/40 bg-red-500/15 text-red-400",
    actions: ["retry", "cancel"],
  },
};

export const orders = {
  async index(params: {
    filterId: string;
    status?: string;
    projectId?: number | null;
    page?: number;
    search?: string;
  }): Promise<Paginated<ShopOrder>> {
    const query: Record<string, unknown> = { filter_id: params.filterId };
    if (params.status && params.status !== "all") query.status = params.status;
    if (params.projectId) query.project_id = params.projectId;
    if (params.page) query.page = params.page;
    if (params.search) query.search = params.search;

    const { data } = await api.get<Paginated<ShopOrder>>("/gamification/orders", { params: query });
    return data;
  },

  async show(id: number): Promise<ShopOrder> {
    const { data } = await api.get<{ order: ShopOrder }>(`/gamification/orders/${id}`);
    return data.order;
  },

  async approve(id: number): Promise<void> {
    await api.post(`/gamification/orders/${id}/approve`, {});
  },

  async cancel(id: number, reason?: string): Promise<void> {
    await api.post(`/gamification/orders/${id}/cancel`, reason ? { reason } : {});
  },

  async refund(id: number): Promise<void> {
    await api.post(`/gamification/orders/${id}/refund`, {});
  },

  async retry(id: number): Promise<void> {
    await api.post(`/gamification/orders/${id}/retry`, {});
  },

  async saveShipping(id: number, data: { trackingCode: string; trackingUrl: string }): Promise<void> {
    await api.patch(`/gamification/orders/${id}/shipping`, data);
  },

  async saveNotes(id: number, adminNotes: string): Promise<void> {
    await api.patch(`/gamification/orders/${id}/notes`, { adminNotes });
  },
};

export default orders;
