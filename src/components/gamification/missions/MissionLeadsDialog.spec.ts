import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/gamification/missions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/missions")>();
  return {
    ...actual,
    missions: { ...actual.missions, leads: vi.fn() },
  };
});

import { missions } from "@/services/gamification/missions";
import MissionLeadsDialog from "./MissionLeadsDialog.vue";

const bodyText = () => document.body.textContent ?? "";

describe("MissionLeadsDialog", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("carrega leads e filtra por status", async () => {
    vi.mocked(missions.leads).mockResolvedValue({
      data: [
        {
          leadId: 1,
          name: "Ana Souza",
          email: "ana@x.com",
          status: "completed",
          progress: 10,
          target: 10,
          startedAt: "2026-11-01T00:00:00Z",
          completedAt: "2026-11-02T00:00:00Z",
        },
      ],
      current_page: 1,
      last_page: 1,
      per_page: 15,
      total: 1,
    });

    mount(MissionLeadsDialog, {
      attachTo: document.body,
      props: {
        open: true,
        projectId: "project_207",
        mission: { id: 12, name: "Maratonista", icon: "🚀" },
      },
    });
    await flushPromises();

    expect(missions.leads).toHaveBeenCalledWith(12, "project_207", {
      page: 1,
      search: "",
      status: "",
    });
    expect(bodyText()).toContain("Ana Souza");
    expect(bodyText()).toContain("10 / 10");
  });
});
