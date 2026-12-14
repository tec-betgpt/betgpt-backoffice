import api from "@/services/base";
import type { LevelScope, Paginated } from "@/contracts/gamification";

export type RaffleStatus = "draft" | "active" | "paused" | "finished" | "cancelled" | "drawn";

export type RafflePrizeType = "physical" | "pix" | "bonus" | "real_balance" | "coupon" | "other";

export type Raffle = LevelScope & {
  id: number;
  name: string;
  description: string;
  icon: string;
  image: string | null;
  ticketPrice: number;
  totalTickets: number;
  ticketsSold: number;
  maxTicketsPerUser: number;
  minTicketsToStart: number;
  prizeName: string;
  prizeDescription: string;
  prizeType: RafflePrizeType;
  prizeImage: string | null;
  prizeValue: number;
  prizeConfig: Record<string, unknown>;
  status: RaffleStatus;
  startsAt: string;
  endsAt: string;
  drawAt: string;
  drawMethod: "internal" | "federal" | "manual";
  guaranteeWinner: boolean;
  tiebreakRule: string;
  federalDrawNumber: string | null;
  workflowOnly: boolean;
  winner: { leadId: number; name: string; ticketNumber: number; phone: string; email: string } | null;
};

export type RaffleTicket = {
  leadId: number;
  leadName: string;
  ticketNumber: number;
  quantity: number;
  purchasedAt: string;
};

export type RafflesResponse = {
  raffles: Raffle[];
  levels: Array<{ level: number; name: string; color: string }>;
  availableTags: Array<{ id: number; name: string }>;
};

export const RAFFLE_STATUS: Record<RaffleStatus, string> = {
  draft: "Rascunho",
  active: "Ativa",
  paused: "Pausada",
  finished: "Encerrada",
  cancelled: "Cancelada",
  drawn: "Sorteada",
};

export const RAFFLE_METHOD: Record<Raffle["drawMethod"], string> = {
  internal: "Sorteio Interno",
  federal: "Loteria Federal",
  manual: "Manual",
};

export const raffles = {
  async index(filterId: string): Promise<RafflesResponse> {
    const { data } = await api.get<Partial<RafflesResponse>>("/gamification/raffles", {
      params: { filter_id: filterId },
    });

    return {
      raffles: data.raffles ?? [],
      levels: data.levels ?? [],
      availableTags: data.availableTags ?? [],
    };
  },

  async store(filterId: string, raffle: Partial<Raffle>): Promise<Raffle> {
    const { data } = await api.post<{ raffle: Raffle }>("/gamification/raffles", {
      filter_id: filterId,
      ...raffle,
    });
    return data.raffle;
  },

  async update(filterId: string, id: number, raffle: Partial<Raffle>): Promise<Raffle> {
    const { data } = await api.put<{ raffle: Raffle }>(`/gamification/raffles/${id}`, {
      filter_id: filterId,
      ...raffle,
    });
    return data.raffle;
  },

  async draw(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/raffles/${id}/draw`, { filter_id: filterId });
  },

  async setStatus(id: number, filterId: string, status: RaffleStatus, reason?: string): Promise<void> {
    await api.patch(`/gamification/raffles/${id}/status`, {
      filter_id: filterId,
      status,
      ...(reason ? { reason } : {}),
    });
  },

  async duplicate(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/raffles/${id}/duplicate`, { filter_id: filterId });
  },

  async destroy(id: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/raffles/${id}`, { params: { filter_id: filterId } });
  },

  async tickets(
    id: number,
    filterId: string,
    params: { page?: number; search?: string } = {},
  ): Promise<Paginated<RaffleTicket>> {
    const { data } = await api.get<Paginated<RaffleTicket>>(`/gamification/raffles/${id}/tickets`, {
      params: { filter_id: filterId, ...params },
    });
    return data;
  },
};

export function emptyRaffle(): Partial<Raffle> {
  return {
    name: "",
    description: "",
    icon: "🎟️",
    image: null,
    ticketPrice: 100,
    totalTickets: 100,
    ticketsSold: 0,
    maxTicketsPerUser: 10,
    minTicketsToStart: 10,
    prizeName: "",
    prizeDescription: "",
    prizeType: "physical",
    prizeImage: null,
    prizeValue: 0,
    prizeConfig: {},
    status: "draft",
    startsAt: "",
    endsAt: "",
    drawAt: "",
    drawMethod: "internal",
    guaranteeWinner: false,
    tiebreakRule: "anterior",
    federalDrawNumber: null,
    workflowOnly: false,
    visibilityLevels: [],
    participationLevels: [],
    visibilityTagIds: [],
    participationTagIds: [],
  };
}

export default raffles;
