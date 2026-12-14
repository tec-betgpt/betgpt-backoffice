import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { achievements } from "./achievements";

describe("achievements service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.patch).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("lista conquistas do projeto", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { badges: [], systemBadgeDefinitionsByCode: {} } } as never);

    await expect(achievements.index("project_207")).resolves.toMatchObject({ badges: [] });
    expect(api.get).toHaveBeenCalledWith("/gamification/achievements", {
      params: { filter_id: "project_207" },
    });
  });

  it("remove categoria/raridade ao editar conquista do sistema", async () => {
    vi.mocked(api.put).mockResolvedValue({ data: { badge: {} } } as never);

    await achievements.update(
      "project_207",
      554,
      { name: "Gastão", category: "general", rarity: "rare" } as never,
      "big_spender",
    );

    const [, body] = vi.mocked(api.put).mock.calls[0];
    expect(body).toEqual({ filter_id: "project_207", name: "Gastão" });
  });
});
