import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), put: vi.fn(), post: vi.fn() },
}));

import api from "@/services/base";
import { games, validateGameConfig } from "./games";

describe("games service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.post).mockReset();
  });

  it("lista jogos, habilitados e configs do projeto", async () => {
    const payload = {
      games: [{ code: "spin", name: "Slot Machine", description: "", icon: "", type: "spin" }],
      enabled: ["spin"],
      configs: {},
    };
    vi.mocked(api.get).mockResolvedValue({ data: payload } as never);

    await expect(games.index("project_207")).resolves.toEqual(payload);
    expect(api.get).toHaveBeenCalledWith("/gamification/games", {
      params: { filter_id: "project_207" },
    });
  });

  it("habilita/desabilita um jogo", async () => {
    await games.setEnabled("spin", "project_207", true);

    expect(api.put).toHaveBeenCalledWith("/gamification/games/spin/status", {
      filter_id: "project_207",
      enabled: true,
    });
  });

  it("salva a configuração do jogo", async () => {
    const config = { type: "prizes" as const, prizes: [], flowOnlyMode: false, autoCouponMode: false, autoBonusMode: true, autoRealBalanceMode: false, freespinMode: false };

    await games.updateConfig("baudasorte", "project_207", config);

    expect(api.put).toHaveBeenCalledWith("/gamification/games/baudasorte/config", {
      filter_id: "project_207",
      config,
    });
  });
});

describe("validateGameConfig", () => {
  const base = {
    type: "prizes" as const,
    flowOnlyMode: false,
    autoCouponMode: false,
    autoBonusMode: true,
    autoRealBalanceMode: false,
    freespinMode: false,
  };

  it("exige ao menos um prêmio", () => {
    expect(validateGameConfig("baudasorte", { ...base, prizes: [] })).toContain(
      "Adicione ao menos um prêmio.",
    );
  });

  it("exige probabilidades somando 100%", () => {
    const errors = validateGameConfig("baudasorte", {
      ...base,
      prizes: [
        { name: "R$5", value: 5, probability: 0.5 },
        { name: "Sem prêmio", value: 0, probability: 0.2 },
      ],
    });

    expect(errors.join(" ")).toContain("probabilidades");
  });

  it("aceita soma dentro da tolerância", () => {
    const errors = validateGameConfig("baudasorte", {
      ...base,
      prizes: [
        { name: "R$5", value: 5, probability: 0.6 },
        { name: "Sem prêmio", value: 0, probability: 0.3999999 },
      ],
    });

    expect(errors).toEqual([]);
  });

  it("valida multiplicador do slot entre 3 e 5", () => {
    const errors = validateGameConfig("spin", {
      ...base,
      type: "spin",
      logoUrl: "https://x/y.png",
      allpictures: [],
      logomultiplier: 7,
      prizes: [{ name: "R$5", value: 5, probability: 1 }],
    } as never);

    expect(errors.join(" ")).toContain("Multiplicador");
  });
});
