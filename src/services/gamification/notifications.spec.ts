import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { notifications } from "./notifications";

describe("notifications service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
  });

  it("lista notificações do projeto", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { pushes: [{ id: "p1" }], pagination: { has_more: true } } } as never);

    await expect(notifications.index("project_207", { page: 2 })).resolves.toMatchObject({
      pushes: [{ id: "p1" }],
      pagination: { has_more: true },
    });
    expect(api.get).toHaveBeenCalledWith("/gamification/platform/push", {
      params: { filter_id: "project_207", page: 2, limit: 20 },
    });
  });

  it("envia, pré-visualiza e cancela", async () => {
    vi.mocked(api.post)
      .mockResolvedValueOnce({ data: { push: { id: "p1" } } } as never)
      .mockResolvedValueOnce({ data: { preview: { count: 10 } } } as never)
      .mockResolvedValueOnce({ data: { push: { id: "p1", status: "cancelled" } } } as never);

    await notifications.send("project_207", { title: "Oi", body: "Texto", segment: "all" });
    expect(api.post).toHaveBeenCalledWith("/gamification/platform/push", {
      filter_id: "project_207",
      title: "Oi",
      body: "Texto",
      segment: "all",
    });

    await expect(notifications.preview("project_207", { segment: "all" })).resolves.toEqual({ count: 10 });
    await expect(notifications.cancel("project_207", "p1")).resolves.toMatchObject({ status: "cancelled" });
  });
});
