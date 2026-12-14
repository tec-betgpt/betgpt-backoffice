import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn() },
}));

import api from "@/services/base";
import { compactNumber, exportCsv, percent, points, stats } from "./stats";

describe("stats service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });

  it("formata números compactos e percentuais", () => {
    expect(compactNumber(34136)).toBe("34,1K");
    expect(compactNumber(910450000)).toBe("910,5M");
    expect(percent("51.7")).toBe("51,7%");
    expect(points(468097572.7)).toBe("468,1M");
  });

  it("busca estatísticas com período", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { stats: { general: {} } } } as never);
    await stats.show("project_207", 7);
    expect(api.get).toHaveBeenCalledWith("/gamification/stats", {
      params: { filter_id: "project_207", period: 7 },
    });
  });

  it("exporta CSV como blob", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: new Blob(["a;b"]) } as never);
    const blob = await exportCsv("project_207", 30);
    expect(blob).toBeInstanceOf(Blob);
  });
});
