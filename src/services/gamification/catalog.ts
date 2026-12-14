import api from "@/services/base";
import type { GameRef } from "@/contracts/gamification";

export type GameCatalog = {
  games: GameRef[];
  providers: GameRef[];
};

export type TeamOption = { id: number; name: string };

export const catalog = {
  /** Catálogo de jogos/provedores do projeto, usado em filtros e recompensas. */
  async games(filterId: string): Promise<GameCatalog> {
    const { data } = await api.get<Partial<GameCatalog>>("/gamification/catalog/games", {
      params: { filter_id: filterId },
    });

    return { games: data.games ?? [], providers: data.providers ?? [] };
  },

  /** Times disponíveis para o formulário de perfil. */
  async teams(filterId: string): Promise<TeamOption[]> {
    const { data } = await api.get<{ teams?: TeamOption[] }>("/gamification/catalog/teams", {
      params: { filter_id: filterId },
    });

    return data.teams ?? [];
  },
};
