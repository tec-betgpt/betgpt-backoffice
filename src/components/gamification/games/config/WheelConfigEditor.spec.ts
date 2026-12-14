import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import WheelConfigEditor from "./WheelConfigEditor.vue";
import type { WheelConfig } from "@/contracts/gamification";

const config: WheelConfig = {
  type: "wheel",
  main: {
    prizes: [
      { name: "R$5", value: 5, probability: 0.5, color: "#FF6B6B" },
      { name: "Sem prêmio", value: 0, probability: 0.5, color: "#4ECDC4" },
    ],
    arrowPosition: -35,
    segmentRotation: 0,
    frameType: "full",
    frameImage: "",
  },
  additional: [],
};

describe("WheelConfigEditor", () => {
  it("adiciona segmento com a próxima cor da paleta", async () => {
    const wrapper = mount(WheelConfigEditor, { props: { modelValue: config } });

    await wrapper.get('[data-test="add-segment"]').trigger("click");

    const emitted = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as WheelConfig;
    expect(emitted.main.prizes).toHaveLength(3);
    expect(emitted.main.prizes[2].color).toBeTruthy();
    expect(emitted.main.prizes[2].color).not.toBe("#FF6B6B");
  });

  it("atualiza a rotação e reflete no preview", async () => {
    const wrapper = mount(WheelConfigEditor, { props: { modelValue: config } });

    await wrapper.get('[data-test="segment-rotation"]').setValue("45");

    const emitted = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as WheelConfig;
    expect(emitted.main.segmentRotation).toBe(45);
    expect(wrapper.get('[data-test="wheel-preview"]').attributes("style")).toContain("45deg");
  });

  it("exige entre 2 e 24 segmentos", () => {
    const wrapper = mount(WheelConfigEditor, {
      props: { modelValue: { ...config, main: { ...config.main, prizes: [config.main.prizes[0]] } } },
    });

    expect(wrapper.text()).toContain("entre 2 e 24");
  });
});
