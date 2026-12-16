import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createPinia, setActivePinia } from "pinia";
import financialImportHistories from "@/services/financialImportHistories";
import { useWorkspaceStore } from "@/stores/workspace";
import FinancialImportHistoriesDialog from "@/components/financial/FinancialImportHistoriesDialog.vue";

const routeMeta = vi.hoisted(() => ({ value: {} as Record<string, unknown> }));

vi.mock("vue-router", () => ({
  useRoute: () => ({ meta: routeMeta.value }),
}));

vi.mock("vue-sonner", () => ({
  toast: Object.assign(vi.fn(), { error: vi.fn() }),
}));

vi.mock("@/services/financialImportHistories", () => ({
  default: {
    template: vi.fn(),
    preview: vi.fn(),
    process: vi.fn(),
  },
}));

const previewMock = vi.mocked(financialImportHistories.preview);

async function selectSheet(): Promise<FormData> {
  const wrapper = mount(FinancialImportHistoriesDialog, { props: { reload: vi.fn() }, attachTo: document.body });

  await wrapper.find("button").trigger("click");
  await flushPromises();

  const input = document.body.querySelector<HTMLInputElement>("#financial-import-file");
  expect(input).not.toBeNull();

  const file = new File(["centro_de_custo"], "importacao.csv", { type: "text/csv" });
  Object.defineProperty(input!, "files", { value: [file] });
  input!.dispatchEvent(new Event("change"));
  await flushPromises();

  expect(previewMock).toHaveBeenCalledTimes(1);
  return previewMock.mock.calls[0][0] as FormData;
}

describe("financial/FinancialImportHistoriesDialog", () => {
  beforeEach(() => {
    setActivePinia(createPinia());
    vi.clearAllMocks();
    previewMock.mockResolvedValue({ headers: [], preview_rows: [] } as any);
    routeMeta.value = {};
    document.body.innerHTML = "";
  });

  it("manda o projeto ativo na prévia", async () => {
    useWorkspaceStore().activeGroupProject = {
      id: "7",
      project_id: "7",
      is_selected: true,
      label: "Projeto",
      logo: null,
      name: "Projeto",
      type: "project",
    };

    const formData = await selectSheet();

    expect(formData.get("project_id")).toBe("7");
    expect(formData.has("is_elevate")).toBe(false);
  });

  it("no financeiro da Elevate manda is_elevate e nenhum projeto", async () => {
    routeMeta.value = { financeScope: "elevate" };

    const formData = await selectSheet();

    expect(formData.get("is_elevate")).toBe("1");
    expect(formData.has("project_id")).toBe(false);
  });
});
