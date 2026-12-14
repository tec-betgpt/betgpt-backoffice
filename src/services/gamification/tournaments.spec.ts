import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { describeScore, tournaments } from "./tournaments";

describe("tournaments service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("lista torneios do projeto", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { tournaments: [], playerCounts: {} } } as never);

    await expect(tournaments.index("project_207")).resolves.toMatchObject({ tournaments: [] });
    expect(api.get).toHaveBeenCalledWith("/gamification/tournaments", {
      params: { filter_id: "project_207" },
    });
  });

  it("ranking pagina e busca", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: [] } } as never);

    await tournaments.ranking(56, "project_207", { page: 2, search: "bruna" });

    expect(api.get).toHaveBeenCalledWith("/gamification/tournaments/56/ranking", {
      params: { filter_id: "project_207", page: 2, search: "bruna" },
    });
  });

  it("encerra o torneio", async () => {
    await tournaments.close(56, "project_207");

    expect(api.post).toHaveBeenCalledWith("/gamification/tournaments/56/close", {
      filter_id: "project_207",
    });
  });

  it("descreve a pontuação de aposta", () => {
    expect(describeScore("per_wager", 10, "sum")).toBe(
      "Cada aposta vale 1 ponto a cada R$ 10 apostado. (somando todos)",
    );
  });
});
