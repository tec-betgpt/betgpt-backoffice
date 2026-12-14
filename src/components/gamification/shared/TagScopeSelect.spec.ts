import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/services/tags", () => ({
  default: { list: vi.fn() },
}));

import tagsService from "@/services/tags";
import TagScopeSelect from "./TagScopeSelect.vue";

const allTags = [
  { id: 1, name: "VIP" },
  { id: 2, name: "Churned" },
];

describe("TagScopeSelect", () => {
  it("lista as tags recebidas e filtra pelo termo", async () => {
    vi.mocked(tagsService.list).mockResolvedValue(allTags);

    const wrapper = mount(TagScopeSelect, {
      props: { modelValue: [], projectId: "project_207", tags: allTags },
    });

    await wrapper.get('[data-test="trigger"]').trigger("click");
    expect(wrapper.text()).toContain("Churned");

    await wrapper.get('[data-test="search"]').setValue("vip");
    expect(wrapper.text()).toContain("VIP");
    expect(wrapper.text()).not.toContain("Churned");
  });

  it("emite o id da tag clicada somado ao que já estava selecionado", async () => {
    vi.mocked(tagsService.list).mockResolvedValue(allTags);

    const wrapper = mount(TagScopeSelect, {
      props: { modelValue: [1], projectId: "project_207", tags: allTags },
    });

    await wrapper.get('[data-test="trigger"]').trigger("click");
    await wrapper.get('[data-test="tag-2"]').trigger("click");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([[1, 2]]);
  });
});
