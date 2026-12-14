import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { checkin, CHECKIN_THEMES } from "./checkin";

describe("checkin service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.patch).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("lista check-ins com estatísticas", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { checkins: [], stats: {}, levels: [], availableTags: [], schedule: {} },
    } as never);

    await expect(checkin.index("project_207")).resolves.toMatchObject({ checkins: [] });
    expect(api.get).toHaveBeenCalledWith("/gamification/checkins", {
      params: { filter_id: "project_207" },
    });
  });

  it("pausa um check-in", async () => {
    await checkin.setStatus(5, "project_207", "paused");

    expect(api.patch).toHaveBeenCalledWith("/gamification/checkins/5/status", {
      filter_id: "project_207",
      status: "paused",
    });
  });

  it("busca resgates paginados", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: [] } } as never);

    await checkin.claims(5, "project_207", { page: 2, search: "ana" });

    expect(api.get).toHaveBeenCalledWith("/gamification/checkins/5/claims", {
      params: { filter_id: "project_207", page: 2, search: "ana" },
    });
  });

  it("expõe o tema padrão", () => {
    expect(CHECKIN_THEMES.default.cabinetColor).toBe("#141824");
    expect(CHECKIN_THEMES.default.confetti).toBe(true);
  });
});
