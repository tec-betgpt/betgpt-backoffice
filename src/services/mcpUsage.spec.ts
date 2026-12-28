import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./base", () => ({
  default: { get: vi.fn() },
}));

import api from "./base";
import McpUsageService from "./mcpUsage";

describe("McpUsageService.list", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
  });

  it("consulta /mcp/usage enviando apenas filtros preenchidos", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: {
        data: {
          items: [],
          stats: { calls: 3 },
          options: { tools: ["PlayersList"], filters: [], users: [] },
        },
      },
    });

    const result = await McpUsageService.list({
      days: 30,
      user_id: null,
      filter: "project_1",
      tool: "",
      status: "error",
      page: 2,
    });

    expect(api.get).toHaveBeenCalledWith("/mcp/usage", {
      params: {
        days: 30,
        filter: "project_1",
        status: "error",
        page: 2,
      },
    });
    expect(result.stats.calls).toBe(3);
    expect(result.stats.failures).toBe(0);
    expect(result.options.tools).toEqual(["PlayersList"]);
    expect(result.pagination.current_page).toBe(1);
  });
});
