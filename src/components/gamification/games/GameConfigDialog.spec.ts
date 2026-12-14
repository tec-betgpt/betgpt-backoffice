import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/gamification/games", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/games")>();
  return {
    ...actual,
    games: { show: vi.fn(), updateConfig: vi.fn(), importConfig: vi.fn() },
  };
});

vi.mock("@/services/gamification/catalog", () => ({
  catalog: { games: vi.fn().mockResolvedValue({ games: [], providers: [] }) },
}));

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

import { games } from "@/services/gamification/games";
import GameConfigDialog from "./GameConfigDialog.vue";
import JsonIoButtons from "@/components/gamification/shared/JsonIoButtons.vue";

const game = {
  code: "baudasorte" as const,
  name: "Baú da Sorte",
  description: "Escolha um baú",
  icon: "https://x/b.png",
  type: "prizes" as const,
};

const validConfig = {
  type: "prizes" as const,
  flowOnlyMode: false,
  autoCouponMode: false,
  autoBonusMode: true,
  autoRealBalanceMode: false,
  freespinMode: false,
  prizes: [{ name: "R$5", value: 5, probability: 1 }],
};

const bodyText = () => document.body.textContent ?? "";
const query = (selector: string) => document.body.querySelector(selector) as HTMLElement | null;

const mountDialog = (config = validConfig) =>
  mount(GameConfigDialog, {
    attachTo: document.body,
    props: { open: true, game, projectId: "project_207", config },
  });

describe("GameConfigDialog", () => {
  beforeEach(() => {
    vi.mocked(games.updateConfig).mockReset();
    vi.mocked(games.updateConfig).mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("mostra o titulo com o nome do jogo", async () => {
    mountDialog();
    await flushPromises();

    expect(bodyText()).toContain("Configurar Baú da Sorte");
    expect(bodyText()).toContain("Adicionar Prêmio");
  });

  it("bloqueia salvar quando as probabilidades nao somam 100%", async () => {
    mountDialog({
      ...validConfig,
      prizes: [
        { name: "R$5", value: 5, probability: 0.5 },
        { name: "Sem premio", value: 0, probability: 0.2 },
      ],
    });
    await flushPromises();

    query('[data-test="save-config"]')!.click();
    await flushPromises();

    expect(games.updateConfig).not.toHaveBeenCalled();
    expect(bodyText()).toContain("soma das probabilidades");
  });

  it("salva e emite a configuracao", async () => {
    const wrapper = mountDialog();
    await flushPromises();

    query('[data-test="save-config"]')!.click();
    await flushPromises();

    expect(games.updateConfig).toHaveBeenCalledWith("baudasorte", "project_207", validConfig);
    expect(wrapper.emitted("saved")?.[0]?.[0]).toMatchObject({ type: "prizes" });
  });
});

describe("GameConfigDialog — importar JSON", () => {
  beforeEach(() => {
    vi.mocked(games.updateConfig).mockReset();
    vi.mocked(games.updateConfig).mockResolvedValue();
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("recusa arquivo com configuração inválida", async () => {
    const wrapper = mountDialog();
    await flushPromises();

    const file = new File(
      [JSON.stringify({ ...validConfig, prizes: [] })],
      "config.json",
      { type: "application/json" },
    );

    wrapper.findComponent(JsonIoButtons).vm.$emit("import", file);
    await vi.waitFor(() => expect(bodyText()).toContain("Configuração inválida"));
    expect(games.updateConfig).not.toHaveBeenCalled();
  });
});
