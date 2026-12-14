import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { raffles } from "./raffles";

describe("raffles service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.patch).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("lista rifas", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { raffles: [] } } as never);
    await expect(raffles.index("project_207")).resolves.toMatchObject({ raffles: [] });
    expect(api.get).toHaveBeenCalledWith("/gamification/raffles", { params: { filter_id: "project_207" } });
  });

  it("sorteia agora", async () => {
    await raffles.draw(5, "project_207");
    expect(api.post).toHaveBeenCalledWith("/gamification/raffles/5/draw", { filter_id: "project_207" });
  });

  it("cancela com motivo", async () => {
    await raffles.setStatus(5, "project_207", "cancelled", "Erro de cadastro");
    expect(api.patch).toHaveBeenCalledWith("/gamification/raffles/5/status", {
      filter_id: "project_207",
      status: "cancelled",
      reason: "Erro de cadastro",
    });
  });
});
