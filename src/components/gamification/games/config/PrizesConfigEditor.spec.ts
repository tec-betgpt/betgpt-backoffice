import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PrizesConfigEditor from "./PrizesConfigEditor.vue";
import type { PrizeConfig } from "@/contracts/gamification";

const config: PrizeConfig = {
  type: "prizes",
  flowOnlyMode: false,
  autoCouponMode: false,
  autoBonusMode: true,
  autoRealBalanceMode: false,
  freespinMode: false,
  prizes: [
    { name: "R$5", value: 5, probability: 0.35 },
    { name: "Sem premio", value: 0, probability: 0.65 },
  ],
};

describe("PrizesConfigEditor", () => {
  it("mostra o total de probabilidades em 100%", () => {
    const wrapper = mount(PrizesConfigEditor, { props: { modelValue: config } });

    expect(wrapper.text()).toContain("100.0%");
  });

  it("adiciona um premio novo com defaults", async () => {
    const wrapper = mount(PrizesConfigEditor, { props: { modelValue: config } });

    await wrapper.get('[data-test="add-prize"]').trigger("click");

    const emitted = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as PrizeConfig;
    expect(emitted.prizes).toHaveLength(3);
    expect(emitted.prizes[2]).toMatchObject({ name: "", value: 0, probability: 0 });
  });

  it("sinaliza quando a soma passa de 100%", () => {
    const wrapper = mount(PrizesConfigEditor, {
      props: { modelValue: { ...config, prizes: [{ name: "x", value: 1, probability: 1.5 }] } },
    });

    expect(wrapper.text()).toContain("150.0%");
    expect(wrapper.get('[data-test="probability-total"]').classes()).toContain("text-destructive");
  });
});
