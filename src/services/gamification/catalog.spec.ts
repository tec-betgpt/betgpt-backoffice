import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn() },
}));

import api from "@/services/base";
import { catalog } from "./catalog";

describe("catalog.games", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });

  it("busca jogos e provedores do projeto", async () => {
    const games = [{ code: "mines", name: "Mines" }];
    const providers = [{ code: "pragmatic", name: "Pragmatic" }];
    vi.mocked(api.get).mockResolvedValue({ data: { games, providers } } as never);

    await expect(catalog.games("project_207")).resolves.toEqual({ games, providers });
    expect(api.get).toHaveBeenCalledWith("/gamification/catalog/games", {
      params: { filter_id: "project_207" },
    });
  });

  it("devolve listas vazias quando a API omite dados", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: {} } as never);

    await expect(catalog.games("project_207")).resolves.toEqual({ games: [], providers: [] });
  });
});
