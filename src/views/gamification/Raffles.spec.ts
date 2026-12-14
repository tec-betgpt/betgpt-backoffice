import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

vi.mock("@/composables/useWorkspaceScope", () => ({
  useWorkspaceScope: () => ({ filterId: computed(() => "project_207") }),
}));

vi.mock("@/composables/useGamificationPermissions", () => ({
  useGamificationPermissions: () => ({
    canAccess: computed(() => true),
    canManage: computed(() => true),
  }),
}));

vi.mock("@/services/gamification/raffles", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/raffles")>();
  return {
    ...actual,
    raffles: {
      ...actual.raffles,
      index: vi.fn(),
      store: vi.fn(),
      update: vi.fn(),
      draw: vi.fn(),
      setStatus: vi.fn(),
      duplicate: vi.fn(),
      destroy: vi.fn(),
      tickets: vi.fn(),
    },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { raffles } from "@/services/gamification/raffles";
import Raffles from "./Raffles.vue";

const record = {
  id: 5,
  name: "iPhone 17 — Mega Sorteio",
  description: "Concorra ao iPhone",
  icon: "🎟️",
  image: null,
  ticketPrice: 500,
  totalTickets: 10000,
  ticketsSold: 10000,
  maxTicketsPerUser: 10,
  minTicketsToStart: 10,
  prizeName: "iPhone 17",
  prizeDescription: "iPhone 17",
  prizeType: "physical",
  prizeImage: null,
  prizeValue: 8000,
  prizeConfig: {},
  status: "active",
  startsAt: "2026-05-21T14:10:08.175Z",
  endsAt: "2026-12-24T03:00:00.000Z",
  drawAt: "2026-10-25T03:01:00.000Z",
  drawMethod: "internal",
  guaranteeWinner: false,
  tiebreakRule: "anterior",
  federalDrawNumber: null,
  workflowOnly: false,
  winner: null,
  visibilityLevels: [],
  participationLevels: [],
  visibilityTagIds: [],
  participationTagIds: [],
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("Raffles page", () => {
  beforeEach(() => {
    vi.mocked(raffles.index).mockReset().mockResolvedValue({
      raffles: [record],
      levels: [],
      availableTags: [],
    } as never);
    vi.mocked(raffles.draw).mockReset().mockResolvedValue();
    vi.mocked(raffles.store).mockReset().mockResolvedValue(record as never);
    vi.mocked(raffles.setStatus).mockReset().mockResolvedValue();
    vi.mocked(raffles.duplicate).mockReset().mockResolvedValue();
    vi.mocked(raffles.destroy).mockReset().mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renderiza vendidos e método de sorteio", async () => {
    mount(Raffles, { attachTo: document.body });
    await flushPromises();

    expect(bodyText()).toContain("Vendidos: 10000/10000");
    expect(bodyText()).toContain("Sorteio Interno");
    expect(bodyText()).toContain("Preço:");
  });

  it("bloqueia preço e total ao editar rifa com bilhetes vendidos", async () => {
    mount(Raffles, { attachTo: document.body });
    await flushPromises();

    (document.body.querySelector('[data-test="edit-raffle"]') as HTMLElement).click();
    await flushPromises();

    expect((document.body.querySelector('[data-test="raffle-price"]') as HTMLInputElement).disabled).toBe(true);
    expect((document.body.querySelector('[data-test="raffle-total"]') as HTMLInputElement).disabled).toBe(true);
  });

  it("sorteia após confirmação", async () => {
    mount(Raffles, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="draw-raffle"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="confirm-action"]') as HTMLElement).click();
    await flushPromises();

    expect(raffles.draw).toHaveBeenCalledWith(5, "project_207");
  });

  it("valida nome e prêmio ao criar", async () => {
    mount(Raffles, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="new-raffle"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="save-raffle"]') as HTMLElement).click();
    await flushPromises();

    expect(bodyText()).toContain("Informe o nome da rifa.");
    expect(raffles.store).not.toHaveBeenCalled();
  });
});
