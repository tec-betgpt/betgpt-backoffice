import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/services/gamification/catalog", () => ({
  catalog: { games: vi.fn() },
}));

import { catalog } from "@/services/gamification/catalog";
import GameFilterPicker from "./GameFilterPicker.vue";

const games = [
  { code: "mines", name: "Mines" },
  { code: "aviator", name: "Aviator" },
];
const providers = [{ code: "pragmatic", name: "Pragmatic Play" }];

describe("GameFilterPicker", () => {
  it("filtra catálogo pelo termo e emite a seleção como chip", async () => {
    vi.mocked(catalog.games).mockResolvedValue({ games, providers });

    const wrapper = mount(GameFilterPicker, {
      props: { modelValue: [], projectId: "project_207" },
    });

    await wrapper.get('[data-test="search"]').setValue("avia");
    await wrapper.get('[data-test="result-aviator"]').trigger("click");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[games[1]]]);
  });

  it("mostra o estado vazio do catálogo", async () => {
    vi.mocked(catalog.games).mockResolvedValue({ games: [], providers: [] });

    const wrapper = mount(GameFilterPicker, {
      props: { modelValue: [], projectId: "project_207" },
    });

    await vi.waitFor(() =>
      expect(wrapper.text()).toContain("Nenhum item. Clique em Adicionar para incluir."),
    );
  });

  it("remove chip selecionado", async () => {
    vi.mocked(catalog.games).mockResolvedValue({ games, providers });

    const wrapper = mount(GameFilterPicker, {
      props: { modelValue: [games[0]], projectId: "project_207" },
    });

    await wrapper.get('[data-test="remove-mines"]').trigger("click");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[]]);
  });
});
