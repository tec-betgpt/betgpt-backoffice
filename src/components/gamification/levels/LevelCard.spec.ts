import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import LevelCard from "./LevelCard.vue";

const level = {
  level: 1,
  name: "Bronze",
  icon: "🥉",
  iconImage: null,
  color: "#cd7f32",
  xpRequired: 0,
  dailySpins: 3,
  pointsMultiplier: 1,
  xpMultiplier: 1,
};

describe("LevelCard", () => {
  it("mostra 'Nível inicial — 0 XP' e esconde o input de XP no primeiro nível", () => {
    const wrapper = mount(LevelCard, {
      props: { level, index: 0, isFirst: true, isLast: false, isNew: false, canManage: true },
    });

    expect(wrapper.text()).toContain("Nível inicial — 0 XP");
    expect(wrapper.find('input[type="number"]').exists()).toBe(true);
    expect(wrapper.text()).not.toContain("XP para atingir");
    expect(wrapper.find('[data-test="remove-level-1"]').exists()).toBe(false);
  });

  it("emite update ao editar o nome", async () => {
    const wrapper = mount(LevelCard, {
      props: { level: { ...level, level: 2 }, index: 1, isFirst: false, isLast: false, isNew: false, canManage: true },
    });

    await wrapper.find("input").setValue("Prata");

    expect(wrapper.emitted("update")?.at(-1)?.[0]).toMatchObject({ name: "Prata" });
  });
});
