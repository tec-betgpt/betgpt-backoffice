import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ScopeSummary from "./ScopeSummary.vue";

const levels = [
  { level: 1, name: "Bronze", icon: "🥉", iconImage: null, color: "#cd7f32", xpRequired: 0, dailySpins: 3, pointsMultiplier: 1, xpMultiplier: 1 },
  { level: 2, name: "Prata", icon: "🥈", iconImage: null, color: "#c0c0c0", xpRequired: 150, dailySpins: 5, pointsMultiplier: 1.2, xpMultiplier: 1.2 },
];

describe("ScopeSummary", () => {
  it("usa 'Todos os níveis' e 'Todas as tags' quando vazio", () => {
    const wrapper = mount(ScopeSummary, { props: { levels, levelIds: [], tags: [], tagIds: [] } });

    expect(wrapper.text()).toContain("Todos os níveis");
    expect(wrapper.text()).toContain("Todas as tags");
  });

  it("lista nomes de níveis e tags selecionados", () => {
    const wrapper = mount(ScopeSummary, {
      props: {
        levels,
        levelIds: [2],
        tags: [{ id: 7, name: "VIP" }],
        tagIds: [7],
      },
    });

    expect(wrapper.text()).toContain("Prata");
    expect(wrapper.text()).toContain("VIP");
  });
});
