import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import ColorField from "./ColorField.vue";

describe("ColorField", () => {
  it("emite o hex digitado quando válido", async () => {
    const wrapper = mount(ColorField, { props: { modelValue: "#000000" } });
    const text = wrapper.find('input[type="text"]');

    await text.setValue("#ff8800");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["#ff8800"]);
  });

  it("não emite e volta ao último valor válido com hex inválido", async () => {
    const wrapper = mount(ColorField, { props: { modelValue: "#00ff00" } });
    const text = wrapper.find('input[type="text"]');

    await text.setValue("#12");
    await text.trigger("blur");

    expect(wrapper.emitted("update:modelValue")).toBeUndefined();
    expect((text.element as HTMLInputElement).value).toBe("#00ff00");
  });
});
