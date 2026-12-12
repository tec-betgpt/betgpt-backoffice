import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import TargetAudienceSelect from "./TargetAudienceSelect.vue";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import { useAuthStore } from "@/stores/auth";
import { useWorkspaceStore } from "@/stores/workspace";

vi.mock("@/services/targetAudience", () => ({
  default: { list: vi.fn().mockResolvedValue([]) },
}));

function mountWith(permissions: string[], projectId = 1) {
  const auth = useAuthStore();
  (auth as any).user = {
    access_type: "client",
    roles: [{ name: "perfil", pivot: { project_id: projectId }, permissions: permissions.map((name) => ({ name })) }],
  };
  return mount(TargetAudienceSelect, {
    props: { modelValue: null, filterId: "project_1" },
    global: { stubs: { TargetAudienceDialog: true } },
  });
}

describe("TargetAudienceSelect", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    useWorkspaceStore().activeGroupProject = {
      id: "project_1",
      project_id: "1",
      is_selected: true,
      label: "Projeto",
      logo: null,
      name: "Projeto",
      type: "project",
    };
  });

  it("mostra Criar para quem pode salvar público", async () => {
    const wrapper = mountWith(["view-segments"]);
    await flushPromises();
    expect(wrapper.findComponent(SearchableCombobox).props("createLabel")).toBe("Criar público alvo");
  });

  it("esconde Criar sem a permissão no projeto aberto", async () => {
    const wrapper = mountWith(["view-segments"], 2);
    await flushPromises();
    expect(wrapper.findComponent(SearchableCombobox).props("createLabel")).toBe("");
  });
});
