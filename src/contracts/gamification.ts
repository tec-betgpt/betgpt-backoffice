export type GamificationLevel = {
  level: number;
  name: string;
  icon: string | null;
  iconImage: string | null;
  color: string;
  xpRequired: number;
  dailySpins: number;
  pointsMultiplier: number;
  xpMultiplier: number;
};

export type FreespinConfig = {
  gameCode: string;
  gameName: string;
  quantity: number;
  betLevel: number;
  rtp: number;
  expirationDays: number;
  promotionId: string;
  promotionName: string;
  wageringMultiplier: number;
  expiryDays: number;
  contributionPercent: number;
  maxBetPerRound: number;
  replaceActiveBonuses: boolean;
  cupomCode: string;
  depositAmount: number;
  rollover: number;
  extraFields: Record<string, unknown>;
  minCashout?: number;
  expiresInDays?: number;
};

export type BonusConfig = {
  amount: number;
  currency: string;
  programId: string;
  expiryDays: number;
  promotionId: string;
  promotionName: string;
  maxBetPerRound: number;
  wageringMultiplier: number;
  contributionPercent: number;
  replaceActiveBonuses: boolean;
};

export type RewardPayload = {
  xp: number;
  points: number;
  freespin?: FreespinConfig | null;
  outplayBonus?: BonusConfig | null;
  realBalance?: { amount: number } | null;
  coupon?: { code: string } | null;
};

export type LevelScope = {
  visibilityLevels: number[];
  participationLevels: number[];
  visibilityTagIds: number[];
  participationTagIds: number[];
};

export type Pagination = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type Paginated<T> = { data: T[] } & Pagination;

export type WidgetTabKey =
  | "missions"
  | "games"
  | "achievements"
  | "rewards"
  | "store"
  | "raffles"
  | "clans"
  | "tournaments"
  | "ranking";

export type WidgetColors = {
  primary: string;
  secondary: string;
  accent: string;
  success: string;
  warning: string;
  danger: string;
  background: string;
  surface: string;
  card: string;
  border: string;
  text: string;
  textSecondary: string;
  muted: string;
};

export type GamificationSettings = {
  enabled: boolean;
  widgetLanguage: "pt-br" | "en" | "es";
  widgetCurrency: "BRL" | "USD" | "EUR";
  widgetTabs: Record<WidgetTabKey, boolean>;
  widgetTabOrder: WidgetTabKey[];
  widgetTheme: { colors: WidgetColors; profileForm?: unknown };
  widgetWhitelistLeadIds: number[];
  clanSettings: {
    maxClans: number;
    cooldownDays: number;
    revokeOnLeave: boolean;
    ratingWindowDays: number;
    penaltyPointsOnSkip: number;
  };
  scoring: {
    scoringBase: string;
    xpPerDeposit: string;
    xpPerWager: string;
    xpPerRealWon: string;
    xpPerLogin: string;
    pointsPerDeposit: string;
    pointsPerWager: string;
    pointsPerRealWon: string;
    pointsPerLogin: string;
    xpPerMission: string;
    streakBonusMultiplier: string;
  };
  platformProvider?: string;
  platformBaseUrl?: string | null;
  platformToken?: string | null;
  platformBlockRestrictedPlayers?: boolean;
  platformRequireKycApproved?: boolean;
  platformBlockLinkedAccountsCheckin?: boolean;
};

export type GameRef = {
  code: string;
  name: string;
};

export type TagRef = {
  id: number;
  name: string;
};

const DEFAULT_LEVEL_COLOR = "#c0c0c0";

/**
 * Normaliza um nível vindo da API: campos opcionais ganham defaults estáveis
 * para que a UI nunca renderize `undefined`.
 */
export function normalizeLevel(raw: Partial<GamificationLevel>): GamificationLevel {
  return {
    level: raw.level ?? 0,
    name: raw.name ?? "",
    icon: raw.icon ?? null,
    iconImage: raw.iconImage ?? null,
    color: raw.color ?? DEFAULT_LEVEL_COLOR,
    xpRequired: raw.xpRequired ?? 0,
    dailySpins: raw.dailySpins ?? 0,
    pointsMultiplier: raw.pointsMultiplier ?? 1,
    xpMultiplier: raw.xpMultiplier ?? 1,
  };
}

export type GameCode = "baudasorte" | "spin" | "raspadinha" | "wheel" | "copinho" | "multi21";

export type GameType = "prizes" | "spin" | "wheel";

export type GameDefinition = {
  code: GameCode;
  name: string;
  description: string;
  icon: string;
  type: GameType;
};

export type GamePrize = {
  name: string;
  value: number;
  probability: number;
  cupom?: string;
  picture?: string;
  color?: string;
  image?: string | null;
  showName?: boolean;
  imagePosition?: { x: number; y: number };
  imageScale?: { width: number; height: number };
  imageRotation?: number;
  textPosition?: "inicio" | "meio" | "fim";
  bonusConfig?: { wageringMultiplier: number };
  freespinConfig?: {
    game: string;
    gameName: string;
    gameUrl: string;
    quantity: number;
    betLevel: number;
    rtp: string;
    expirationDays: number;
  };
};

export type PrizeConfig = {
  type: "prizes";
  prizes: GamePrize[];
  flowOnlyMode: boolean;
  autoCouponMode: boolean;
  autoBonusMode: boolean;
  autoRealBalanceMode: boolean;
  freespinMode: boolean;
};

export type SpinConfig = Omit<PrizeConfig, "type"> & {
  type: "spin";
  logoUrl: string;
  allpictures: string[];
  logomultiplier: number;
};

export type WheelConfig = {
  type: "wheel";
  main: WheelSettings;
  additional: WheelSettings[];
};

export type WheelSettings = {
  prizes: GamePrize[];
  frameType?: "full" | "segments";
  frameImage?: string;
  arrowPosition?: number;
  segmentRotation?: number;
  buttonColor?: string;
  arrowColor?: string;
  showSegmentOverlay?: boolean;
  showPageBackground?: boolean;
  hideTitle?: boolean;
  backgroundDesktop?: string;
  backgroundMobile?: string;
};

export type AnyGameConfig = PrizeConfig | SpinConfig | WheelConfig;

export type GamesResponse = {
  games: GameDefinition[];
  enabled: GameCode[];
  configs: Partial<Record<GameCode, AnyGameConfig>>;
};
