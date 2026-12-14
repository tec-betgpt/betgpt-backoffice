import api from "@/services/base";
import type { BonusConfig, FreespinConfig, GameRef, LevelScope, Paginated } from "@/contracts/gamification";

export type TournamentStatus = "draft" | "scheduled" | "active" | "finished" | "cancelled";

export type PrizePlace = {
  from: number;
  to: number;
  xp: number;
  points: number;
  badgeId: number | null;
  freespin?: FreespinConfig | null;
  bonus?: BonusConfig | null;
  realBalance?: { amount: number } | null;
  coupon?: { code: string } | null;
};

export type ClanPrizePlace = PrizePlace & { mode: "fixed" | "split" };

export type ScorePreset = {
  presetId: string;
  params: Record<string, number>;
  modifiers: { capMax: number | null; round: boolean };
  showRules: boolean;
};

export type Tournament = LevelScope & {
  id: number;
  name: string;
  publicName: string | null;
  description: string;
  icon: string;
  image: string | null;
  status: TournamentStatus;
  startsAt: string;
  endsAt: string;
  registrationType: "auto" | "manual";
  allowLateRegistration: boolean;
  rankingType: "players" | "clans";
  minPlayers: number;
  maxPlayers: number;
  scoreEvent: "bet" | "deposit" | "win" | "login" | "minigame_play";
  scoreConditions: GameRef[];
  scoreFormula: string;
  scoreFormulaPreset: ScorePreset;
  scoreAggregation: "sum" | "last" | "max";
  scoreRulesText: string;
  prizePlaces: PrizePlace[];
  clanPrizePlaces: ClanPrizePlace[];
  botEnabled: boolean;
};

export type TournamentResponse = {
  tournaments: Tournament[];
  playerCounts: Record<number, { total: number; scored: number }>;
  levels: Array<{ level: number; name: string; color: string }>;
  availableTags: Array<{ id: number; name: string }>;
  badges: Array<{ id: number; name: string }>;
  provider: string;
  gameCatalog: boolean;
};

export type RankingRow = {
  position: number;
  leadId: number;
  name: string;
  email: string;
  points: number;
  events: number;
  prize: string;
  joinedAt: string | null;
};

const PRESET_RULES: Record<string, (perPoint: number) => string> = {
  per_wager: (perPoint) => `Cada aposta vale 1 ponto a cada R$ ${perPoint} apostado.`,
  per_win: (perPoint) => `Cada ganho vale 1 ponto a cada R$ ${perPoint} ganho.`,
  per_deposit: (perPoint) => `Cada depósito vale 1 ponto a cada R$ ${perPoint} depositado.`,
  count_bets: (perPoint) => `Cada aposta vale ${perPoint} ponto(s).`,
  count_wins: (perPoint) => `Cada vitória vale ${perPoint} ponto(s).`,
  count_deposits: (perPoint) => `Cada depósito vale ${perPoint} ponto(s).`,
};

const AGGREGATION_TEXT: Record<string, string> = {
  sum: "somando todos",
  last: "usando o último",
  max: "usando o maior",
};

export function describeScore(presetId: string, perPoint: number, aggregation: string): string {
  const rule = PRESET_RULES[presetId]?.(perPoint) ?? "Pontuação personalizada.";
  const suffix = AGGREGATION_TEXT[aggregation] ?? AGGREGATION_TEXT.sum;
  return `${rule} (${suffix})`;
}

export const tournaments = {
  async index(filterId: string): Promise<TournamentResponse> {
    const { data } = await api.get<Partial<TournamentResponse>>("/gamification/tournaments", {
      params: { filter_id: filterId },
    });

    return {
      tournaments: data.tournaments ?? [],
      playerCounts: data.playerCounts ?? {},
      levels: data.levels ?? [],
      availableTags: data.availableTags ?? [],
      badges: data.badges ?? [],
      provider: data.provider ?? "",
      gameCatalog: Boolean(data.gameCatalog),
    };
  },

  async store(filterId: string, tournament: Partial<Tournament>): Promise<Tournament> {
    const { data } = await api.post<{ tournament: Tournament }>("/gamification/tournaments", {
      filter_id: filterId,
      ...tournament,
    });
    return data.tournament;
  },

  async update(filterId: string, id: number, tournament: Partial<Tournament>): Promise<Tournament> {
    const { data } = await api.put<{ tournament: Tournament }>(`/gamification/tournaments/${id}`, {
      filter_id: filterId,
      ...tournament,
    });
    return data.tournament;
  },

  async duplicate(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/tournaments/${id}/duplicate`, { filter_id: filterId });
  },

  async destroy(id: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/tournaments/${id}`, { params: { filter_id: filterId } });
  },

  async close(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/tournaments/${id}/close`, { filter_id: filterId });
  },

  async ranking(
    id: number,
    filterId: string,
    params: { page?: number; search?: string } = {},
  ): Promise<Paginated<RankingRow>> {
    const { data } = await api.get<Paginated<RankingRow>>(
      `/gamification/tournaments/${id}/ranking`,
      { params: { filter_id: filterId, ...params } },
    );
    return data;
  },

  async winners(id: number, filterId: string): Promise<RankingRow[]> {
    const { data } = await api.get<{ winners?: RankingRow[] }>(
      `/gamification/tournaments/${id}/winners`,
      { params: { filter_id: filterId } },
    );
    return data.winners ?? [];
  },
};

export function emptyTournament(): Partial<Tournament> {
  return {
    name: "",
    publicName: "",
    description: "",
    icon: "🏆",
    image: null,
    status: "draft",
    startsAt: "",
    endsAt: "",
    registrationType: "auto",
    allowLateRegistration: true,
    rankingType: "players",
    minPlayers: 0,
    maxPlayers: 0,
    scoreEvent: "bet",
    scoreConditions: [],
    scoreFormula: "wager / 10",
    scoreFormulaPreset: {
      presetId: "per_wager",
      params: { perPoint: 10 },
      modifiers: { capMax: null, round: false },
      showRules: true,
    },
    scoreAggregation: "sum",
    scoreRulesText: "",
    prizePlaces: [{ from: 1, to: 1, xp: 0, points: 100, badgeId: null }],
    clanPrizePlaces: [],
    botEnabled: false,
    visibilityLevels: [],
    participationLevels: [],
    visibilityTagIds: [],
    participationTagIds: [],
  };
}

export default tournaments;
