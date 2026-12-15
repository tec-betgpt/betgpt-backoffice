import { describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import FlowScheduleReport from "./FlowScheduleReport.vue";
import type { FlowScheduleReport as Report } from "@/contracts/campaignFlow";
import { getFlowScheduleReport } from "@/services/campaigns";

vi.mock("@/services/campaigns", () => ({ getFlowScheduleReport: vi.fn() }));

const group = (overrides: Partial<Report["groups"][number]>) => ({
  id: 1,
  name: "Sinais A",
  exists: true,
  in_flow: true,
  can_post: true,
  bot: { name: "Bot", username: "bot_apostando_bot", status: "active" },
  last_error: null,
  sent: 0,
  failed: 0,
  last_sent_at: null,
  last_failure_at: null,
  last_failure: null,
  ...overrides,
});

const report: Report = {
  period: { start: "2026-12-14", end: "2026-12-15" },
  retention_days: 30,
  totals: { runs: 240, completed: 239, failed: 0, open: 1, sent: 478, send_failures: 2, link_clicks: 35 },
  daily: [
    { date: "2026-12-14", runs: 0, sent: 0, failed: 0 },
    { date: "2026-12-15", runs: 240, sent: 478, failed: 2 },
  ],
  hourly: Array.from({ length: 24 }, (_, hour) => ({ hour, runs: hour === 10 ? 10 : 0, sent: hour === 10 ? 20 : 0 })),
  groups: [
    group({ sent: 240, last_sent_at: "2026-12-15T13:05:00+00:00" }),
    group({
      id: 2,
      name: "Sinais B",
      can_post: false,
      last_error: "O bot foi removido do grupo.",
      sent: 238,
      failed: 2,
      last_failure_at: "2026-12-15T13:00:00+00:00",
      last_failure: "O bot foi removido do grupo.",
    }),
  ],
  links: [{ id: 9, code: "sinais", short_url: "https://l.example/sinais", clicks: 35 }],
};

describe("FlowScheduleReport", () => {
  it("mostra rodadas, grupos com a situação e cliques", async () => {
    vi.mocked(getFlowScheduleReport).mockResolvedValue(report);
    const wrapper = mount(FlowScheduleReport, {
      props: { campaignId: 6 },
      global: { stubs: { CustomTableEmpty: true } },
    });
    await flushPromises();

    expect(getFlowScheduleReport).toHaveBeenCalledWith(6, expect.objectContaining({ start_date: expect.any(String), end_date: expect.any(String) }));

    const text = wrapper.text();
    expect(text).toContain("239 concluídas · 1 em andamento · 0 com falha");
    expect(text).toContain("478");
    expect(text).toContain("Postando");
    expect(text).toContain("Bot não pode postar");
    expect(text).toMatch(/15\/12,? 10:00/);
    expect(text).toContain("O bot foi removido do grupo.");
    expect(text).toContain("35 cliques");
    expect(text).toContain("guardado por 30 dias");
  });

  it("mostra o erro da API", async () => {
    vi.mocked(getFlowScheduleReport).mockRejectedValue({ response: { data: { message: "O período máximo do relatório é de 93 dias." } } });
    const wrapper = mount(FlowScheduleReport, { props: { campaignId: 6 } });
    await flushPromises();

    expect(wrapper.text()).toContain("O período máximo do relatório é de 93 dias.");
  });
});
