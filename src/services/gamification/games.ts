import api from "@/services/base";
import type {
  AnyGameConfig,
  GameCode,
  GamePrize,
  GamesResponse,
  PrizeConfig,
} from "@/contracts/gamification";

const PROBABILITY_TOLERANCE = 0.0001;

function prizesOf(config: AnyGameConfig): GamePrize[] {
  if (config.type === "wheel") return config.main?.prizes ?? [];
  return config.prizes ?? [];
}

function probabilitySum(prizes: GamePrize[]): number {
  return prizes.reduce((total, prize) => total + (Number(prize.probability) || 0), 0);
}

/**
 * Valida uma configuração de jogo antes de salvar/importar. Devolve a lista de
 * mensagens de erro em pt-BR (vazia quando está tudo certo).
 */
export function validateGameConfig(code: GameCode, config: AnyGameConfig): string[] {
  const errors: string[] = [];
  const prizes = prizesOf(config);

  if (!prizes.length) {
    errors.push("Adicione ao menos um prêmio.");
    return errors;
  }

  const sum = probabilitySum(prizes);
  if (Math.abs(sum - 1) > PROBABILITY_TOLERANCE) {
    errors.push(
      `A soma das probabilidades deve ser 100% (atual: ${(sum * 100).toFixed(1)}%).`,
    );
  }

  if (prizes.some((prize) => !prize.name?.trim())) {
    errors.push("Todo prêmio precisa de um nome.");
  }

  const hasDelivery =
    config.type === "wheel" ||
    config.flowOnlyMode ||
    config.autoCouponMode ||
    config.autoBonusMode ||
    config.autoRealBalanceMode ||
    config.freespinMode;

  if (!hasDelivery && prizes.some((prize) => Number(prize.value) > 0)) {
    errors.push("Escolha ao menos uma forma de entregar os prêmios com valor maior que zero.");
  }

  if (config.type === "spin") {
    const multiplier = Number(config.logomultiplier);
    if (!Number.isFinite(multiplier) || multiplier < 3 || multiplier > 5) {
      errors.push("Multiplicador de vitória do slot deve ficar entre 3 e 5.");
    }
  }

  if (config.type === "wheel") {
    const segments = config.main?.prizes?.length ?? 0;
    if (segments < 2 || segments > 24) {
      errors.push("A roleta precisa ter entre 2 e 24 segmentos.");
    }
  }

  return errors;
}

export const games = {
  async index(filterId: string): Promise<GamesResponse> {
    const { data } = await api.get<GamesResponse>("/gamification/games", {
      params: { filter_id: filterId },
    });

    return {
      games: data.games ?? [],
      enabled: data.enabled ?? [],
      configs: data.configs ?? {},
    };
  },

  async show(code: GameCode, filterId: string): Promise<AnyGameConfig> {
    const { data } = await api.get<{ config: AnyGameConfig }>(`/gamification/games/${code}`, {
      params: { filter_id: filterId },
    });

    return data.config;
  },

  async setEnabled(code: GameCode, filterId: string, enabled: boolean): Promise<void> {
    await api.put(`/gamification/games/${code}/status`, { filter_id: filterId, enabled });
  },

  async updateConfig(
    code: GameCode,
    filterId: string,
    config: AnyGameConfig,
  ): Promise<void> {
    await api.put(`/gamification/games/${code}/config`, { filter_id: filterId, config });
  },

  async importConfig(
    code: GameCode,
    filterId: string,
    config: AnyGameConfig,
  ): Promise<void> {
    await api.post(`/gamification/games/${code}/config/import`, {
      filter_id: filterId,
      config,
    });
  },
};

export function emptyPrizeConfig(): PrizeConfig {
  return {
    type: "prizes",
    prizes: [{ name: "", value: 0, probability: 1 }],
    flowOnlyMode: false,
    autoCouponMode: false,
    autoBonusMode: true,
    autoRealBalanceMode: false,
    freespinMode: false,
  };
}

export default games;
