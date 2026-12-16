import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { computed } from "vue";

vi.mock("@/composables/useWorkspaceScope", () => ({
  useWorkspaceScope: () => ({ filterId: computed(() => "project_207"), projectId: computed(() => 207) }),
}));

vi.mock("@/composables/useGamificationPermissions", () => ({
  useGamificationPermissions: () => ({
    canAccess: computed(() => true),
    canManage: computed(() => true),
  }),
}));

vi.mock("@/services/gamification/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/services/gamification/settings")>();
  return {
    ...actual,
    settings: {
      ...actual.settings,
      show: vi.fn(),
      save: vi.fn(),
      saveScoring: vi.fn(),
      saveWhitelist: vi.fn(),
      reset: vi.fn(),
    },
  };
});

vi.mock("@/services/gamification/clans", () => ({
  clans: { searchLeads: vi.fn().mockResolvedValue([]) },
}));

vi.mock("vue-sonner", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));

vi.mock("@/services/gamificationTracker", () => ({
  default: {
    show: vi.fn().mockResolvedValue({
      tracker: {
        public_key: "el_demo_key",
        is_active: true,
        allowed_domains: ["cliente.com"],
        identify_source: { storage: "localStorage", key: "player_id", path: null, jwt: null },
        consent_config: { mode: "none" },
        snippet: "<script>(function(w,d,u,n){...})(window,document,'http://localhost/t/e.js','elevate');elevate('init','el_demo_key');</script>",
        created_at: "2026-12-16T10:00:00Z",
      },
      status: "active",
      last_seen_at: "2026-12-16T12:00:00Z",
    }),
    activate: vi.fn(),
    updateSettings: vi.fn(),
    rotateKey: vi.fn(),
  },
}));

import { settings } from "@/services/gamification/settings";
import Settings from "./Settings.vue";

const bodyText = () => document.body.textContent ?? "";

describe("Settings page", () => {
  beforeEach(() => {
    vi.mocked(settings.show).mockReset().mockResolvedValue({
      config: {
        enabled: true,
        widgetLanguage: "pt-br",
        widgetCurrency: "BRL",
        widgetTabs: { missions: true, games: false, achievements: true, rewards: true, store: true, raffles: true, clans: true, tournaments: true, ranking: true },
        widgetTabOrder: ["missions", "games", "achievements", "rewards", "store", "raffles", "clans", "tournaments", "ranking"],
        widgetTheme: { colors: { primary: "#f5c842", secondary: "#b8860b", accent: "#fde68a", success: "#84cc16", warning: "#f59e0b", danger: "#ef4444", background: "#0a0a0a", surface: "#141414", card: "#1f1c12", border: "rgba(245,200,66,0.15)", text: "#faf9f5", textSecondary: "#d4c9a0", muted: "#8a8266" } },
        widgetWhitelistLeadIds: [],
        clanSettings: { maxClans: 20, cooldownDays: 7, revokeOnLeave: true, ratingWindowDays: 30, penaltyPointsOnSkip: 5 },
        scoring: {
          scoringBase: "1",
          xpPerDeposit: "10",
          xpPerWager: "1",
          xpPerRealWon: "2",
          xpPerLogin: "25",
          pointsPerDeposit: "1",
          pointsPerWager: "1",
          pointsPerRealWon: "1",
          pointsPerLogin: "25",
          xpPerMission: "50",
          streakBonusMultiplier: "1.50",
        },
      },
      levels: [
        { level: 1, name: "Bronze", icon: "🥉", iconImage: null, color: "#cd7f32", xpRequired: 0, dailySpins: 3, pointsMultiplier: 1, xpMultiplier: 1 },
      ],
      provider: "itech",
      supports: { freespin: true, bonus: true, realBalance: true, coupon: true },
      hasApiConfigured: true,
    } as never);
  });

  afterEach(() => {
    document.body.innerHTML = "";
  });

  it("mostra status, idioma, moeda e resumo de XP/pontos", async () => {
    mount(Settings, { attachTo: document.body, global: { stubs: { RouterLink: true } } });
    await flushPromises();

    expect(bodyText()).toContain("Status do Sistema");
    expect(bodyText()).toContain("Português");
    expect(bodyText()).toContain("Real");
    expect(bodyText()).toContain("+10 XP");
    expect(bodyText()).toContain("Bronze");
  });

  it("preserva os limites existentes ao editar as regras", async () => {
    const base = {
      config: {
        enabled: true,
        widgetLanguage: "pt-br",
        widgetCurrency: "BRL",
        widgetTabs: { missions: true, games: true, achievements: true, rewards: true, store: true, raffles: true, clans: true, tournaments: true, ranking: true },
        widgetTabOrder: ["missions", "games", "achievements", "rewards", "store", "raffles", "clans", "tournaments", "ranking"],
        widgetTheme: { colors: { primary: "#f5c842", secondary: "#b8860b", accent: "#fde68a", success: "#84cc16", warning: "#f59e0b", danger: "#ef4444", background: "#0a0a0a", surface: "#141414", card: "#1f1c12", border: "rgba(245,200,66,0.15)", text: "#faf9f5", textSecondary: "#d4c9a0", muted: "#8a8266" } },
        widgetWhitelistLeadIds: [],
        clanSettings: { maxClans: 20, cooldownDays: 7, revokeOnLeave: true, ratingWindowDays: 30, penaltyPointsOnSkip: 5 },
        scoring: {
          scoringBase: "1", xpPerDeposit: "10", xpPerWager: "1", xpPerRealWon: "2", xpPerLogin: "25",
          pointsPerDeposit: "1", pointsPerWager: "1", pointsPerRealWon: "1", pointsPerLogin: "25",
          xpPerMission: "50", streakBonusMultiplier: "1.50",
        },
        dailyPointCaps: { games: { mines: 1000 }, providers: {} },
      },
      levels: [],
      provider: "itech",
      supports: { freespin: true, bonus: true, realBalance: true, coupon: true },
      hasApiConfigured: true,
    };

    vi.mocked(settings.show).mockResolvedValue(base as never);
    vi.mocked(settings.saveScoring).mockReset().mockResolvedValue();

    mount(Settings, { attachTo: document.body, global: { stubs: { RouterLink: true } } });
    await flushPromises();

    (document.body.querySelector('[data-test="edit-scoring"]') as HTMLElement).click();
    await vi.waitFor(() => {
      expect(document.body.querySelector('[data-test="save-scoring"]')).toBeTruthy();
    });
    (document.body.querySelector('[data-test="save-scoring"]') as HTMLElement).click();
    await flushPromises();

    expect(vi.mocked(settings.saveScoring).mock.calls[0][1].dailyPointCaps).toEqual({
      games: { mines: 1000 },
      providers: {},
    });
  });

  it("mantém abas ausentes na ordem ao reordenar", async () => {
    const base = {
      config: {
        enabled: true,
        widgetLanguage: "pt-br",
        widgetCurrency: "BRL",
        widgetTabs: { missions: true, games: true, achievements: true, rewards: true, store: true, raffles: true, clans: true, tournaments: true, ranking: true },
        widgetTabOrder: ["missions"],
        widgetTheme: { colors: { primary: "#f5c842", secondary: "#b8860b", accent: "#fde68a", success: "#84cc16", warning: "#f59e0b", danger: "#ef4444", background: "#0a0a0a", surface: "#141414", card: "#1f1c12", border: "rgba(245,200,66,0.15)", text: "#faf9f5", textSecondary: "#d4c9a0", muted: "#8a8266" } },
        widgetWhitelistLeadIds: [],
        clanSettings: { maxClans: 20, cooldownDays: 7, revokeOnLeave: true, ratingWindowDays: 30, penaltyPointsOnSkip: 5 },
        scoring: {
          scoringBase: "1", xpPerDeposit: "10", xpPerWager: "1", xpPerRealWon: "2", xpPerLogin: "25",
          pointsPerDeposit: "1", pointsPerWager: "1", pointsPerRealWon: "1", pointsPerLogin: "25",
          xpPerMission: "50", streakBonusMultiplier: "1.50",
        },
      },
      levels: [],
      provider: "itech",
      supports: { freespin: true, bonus: true, realBalance: true, coupon: true },
      hasApiConfigured: true,
    };

    vi.mocked(settings.show).mockResolvedValue(base as never);

    mount(Settings, { attachTo: document.body, global: { stubs: { RouterLink: true } } });
    await flushPromises();

    expect(bodyText()).toContain("Ranking");
    expect(bodyText()).toContain("Loja");
  });

  it("mostra tema atual do widget", async () => {
    mount(Settings, { attachTo: document.body, global: { stubs: { RouterLink: true } } });
    await flushPromises();

    expect(bodyText()).toContain("Aparência do Widget");
    expect(bodyText()).toContain("Ouro & Preto");
  });

  it("abre o reset e exige digitar RESETAR", async () => {
    mount(Settings, {
      attachTo: document.body,
      global: { stubs: { RouterLink: true } },
    });
    await flushPromises();

    (document.body.querySelector('[data-test="open-reset"]') as HTMLElement).click();

    await vi.waitFor(() => {
      expect(document.body.querySelector('[data-test="confirm-reset"]')).toBeTruthy();
    });

    const confirm = document.body.querySelector('[data-test="confirm-reset"]') as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);

    const input = document.body.querySelector('[data-test="reset-input"]') as HTMLInputElement;
    input.value = "RESETAR";
    input.dispatchEvent(new Event("input"));
    await flushPromises();

    expect((document.body.querySelector('[data-test="confirm-reset"]') as HTMLButtonElement).disabled).toBe(false);
  });
});
