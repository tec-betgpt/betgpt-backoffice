import api from "@/services/base";
import type { BonusConfig, FreespinConfig, Paginated, RewardPayload } from "@/contracts/gamification";

export type CheckinStatus = "draft" | "active" | "paused" | "archived";

export type CheckinDay = {
  label: string;
  icon: string;
  iconType: "svg" | "image";
  image: string;
  highlight: boolean;
  rewards: RewardPayload & {
    freespin?: FreespinConfig | null;
    outplayBonus?: BonusConfig | null;
  };
};

export type CheckinTheme = {
  cabinetColor: string;
  accentColor: string;
  cellColor: string;
  claimedColor: string;
  todayColor: string;
  titleColor: string;
  textColor: string;
  buttonColorStart: string;
  buttonColorEnd: string;
  buttonTextColor: string;
  overlayColor: string;
  missedColor: string;
  fontFamily: string;
  logoUrl: string;
  confetti: boolean;
};

export type Checkin = {
  id: number;
  name: string;
  title: string;
  description: string;
  status: CheckinStatus;
  priority: number;
  missRule: "mark" | "reset";
  onComplete: "restart" | "end";
  days: CheckinDay[];
  theme: CheckinTheme;
  autoOpen: boolean;
  autoOpenFrequency: "session" | "daily" | "always";
  autoOpenDelay: number;
  visibilityLevels: number[];
  visibilityTagIds: number[];
  excludedTagIds: number[];
  startsAt: string | null;
  endsAt: string | null;
};

export type CheckinStats = { participants: number; claimsToday: number; totalClaims: number };

export type CheckinResponse = {
  checkins: Checkin[];
  stats: Record<number, CheckinStats>;
  levels: Array<{ level: number; name: string; color: string }>;
  availableTags: Array<{ id: number; name: string }>;
  widgetColors: { primary: string; accent: string };
  schedule: Record<string, unknown>;
};

export type CheckinClaim = {
  leadId: number;
  leadName: string;
  day: number;
  claimedAt: string;
  rewards: string;
};

const DAY_ICONS = [
  "coins",
  "star",
  "zap",
  "gem",
  "trophy",
  "gift",
  "crown",
  "fire",
  "sparkles",
  "clover",
  "dice",
  "heart",
  "rocket",
  "medal",
  "target",
  "calendar",
  "candy",
  "coin-stack",
  "ticket",
  "balloon",
];

export { DAY_ICONS };

export const CHECKIN_THEMES: Record<string, CheckinTheme> = {
  default: {
    cabinetColor: "#141824",
    accentColor: "#f4b740",
    cellColor: "#1f2433",
    claimedColor: "#3ecf8e",
    todayColor: "#f4b740",
    titleColor: "#ffffff",
    textColor: "#e9edf5",
    buttonColorStart: "#ffd36b",
    buttonColorEnd: "#f2a91e",
    buttonTextColor: "#2b1a00",
    overlayColor: "#04060b",
    missedColor: "#ef4444",
    fontFamily: "system",
    logoUrl: "",
    confetti: true,
  },
  royal: {
    cabinetColor: "#1e1235",
    accentColor: "#a78bfa",
    cellColor: "#2a1b4d",
    claimedColor: "#3ecf8e",
    todayColor: "#a78bfa",
    titleColor: "#f5f3ff",
    textColor: "#ede9fe",
    buttonColorStart: "#c4b5fd",
    buttonColorEnd: "#7c3aed",
    buttonTextColor: "#ffffff",
    overlayColor: "#0b0616",
    missedColor: "#ef4444",
    fontFamily: "system",
    logoUrl: "",
    confetti: true,
  },
  emerald: {
    cabinetColor: "#062d24",
    accentColor: "#34d399",
    cellColor: "#0b3d31",
    claimedColor: "#a3e635",
    todayColor: "#34d399",
    titleColor: "#ecfdf5",
    textColor: "#d1fae5",
    buttonColorStart: "#6ee7b7",
    buttonColorEnd: "#059669",
    buttonTextColor: "#022c22",
    overlayColor: "#02120e",
    missedColor: "#ef4444",
    fontFamily: "system",
    logoUrl: "",
    confetti: true,
  },
  sunset: {
    cabinetColor: "#3b1108",
    accentColor: "#fb923c",
    cellColor: "#4c170b",
    claimedColor: "#facc15",
    todayColor: "#fb923c",
    titleColor: "#fff7ed",
    textColor: "#ffedd5",
    buttonColorStart: "#fdba74",
    buttonColorEnd: "#ea580c",
    buttonTextColor: "#2b0a02",
    overlayColor: "#160602",
    missedColor: "#ef4444",
    fontFamily: "system",
    logoUrl: "",
    confetti: true,
  },
  gold: {
    cabinetColor: "#0a0a0a",
    accentColor: "#f5c842",
    cellColor: "#1f1c12",
    claimedColor: "#84cc16",
    todayColor: "#f5c842",
    titleColor: "#faf9f5",
    textColor: "#d4c9a0",
    buttonColorStart: "#fde68a",
    buttonColorEnd: "#b8860b",
    buttonTextColor: "#1f1c12",
    overlayColor: "#000000",
    missedColor: "#ef4444",
    fontFamily: "system",
    logoUrl: "",
    confetti: true,
  },
  ocean: {
    cabinetColor: "#014b76",
    accentColor: "#38bdf8",
    cellColor: "#143047",
    claimedColor: "#3ecf8e",
    todayColor: "#2dd4bf",
    titleColor: "#7dd3fc",
    textColor: "#f0f9ff",
    buttonColorStart: "#7dd3fc",
    buttonColorEnd: "#0ea5e9",
    buttonTextColor: "#082f49",
    overlayColor: "#111c36",
    missedColor: "#ef4444",
    fontFamily: "system",
    logoUrl: "",
    confetti: true,
  },
  neon: {
    cabinetColor: "#2a0a2e",
    accentColor: "#f472b6",
    cellColor: "#3d0f43",
    claimedColor: "#22d3ee",
    todayColor: "#f472b6",
    titleColor: "#fdf2f8",
    textColor: "#fce7f3",
    buttonColorStart: "#f9a8d4",
    buttonColorEnd: "#db2777",
    buttonTextColor: "#ffffff",
    overlayColor: "#150417",
    missedColor: "#ef4444",
    fontFamily: "system",
    logoUrl: "",
    confetti: true,
  },
};

export function emptyCheckin(): Partial<Checkin> {
  return {
    name: "",
    title: "Check-in diário",
    description: "",
    status: "draft",
    priority: 0,
    missRule: "mark",
    onComplete: "restart",
    days: [
      { label: "", icon: "coins", iconType: "svg", image: "", highlight: false, rewards: { xp: 0, points: 10 } },
    ],
    theme: { ...CHECKIN_THEMES.default },
    autoOpen: true,
    autoOpenFrequency: "session",
    autoOpenDelay: 2,
    visibilityLevels: [],
    visibilityTagIds: [],
    excludedTagIds: [],
    startsAt: null,
    endsAt: null,
  };
}

export const checkin = {
  async index(filterId: string): Promise<CheckinResponse> {
    const { data } = await api.get<Partial<CheckinResponse>>("/gamification/checkins", {
      params: { filter_id: filterId },
    });

    return {
      checkins: data.checkins ?? [],
      stats: data.stats ?? {},
      levels: data.levels ?? [],
      availableTags: data.availableTags ?? [],
      widgetColors: data.widgetColors ?? { primary: "#f5c842", accent: "#fde68a" },
      schedule: data.schedule ?? {},
    };
  },

  async store(filterId: string, payload: Partial<Checkin>): Promise<Checkin> {
    const { data } = await api.post<{ checkin: Checkin }>("/gamification/checkins", {
      filter_id: filterId,
      ...payload,
    });
    return data.checkin;
  },

  async update(filterId: string, id: number, payload: Partial<Checkin>): Promise<Checkin> {
    const { data } = await api.put<{ checkin: Checkin }>(`/gamification/checkins/${id}`, {
      filter_id: filterId,
      ...payload,
    });
    return data.checkin;
  },

  async setStatus(id: number, filterId: string, status: CheckinStatus): Promise<void> {
    await api.patch(`/gamification/checkins/${id}/status`, { filter_id: filterId, status });
  },

  async duplicate(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/checkins/${id}/duplicate`, { filter_id: filterId });
  },

  async destroy(id: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/checkins/${id}`, { params: { filter_id: filterId } });
  },

  async claims(
    id: number,
    filterId: string,
    params: { page?: number; search?: string; date?: string } = {},
  ): Promise<Paginated<CheckinClaim>> {
    const { data } = await api.get<Paginated<CheckinClaim>>(`/gamification/checkins/${id}/claims`, {
      params: { filter_id: filterId, ...params },
    });
    return data;
  },
};

export default checkin;
