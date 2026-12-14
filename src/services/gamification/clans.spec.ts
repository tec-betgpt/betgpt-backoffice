import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { clans } from "./clans";

describe("clans service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("lista clãs e configurações", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { clans: [], settings: { maxClans: 20 }, memberCounts: {}, ratings: {} },
    } as never);

    await expect(clans.index("project_207")).resolves.toMatchObject({ settings: { maxClans: 20 } });
    expect(api.get).toHaveBeenCalledWith("/gamification/clans", {
      params: { filter_id: "project_207" },
    });
  });

  it("salva configurações de clãs", async () => {
    const settings = {
      maxClans: 30,
      cooldownDays: 7,
      revokeOnLeave: true,
      ratingWindowDays: 30,
      penaltyPointsOnSkip: 5,
    };

    await clans.saveSettings("project_207", settings);

    expect(api.put).toHaveBeenCalledWith("/gamification/clans/settings", {
      filter_id: "project_207",
      ...settings,
    });
  });

  it("adiciona e remove membros", async () => {
    await clans.addMember(17, "project_207", 999);
    await clans.removeMember(17, "project_207", 999);

    expect(api.post).toHaveBeenCalledWith("/gamification/clans/17/members", {
      filter_id: "project_207",
      leadId: 999,
    });
    expect(api.delete).toHaveBeenCalledWith("/gamification/clans/17/members/999", {
      params: { filter_id: "project_207" },
    });
  });
});
