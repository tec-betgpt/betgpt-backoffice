import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

vi.mock("@/composables/useWorkspaceScope", () => ({
  useWorkspaceScope: () => ({ filterId: computed(() => "project_207"), projectId: computed(() => null) }),
}));

vi.mock("@/composables/useGamificationPermissions", () => ({
  useGamificationPermissions: () => ({
    canAccess: computed(() => true),
    canManage: computed(() => true),
  }),
}));

vi.mock("@/services/gamification/orders", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/orders")>();
  return {
    ...actual,
    orders: {
      ...actual.orders,
      index: vi.fn(),
      show: vi.fn(),
      approve: vi.fn(),
      cancel: vi.fn(),
      refund: vi.fn(),
      retry: vi.fn(),
      saveShipping: vi.fn(),
      saveNotes: vi.fn(),
    },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { orders } from "@/services/gamification/orders";
import Orders from "./Orders.vue";

const order = {
  id: 122060,
  leadId: 32655590,
  projectId: 207,
  itemId: 61,
  itemType: "platform_credit",
  itemName: "Bônus R$10",
  price: 1000,
  status: "pending",
  recipientName: "Neiva Ferreira",
  recipientPhone: "62991599800",
  recipientEmail: "neiva@x.com",
  shippingAddress: null,
  shippingCity: null,
  shippingState: null,
  shippingZipCode: null,
  shippingCountry: "Brasil",
  pixKey: null,
  pixKeyType: null,
  pixValue: null,
  pixTransactionId: null,
  pixProofUrl: null,
  giftCardPlatform: null,
  giftCardCode: null,
  giftCardValue: null,
  bonusAmount: "10.00",
  bonusApplied: false,
  bonusTransactionId: null,
  freespinCount: null,
  freespinApplied: false,
  freespinTransactionId: null,
  apiResponse: null,
  apiError: null,
  retryCount: 0,
  trackingCode: null,
  trackingUrl: null,
  shippedAt: null,
  deliveredAt: null,
  cancelledAt: null,
  cancelReason: null,
  adminNotes: null,
  processedBy: null,
  processedAt: null,
  createdAt: "2026-12-14T04:58:31.066Z",
  lead: { name: "Neiva Ferreira", email: "neiva@x.com", phone: "62991599800" },
  project: { name: "APOSTANDO NA SORTE" },
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("Orders page", () => {
  beforeEach(() => {
    vi.mocked(orders.index).mockReset().mockResolvedValue({
      data: [order],
      current_page: 1,
      last_page: 516,
      per_page: 15,
      total: 25756,
    } as never);
    vi.mocked(orders.approve).mockReset().mockResolvedValue();
    vi.mocked(orders.cancel).mockReset().mockResolvedValue();
    vi.mocked(orders.show).mockReset().mockResolvedValue({ ...order, shippingAddress: "Rua A, 10" } as never);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("lista pedidos com status e paginação", async () => {
    mount(Orders, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("#122060");
    expect(bodyText()).toContain("Bônus R$10");
    expect(bodyText()).toContain("Pendente");
    expect(bodyText()).toContain("Página 1 de 516 (25756 pedidos)");
  });

  it("busca o detalhe completo do pedido ao abrir", async () => {
    mount(Orders, { attachTo: document.body });
    await flushPromises();

    (document.body.querySelector('[data-test="view-order"]') as HTMLElement).click();
    await flushPromises();

    expect(orders.show).toHaveBeenCalledWith(122060);
  });

  it("filtra por status", async () => {
    mount(Orders, { attachTo: document.body });
    await flushPromises();

    const select = query('[data-test="status-filter"]') as HTMLSelectElement;
    select.value = "completed";
    select.dispatchEvent(new Event("change"));
    await flushPromises();

    expect(orders.index).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: "completed", page: 1 }),
    );
  });

  it("aprova pedido após confirmação", async () => {
    mount(Orders, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="approve-order"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="confirm-action"]') as HTMLElement).click();
    await flushPromises();

    expect(orders.approve).toHaveBeenCalledWith(122060);
  });
});
