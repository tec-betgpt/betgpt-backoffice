import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import StatusBadge from "./StatusBadge.vue";

describe("StatusBadge", () => {
  it.each([
    ["draft", "Rascunho"],
    ["active", "Ativo"],
    ["paused", "Pausado"],
    ["scheduled", "Agendado"],
    ["finished", "Encerrado"],
    ["cancelled", "Cancelado"],
    ["archived", "Arquivado"],
  ] as const)("traduz %s para %s", (status, label) => {
    const wrapper = mount(StatusBadge, { props: { status } });
    expect(wrapper.text()).toBe(label);
  });
});
