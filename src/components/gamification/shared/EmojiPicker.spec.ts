import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import EmojiPicker from "./EmojiPicker.vue";

describe("EmojiPicker", () => {
  it("renderiza os presets e emite o emoji clicado", async () => {
    const wrapper = mount(EmojiPicker, {
      props: { modelValue: "🎯", presets: ["🎯", "💰", "🏆"] },
    });

    expect(wrapper.findAll("button")).toHaveLength(3);

    await wrapper.findAll("button")[1].trigger("click");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["💰"]);
  });

  it("marca o emoji selecionado com aria-pressed", () => {
    const wrapper = mount(EmojiPicker, {
      props: { modelValue: "🏆", presets: ["🎯", "🏆"] },
    });

    const buttons = wrapper.findAll("button");
    expect(buttons[0].attributes("aria-pressed")).toBe("false");
    expect(buttons[1].attributes("aria-pressed")).toBe("true");
  });
});
