import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import EmptyWorkspace from "./EmptyWorkspace.vue";

describe("EmptyWorkspace", () => {
  it("orienta a escolher um projeto e emite open", async () => {
    const wrapper = mount(EmptyWorkspace);

    expect(wrapper.text()).toContain("Selecione um projeto no workspace para continuar.");

    await wrapper.get("button").trigger("click");

    expect(wrapper.emitted("open")).toHaveLength(1);
  });
});
