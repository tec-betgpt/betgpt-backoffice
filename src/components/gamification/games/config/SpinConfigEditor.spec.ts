import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import SpinConfigEditor from "./SpinConfigEditor.vue";
import type { SpinConfig } from "@/contracts/gamification";

const config: SpinConfig = {
  type: "spin",
  logoUrl: "",
  allpictures: [],
  logomultiplier: 3,
  flowOnlyMode: false,
  autoCouponMode: false,
  autoBonusMode: true,
  autoRealBalanceMode: false,
  freespinMode: false,
  prizes: [{ name: "R$5", value: 5, probability: 1 }],
};

describe("SpinConfigEditor", () => {
  it("corrige multiplicador fora de 3..5 e mostra o erro", async () => {
    const wrapper = mount(SpinConfigEditor, { props: { modelValue: config } });

    const input = wrapper.get('[data-test="logomultiplier"]');
    await input.setValue("7");
    expect(wrapper.text()).toContain("entre 3 e 5");
    await input.trigger("blur");

    const emitted = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as SpinConfig;
    expect(emitted.logomultiplier).toBe(5);
  });

  it("adiciona e remove símbolos customizados", async () => {
    const wrapper = mount(SpinConfigEditor, { props: { modelValue: config } });

    await wrapper.get('[data-test="add-symbol"]').trigger("click");
    let emitted = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as SpinConfig;
    expect(emitted.allpictures).toHaveLength(1);

    wrapper.vm.$emit;
    await wrapper.get('[data-test="remove-symbol-0"]').trigger("click");
    emitted = wrapper.emitted("update:modelValue")?.at(-1)?.[0] as SpinConfig;
    expect(emitted.allpictures).toHaveLength(0);
  });
});
