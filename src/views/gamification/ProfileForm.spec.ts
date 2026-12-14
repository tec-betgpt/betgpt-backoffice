import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

vi.mock("@/composables/useWorkspaceScope", () => ({
  useWorkspaceScope: () => ({ filterId: computed(() => "project_207") }),
}));

vi.mock("@/composables/useGamificationPermissions", () => ({
  useGamificationPermissions: () => ({
    canAccess: computed(() => true),
    canManage: computed(() => true),
  }),
}));

vi.mock("@/services/gamification/profileForm", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/profileForm")>();
  return {
    ...actual,
    profileForm: { show: vi.fn(), save: vi.fn() },
  };
});

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { profileForm } from "@/services/gamification/profileForm";
import ProfileForm from "./ProfileForm.vue";

const systemField = {
  id: 1001,
  key: "jogo-favorito",
  label: "Qual seu jogo de cassino favorito?",
  type: "select",
  required: true,
  active: true,
  sortOrder: 0,
  rewardEnabled: true,
  rewardXp: 5,
  rewardPoints: 5,
  rewardFreespin: null,
  options: [],
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

describe("ProfileForm page", () => {
  beforeEach(() => {
    vi.mocked(profileForm.show).mockReset().mockResolvedValue({
      enabled: true,
      rewardXp: 0,
      rewardPoints: 0,
      rewardFreeSpins: 0,
      fields: [systemField],
    } as never);
    vi.mocked(profileForm.save).mockReset().mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("renderiza campos do sistema com recompensa", async () => {
    mount(ProfileForm, { attachTo: document.body });
    await flushPromises();

    const systemInput = document.body.querySelector("input[disabled]") as HTMLInputElement;
    expect(systemInput.value).toBe("Qual seu jogo de cassino favorito?");
    expect(bodyText()).toContain("Padrão do sistema");
    expect(bodyText()).toContain("As opções deste campo são preenchidas automaticamente");
  });

  it("adiciona campo customizado e exige rótulo ao salvar", async () => {
    mount(ProfileForm, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="add-field"]') as HTMLElement).click();
    await flushPromises();

    (query('[data-test="save-profile-form"]') as HTMLElement).click();
    await flushPromises();

    expect(bodyText()).toContain("Informe o nome do campo");
    expect(profileForm.save).not.toHaveBeenCalled();
  });

  it("salva o formulário com os campos atuais", async () => {
    mount(ProfileForm, { attachTo: document.body });
    await flushPromises();

    (query('[data-test="save-profile-form"]') as HTMLElement).click();
    await flushPromises();

    expect(profileForm.save).toHaveBeenCalledWith(
      "project_207",
      expect.objectContaining({ enabled: true, fields: [expect.objectContaining({ key: "jogo-favorito" })] }),
    );
  });
});
