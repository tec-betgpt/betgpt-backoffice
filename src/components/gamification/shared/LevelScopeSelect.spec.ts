import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import LevelScopeSelect from "./LevelScopeSelect.vue";

const levels = [
  { level: 1, name: "Bronze", icon: "🥉", iconImage: null, color: "#cd7f32", xpRequired: 0, dailySpins: 3, pointsMultiplier: 1, xpMultiplier: 1 },
  { level: 2, name: "Prata", icon: "🥈", iconImage: null, color: "#c0c0c0", xpRequired: 150, dailySpins: 5, pointsMultiplier: 1.2, xpMultiplier: 1.2 },
];

describe("LevelScopeSelect", () => {
  it("mostra 'Todos os níveis' quando vazio", () => {
    const wrapper = mount(LevelScopeSelect, { props: { modelValue: [], levels } });
    expect(wrapper.text()).toContain("Todos os níveis");
  });

  it("marca/desmarca níveis e emite o array novo", async () => {
    const wrapper = mount(LevelScopeSelect, { props: { modelValue: [], levels } });

    await wrapper.get('[data-test="trigger"]').trigger("click");
    await wrapper.get('[data-test="option-1"]').trigger("click");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[1]]);
  });
});
