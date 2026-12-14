import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/gamification/missions", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/missions")>();
  return {
    ...actual,
    missions: { ...actual.missions, store: vi.fn(), update: vi.fn() },
  };
});

vi.mock("@/services/gamification/catalog", () => ({
  catalog: { games: vi.fn().mockResolvedValue({ games: [], providers: [] }) },
}));

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { missions } from "@/services/gamification/missions";
import MissionFormDialog from "./MissionFormDialog.vue";

const levels = [
  { level: 1, name: "Bronze", color: "#cd7f32" },
  { level: 2, name: "Prata", color: "#c0c0c0" },
];

const mountForm = (mission = null) =>
  mount(MissionFormDialog, {
    attachTo: document.body,
    props: {
      open: true,
      mission,
      projectId: "project_207",
      levels,
      tags: [],
      badges: [],
      missions: [],
    },
  });

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("MissionFormDialog", () => {
  beforeEach(() => {
    vi.mocked(missions.store).mockReset().mockResolvedValue({} as never);
    vi.mocked(missions.update).mockReset().mockResolvedValue({} as never);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("abre em criação com defaults", async () => {
    mountForm();
    await flushPromises();

    expect(bodyText()).toContain("Nova Missão");
    expect((query('[data-test="mission-name"]') as HTMLInputElement).value).toBe("");
  });

  it("não salva sem nome", async () => {
    mountForm();
    await flushPromises();

    query('[data-test="save-mission"]')!.click();
    await flushPromises();

    expect(bodyText()).toContain("Informe o nome da missão.");
    expect(missions.store).not.toHaveBeenCalled();
  });

  it("salva uma missão válida", async () => {
    mountForm();
    await flushPromises();

    const name = query('[data-test="mission-name"]') as HTMLInputElement;
    name.value = "Primeiro Depósito";
    name.dispatchEvent(new Event("input"));
    await flushPromises();

    query('[data-test="save-mission"]')!.click();
    await flushPromises();

    expect(missions.store).toHaveBeenCalledWith(
      "project_207",
      expect.objectContaining({ name: "Primeiro Depósito", type: "one_time", targetValue: 10 }),
    );
  });
});
