import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import PageSkeleton from "./PageSkeleton.vue";

describe("PageSkeleton", () => {
  it("desenha cards no formato do conteúdo enquanto carrega", () => {
    const wrapper = mount(PageSkeleton, { props: { count: 4 } });

    expect(wrapper.get("[aria-busy='true']").attributes("aria-busy")).toBe("true");
    expect(wrapper.findAll('[data-test="skeleton-card"]')).toHaveLength(4);
  });
});
