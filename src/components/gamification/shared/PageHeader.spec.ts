import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PageHeader from "./PageHeader.vue";

describe("PageHeader", () => {
  it("renderiza título e descrição", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Missões", description: "Desafios do projeto" },
    });

    expect(wrapper.text()).toContain("Missões");
    expect(wrapper.text()).toContain("Desafios do projeto");
  });

  it("renderiza o slot de ações", () => {
    const wrapper = mount(PageHeader, {
      props: { title: "Loja" },
      slots: { actions: "<button data-test=\"novo\">Novo item</button>" },
    });

    expect(wrapper.find('[data-test="novo"]').exists()).toBe(true);
  });
});
