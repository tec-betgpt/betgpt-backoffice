import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), put: vi.fn(), post: vi.fn() },
}));

import api from "@/services/base";
import { levels } from "./levels";

const bronze = {
  level: 1,
  name: "Bronze",
  icon: "🥉",
  iconImage: null,
  color: "#cd7f32",
  xpRequired: 0,
  dailySpins: 3,
  pointsMultiplier: 1,
  xpMultiplier: 1,
};

describe("levels service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.post).mockReset();
  });

  it("carrega os níveis do projeto", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { levels: [bronze], maxLevels: 20, baseLevels: 5, topLevelPlayers: 0 } } as never);

    await expect(levels.index("project_207")).resolves.toMatchObject({ maxLevels: 20 });
    expect(api.get).toHaveBeenCalledWith("/gamification/levels", { params: { filter_id: "project_207" } });
  });

  it("salva a lista completa de níveis", async () => {
    await levels.save("project_207", [bronze]);

    expect(api.put).toHaveBeenCalledWith("/gamification/levels", {
      filter_id: "project_207",
      levels: [bronze],
    });
  });

  it("reseta para o padrão", async () => {
    await levels.reset("project_207");

    expect(api.post).toHaveBeenCalledWith("/gamification/levels/reset", {
      filter_id: "project_207",
    });
  });
});
