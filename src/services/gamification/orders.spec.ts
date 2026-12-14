import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
}));

import api from "@/services/base";
import { ORDER_STATUS_META, orders } from "./orders";

describe("orders service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.patch).mockReset();
  });

  it("lista pedidos com filtros", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: [], current_page: 1 } } as never);
    await orders.index({ filterId: "project_207", status: "pending", page: 2, projectId: 207 });
    expect(api.get).toHaveBeenCalledWith("/gamification/orders", {
      params: { filter_id: "project_207", status: "pending", project_id: 207, page: 2 },
    });
  });

  it("aprova pedido", async () => {
    await orders.approve(122060);
    expect(api.post).toHaveBeenCalledWith("/gamification/orders/122060/approve", {});
  });

  it("expõe ações por status", () => {
    expect(ORDER_STATUS_META.pending.actions).toEqual(expect.arrayContaining(["approve", "cancel"]));
    expect(ORDER_STATUS_META.failed.actions).toContain("retry");
    expect(ORDER_STATUS_META.completed.actions).toContain("refund");
  });
});
