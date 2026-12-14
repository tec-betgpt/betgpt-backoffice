import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import GameCard from "./GameCard.vue";
import type { GameDefinition } from "@/contracts/gamification";

const game: GameDefinition = {
  code: "spin",
  name: "Slot Machine",
  description: "Gire a slot machine e combine símbolos iguais.",
  icon: "https://x/spin.png",
  type: "spin",
};

describe("GameCard", () => {
  it("mostra nome, descrição e badge de habilitado", () => {
    const wrapper = mount(GameCard, {
      props: { game, enabled: true, canManage: true, busy: false },
    });

    expect(wrapper.text()).toContain("Slot Machine");
    expect(wrapper.text()).toContain("Ativo");
    expect(wrapper.get('[data-test="toggle-spin"]').attributes("aria-checked")).toBe("true");
  });

  it("emite configure e preview", async () => {
    const wrapper = mount(GameCard, {
      props: { game, enabled: false, canManage: true, busy: false },
    });

    await wrapper.get('[data-test="configure-spin"]').trigger("click");
    await wrapper.get('[data-test="preview-spin"]').trigger("click");

    expect(wrapper.emitted("configure")).toHaveLength(1);
    expect(wrapper.emitted("preview")).toHaveLength(1);
  });

  it("emite toggle com o valor invertido e desabilita sem permissão", async () => {
    const wrapper = mount(GameCard, {
      props: { game, enabled: true, canManage: true, busy: false },
    });

    await wrapper.get('[data-test="toggle-spin"]').trigger("click");
    expect(wrapper.emitted("toggle")?.[0]).toEqual([false]);

    const readOnly = mount(GameCard, {
      props: { game, enabled: true, canManage: false, busy: false },
    });

    expect(readOnly.get('[data-test="toggle-spin"]').attributes("disabled")).toBeDefined();
  });
});
