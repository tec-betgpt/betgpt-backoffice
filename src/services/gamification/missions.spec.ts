import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { missions } from "./missions";

describe("missions service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.patch).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("lista missões com o filtro de resgatadas", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { missions: [] } } as never);

    await missions.index("project_207", true);

    expect(api.get).toHaveBeenCalledWith("/gamification/missions", {
      params: { filter_id: "project_207", hide_claimed: 1 },
    });
  });

  it("carrega leads da missão com busca e status", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { data: [], current_page: 1 } } as never);

    await missions.leads(12, "project_207", { page: 2, search: "ana", status: "completed" });

    expect(api.get).toHaveBeenCalledWith("/gamification/missions/12/leads", {
      params: { filter_id: "project_207", page: 2, search: "ana", status: "completed" },
    });
  });

  it("duplica e alterna status", async () => {
    await missions.duplicate(10, "project_207");
    await missions.setActive(10, "project_207", false);

    expect(api.post).toHaveBeenCalledWith("/gamification/missions/10/duplicate", {
      filter_id: "project_207",
    });
    expect(api.patch).toHaveBeenCalledWith("/gamification/missions/10/status", {
      filter_id: "project_207",
      active: false,
    });
  });
});
