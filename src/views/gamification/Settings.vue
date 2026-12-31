<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Trash2, Users } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ColorField from "@/components/gamification/shared/ColorField.vue";
import GamificationSetupCard from "@/components/gamification/settings/GamificationSetupCard.vue";
import { WIDGET_THEMES, themeNameOf } from "@/components/gamification/shared/widgetThemes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  settings as settingsService,
  type GamificationSettingsPayload,
  type ScoringPayload,
} from "@/services/gamification/settings";
import { clans } from "@/services/gamification/clans";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";
import type { GamificationLevel, WidgetColors, WidgetTabKey } from "@/contracts/gamification";

const { filterId, projectId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const TAB_LABEL: Record<WidgetTabKey, string> = {
  missions: "Missões",
  games: "Jogos",
  achievements: "Conquistas",
  rewards: "Prêmios",
  store: "Loja",
  raffles: "Rifas",
  clans: "Clãs",
  tournaments: "Torneios",
  ranking: "Ranking",
};

const MODULES = [
  { label: "Níveis", description: "Benefícios por tier", to: "gamification.levels" },
  { label: "Missões", description: "Desafios", to: "gamification.missions" },
  { label: "Conquistas", description: "Badges", to: "gamification.achievements" },
  { label: "Loja", description: "Recompensas", to: "gamification.shop" },
  { label: "Rifas", description: "Sorteios", to: "gamification.raffles" },
  { label: "Torneios", description: "Competições", to: "gamification.tournaments" },
  { label: "Check-in diário", description: "Prêmio por dia seguido", to: "gamification.checkin" },
  { label: "Clãs", description: "Equipes de jogadores", to: "gamification.clans" },
  { label: "Estatísticas", description: "Relatórios", to: "gamification.stats" },
  { label: "Abas do Widget", description: "Abas personalizadas", to: "gamification.tabs" },
  { label: "Formulário de Perfil", description: "Perguntas do widget", to: "gamification.profile-form" },
];

const loading = ref(true);
const error = ref("");
const payload = ref<GamificationSettingsPayload | null>(null);
const levels = ref<GamificationLevel[]>([]);

const themeOpen = ref(false);
const themeColors = ref<WidgetColors | null>(null);

const scoringOpen = ref(false);
const scoring = ref<ScoringPayload | null>(null);

const whitelistOpen = ref(false);
const whitelist = ref<number[]>([]);
const leadSearch = ref("");
const leadResults = ref<Array<{ id: number; name: string; email: string }>>([]);

const resetOpen = ref(false);
const resetConfirm = ref("");
const resetting = ref(false);

const platformForm = reactive({
  provider: "manual",
  baseUrl: "",
  token: "",
  blockRestrictedPlayers: false,
  requireKycApproved: false,
  blockLinkedAccountsCheckin: true,
});
const savingPlatform = ref(false);
const platformOptions = computed(() => {
  const base = ["manual", "itech"];
  const current = platformForm.provider;
  return current && !base.includes(current) ? [...base, current] : base;
});

const hasWorkspace = computed(() => Boolean(filterId.value));
const config = computed(() => payload.value?.config);

const ALL_TAB_KEYS = Object.keys(TAB_LABEL) as WidgetTabKey[];

const tabsOrder = computed<WidgetTabKey[]>(() => {
  const order = (config.value?.widgetTabOrder ?? []).filter((key) => key in TAB_LABEL);
  const missing = ALL_TAB_KEYS.filter((key) => !order.includes(key));
  return [...order, ...missing];
});

const currentThemeName = computed(() => {
  const name = themeNameOf(config.value?.widgetTheme?.colors);
  const labels: Record<string, string> = {
    default: "Padrão",
    royal: "Roxo Real",
    emerald: "Esmeralda",
    sunset: "Pôr do Sol",
    gold: "Ouro & Preto",
    ocean: "Oceano",
    neon: "Rosa Neon",
    light: "Claro",
    custom: "Personalizado",
  };
  return labels[name] ?? "Personalizado";
});

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    payload.value = await settingsService.show(filterId.value as string);
    levels.value = payload.value.levels;
    whitelist.value = [...(payload.value.config.widgetWhitelistLeadIds ?? [])];
    platformForm.provider = payload.value.config.platformProvider ?? payload.value.provider ?? "manual";
    platformForm.baseUrl = payload.value.config.platformBaseUrl ?? "";
    platformForm.token = "";
    platformForm.blockRestrictedPlayers = Boolean(payload.value.config.platformBlockRestrictedPlayers);
    platformForm.requireKycApproved = Boolean(payload.value.config.platformRequireKycApproved);
    platformForm.blockLinkedAccountsCheckin = payload.value.config.platformBlockLinkedAccountsCheckin ?? true;
  } catch {
    error.value = "Não foi possível carregar as configurações.";
  } finally {
    loading.value = false;
  }
}

async function patchConfig(patch: Record<string, unknown>) {
  if (!filterId.value || !config.value) return;
  const previous = payload.value;
  payload.value = { ...payload.value!, config: { ...config.value, ...patch } as never };
  try {
    await settingsService.save(filterId.value as string, patch);
  } catch {
    payload.value = previous;
    toast.error("Não foi possível salvar a configuração.");
  }
}

function moveTab(key: WidgetTabKey, direction: -1 | 1) {
  const order = [...tabsOrder.value];
  const index = order.indexOf(key);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= order.length) return;

  [order[index], order[target]] = [order[target], order[index]];
  void patchConfig({ widgetTabOrder: order });
}

function toggleTab(key: WidgetTabKey, value: boolean) {
  if (!config.value) return;
  if (key === "rewards" && !value) return;
  void patchConfig({ widgetTabs: { ...config.value.widgetTabs, [key]: value } });
}

function openTheme() {
  themeColors.value = { ...(config.value?.widgetTheme?.colors as WidgetColors) };
  themeOpen.value = true;
}

function applyTheme(name: string) {
  themeColors.value = { ...WIDGET_THEMES[name] };
}

async function saveTheme() {
  if (!filterId.value || !themeColors.value || !config.value) return;
  try {
    await settingsService.save(filterId.value as string, {
      widgetTheme: { ...config.value.widgetTheme, colors: themeColors.value },
    });
    payload.value = {
      ...payload.value!,
      config: { ...config.value, widgetTheme: { ...config.value.widgetTheme, colors: themeColors.value } },
    };
    themeOpen.value = false;
    toast.success("Tema salvo");
  } catch {
    toast.error("Não foi possível salvar o tema.");
  }
}

function openScoring() {
  const current = config.value;
  if (!current) return;
  const extra = current as unknown as Partial<ScoringPayload> & {
    dailyPointCaps?: ScoringPayload["dailyPointCaps"];
    weeklyPointCaps?: ScoringPayload["weeklyPointCaps"];
    roundEligibility?: ScoringPayload["roundEligibility"];
    lockedPointsRolloverPercent?: number;
    resetLockedPointsOnWithdrawal?: boolean;
  };
  scoring.value = {
    ...current.scoring,
    lockedPointsRolloverPercent: extra.lockedPointsRolloverPercent ?? 100,
    resetLockedPointsOnWithdrawal: extra.resetLockedPointsOnWithdrawal ?? true,
    dailyPointCaps: extra.dailyPointCaps ?? { games: {}, providers: {} },
    weeklyPointCaps: extra.weeklyPointCaps ?? { games: {}, providers: {} },
    roundEligibility: extra.roundEligibility ?? {
      minDepositRequired: false,
      minDepositAmount: 0,
      minDepositWindowDays: 0,
      freeSpinsForNewUsers: false,
      freeSpinsQuantity: 0,
      freeSpinsWindowDays: 0,
    },
  };
  scoringOpen.value = true;
}

async function saveScoring() {
  if (!filterId.value || !scoring.value) return;
  try {
    await settingsService.saveScoring(filterId.value as string, scoring.value);
    payload.value = { ...payload.value!, config: { ...config.value!, scoring: { ...scoring.value } } };
    scoringOpen.value = false;
    toast.success("Regras salvas");
  } catch {
    toast.error("Não foi possível salvar as regras.");
  }
}

function openWhitelist() {
  whitelist.value = [...(config.value?.widgetWhitelistLeadIds ?? [])];
  leadSearch.value = "";
  leadResults.value = [];
  whitelistOpen.value = true;
}

async function searchLeads() {
  if (!filterId.value || leadSearch.value.trim().length < 2) return;
  leadResults.value = await clans.searchLeads(filterId.value as string, leadSearch.value);
}

function addLead(lead: { id: number; name: string }) {
  if (whitelist.value.includes(lead.id)) return;
  whitelist.value = [...whitelist.value, lead.id];
}

function removeLead(id: number) {
  whitelist.value = whitelist.value.filter((leadId) => leadId !== id);
}

async function saveWhitelist() {
  if (!filterId.value) return;
  try {
    await settingsService.saveWhitelist(filterId.value as string, whitelist.value);
    payload.value = {
      ...payload.value!,
      config: { ...config.value!, widgetWhitelistLeadIds: [...whitelist.value] },
    };
    whitelistOpen.value = false;
    toast.success("Whitelist salva");
  } catch {
    toast.error("Não foi possível salvar a whitelist.");
  }
}

async function resetGamification() {
  if (!filterId.value || resetConfirm.value !== "RESETAR") return;
  resetting.value = true;
  try {
    await settingsService.reset(filterId.value as string, resetConfirm.value);
    toast.success("Gamificação resetada");
    resetOpen.value = false;
    resetConfirm.value = "";
    await load();
  } catch {
    toast.error("Não foi possível resetar a gamificação.");
  } finally {
    resetting.value = false;
  }
}

async function savePlatform() {
  if (!filterId.value) return;
  savingPlatform.value = true;
  try {
    const token = platformForm.token.trim();
    await settingsService.savePlatform(filterId.value as string, {
      provider: platformForm.provider,
      baseUrl: platformForm.baseUrl.trim() || null,
      ...(token ? { token } : {}),
      blockRestrictedPlayers: platformForm.blockRestrictedPlayers,
      requireKycApproved: platformForm.requireKycApproved,
      blockLinkedAccountsCheckin: platformForm.blockLinkedAccountsCheckin,
    });
    toast.success("Plataforma salva");
    await load();
  } catch {
    toast.error("Não foi possível salvar a plataforma.");
  } finally {
    savingPlatform.value = false;
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  themeOpen.value = false;
  scoringOpen.value = false;
  whitelistOpen.value = false;
  resetOpen.value = false;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Gamificação" description="Configurações da gamificação" />

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="4" height="h-48" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div v-else-if="config" class="space-y-6">
      <GamificationSetupCard :project-id="projectId" />

      <div class="grid gap-6 lg:grid-cols-2">
      <div class="space-y-4">
        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-3 text-sm font-semibold">Status do Sistema</h3>

          <div class="flex items-center justify-between rounded-md border border-border p-3">
            <div>
              <p class="text-sm font-medium">Ativo</p>
              <p class="text-xs text-muted-foreground">Widget visível para jogadores</p>
            </div>
            <Switch
              :checked="config.enabled"
              :disabled="!canManage"
              @update:checked="(value) => patchConfig({ enabled: value })"
            />
          </div>

          <div class="mt-4 space-y-2">
            <div class="flex items-center justify-between">
              <p class="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Abas do Widget</p>
              <p class="text-[11px] text-muted-foreground">A ordem vale para o widget.</p>
            </div>

            <div
              v-for="(key, index) in tabsOrder"
              :key="key"
              class="flex items-center justify-between rounded-md border border-border px-2 py-1.5 text-sm"
            >
              <div class="flex items-center gap-2">
                <div class="flex flex-col">
                  <button
                    type="button"
                    class="text-[10px] leading-none text-muted-foreground disabled:opacity-30"
                    :disabled="!canManage || index === 0"
                    :aria-label="`Mover ${TAB_LABEL[key]} para cima`"
                    @click="moveTab(key, -1)"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    class="text-[10px] leading-none text-muted-foreground disabled:opacity-30"
                    :disabled="!canManage || index === tabsOrder.length - 1"
                    :aria-label="`Mover ${TAB_LABEL[key]} para baixo`"
                    @click="moveTab(key, 1)"
                  >
                    ▼
                  </button>
                </div>
                <span>{{ TAB_LABEL[key] }}</span>
                <span v-if="key === 'rewards'" class="rounded border border-border px-1.5 text-[10px] text-muted-foreground">
                  Sempre visível
                </span>
              </div>
              <Switch
                v-if="key !== 'rewards'"
                :checked="config.widgetTabs[key]"
                :disabled="!canManage"
                @update:checked="(value) => toggleTab(key, value)"
              />
            </div>
          </div>

          <div class="mt-4 grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Idioma do Widget</Label>
              <select
                :value="config.widgetLanguage"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                :disabled="!canManage"
                @change="patchConfig({ widgetLanguage: ($event.target as HTMLSelectElement).value })"
              >
                <option value="pt-br">Português</option>
                <option value="en">English</option>
                <option value="es">Español</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <Label>Moeda do Widget</Label>
              <select
                :value="config.widgetCurrency"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                :disabled="!canManage"
                @change="patchConfig({ widgetCurrency: ($event.target as HTMLSelectElement).value })"
              >
                <option value="BRL">Real</option>
                <option value="USD">Dólar</option>
                <option value="EUR">Euro</option>
              </select>
            </div>
          </div>

          <div class="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" size="sm" :disabled="!canManage" @click="openWhitelist">
              <Users class="mr-1 h-3.5 w-3.5" /> Whitelist
            </Button>
            <Button variant="destructive" size="sm" :disabled="!canManage" data-test="open-reset" @click="resetOpen = true">
              <Trash2 class="mr-1 h-3.5 w-3.5" /> Resetar gamificação
            </Button>
          </div>
        </section>

        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-2 text-sm font-semibold">Aparência do Widget</h3>
          <p class="text-xs text-muted-foreground">Personalize as cores do widget de gamificação.</p>
          <div class="mt-2 flex items-center justify-between">
            <span class="text-xs">Tema atual <strong>{{ currentThemeName }}</strong></span>
            <Button variant="outline" size="sm" :disabled="!canManage" @click="openTheme">Personalizar tema</Button>
          </div>
        </section>
      </div>

      <div class="space-y-4">
        <section class="rounded-xl border border-border bg-card p-4" data-test="platform-section">
          <div class="flex items-center justify-between gap-2">
            <h3 class="text-sm font-semibold">API da Plataforma</h3>
            <span
              class="rounded border px-2 py-0.5 text-[11px]"
              :class="payload?.hasApiConfigured
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-400'
                : 'border-border bg-muted text-muted-foreground'"
            >
              {{ payload?.hasApiConfigured ? "Configurada" : "Manual" }}
            </span>
          </div>
          <p class="mt-1 text-xs text-muted-foreground">
            Tipo de API usado para pagar bônus, saldo real, giros e cupons ao aprovar pedidos.
          </p>

          <div class="mt-3 space-y-3">
            <div class="space-y-1.5">
              <Label>Tipo de API</Label>
              <select
                v-model="platformForm.provider"
                data-test="platform-provider"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                :disabled="!canManage"
              >
                <option v-for="option in platformOptions" :key="option" :value="option">
                  {{ option === "manual" ? "Manual (sem API)" : option }}
                </option>
              </select>
            </div>
            <div class="space-y-1.5">
              <Label>URL base</Label>
              <Input
                v-model="platformForm.baseUrl"
                data-test="platform-base-url"
                placeholder="https://api.seusite.com/v1/api"
                :disabled="!canManage || platformForm.provider === 'manual'"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Token</Label>
              <Input
                v-model="platformForm.token"
                data-test="platform-token"
                type="password"
                autocomplete="off"
                :placeholder="config.platformToken ? `Token atual: ${config.platformToken}` : 'Informe o token da API'"
                :disabled="!canManage || platformForm.provider === 'manual'"
              />
              <p class="text-xs text-muted-foreground">Deixe em branco para manter o token atual.</p>
            </div>
            <div class="space-y-2 rounded-md border border-border p-3 text-sm">
              <label class="flex items-start gap-2">
                <input v-model="platformForm.blockRestrictedPlayers" type="checkbox" class="mt-0.5" data-test="platform-block-restricted" />
                <span>
                  Bloquear prêmios para jogadores com restrição ativa
                  <span class="block text-xs text-muted-foreground">Considera cassino, apostas, saques e depósitos bloqueados no perfil da plataforma.</span>
                </span>
              </label>
              <label class="flex items-start gap-2">
                <input v-model="platformForm.requireKycApproved" type="checkbox" class="mt-0.5" data-test="platform-require-kyc" />
                <span>
                  Exigir KYC aprovado para pagar prêmios
                  <span class="block text-xs text-muted-foreground">Aceita também KYC marcado como não obrigatório pela plataforma.</span>
                </span>
              </label>
              <label class="flex items-start gap-2">
                <input v-model="platformForm.blockLinkedAccountsCheckin" type="checkbox" class="mt-0.5" data-test="platform-block-linked" />
                <span>
                  Bloquear prêmio de check-in com contas vinculadas
                  <span class="block text-xs text-muted-foreground">Usa as contas ligadas pelo mesmo IP no perfil da plataforma.</span>
                </span>
              </label>
            </div>
            <Button size="sm" data-test="save-platform" :disabled="!canManage || savingPlatform" @click="savePlatform">
              Salvar plataforma
            </Button>
          </div>
        </section>

        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-3 text-sm font-semibold">Módulos</h3>
          <div class="space-y-1">
            <RouterLink
              v-for="module in MODULES"
              :key="module.to"
              :to="{ name: module.to }"
              class="flex items-center justify-between rounded-md border border-border px-3 py-2 text-sm hover:bg-accent"
            >
              <div>
                <p class="font-medium">{{ module.label }}</p>
                <p class="text-xs text-muted-foreground">{{ module.description }}</p>
              </div>
              <span class="text-muted-foreground">→</span>
            </RouterLink>
          </div>
        </section>

        <section class="rounded-xl border border-border bg-card p-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold">Regras de Pontuação</h3>
            <Button variant="outline" size="sm" data-test="edit-scoring" :disabled="!canManage" @click="openScoring">Editar regras</Button>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-4 text-xs">
            <div class="space-y-1">
              <p class="font-semibold">Experiência (XP) — Sobe de nível</p>
              <p class="flex justify-between"><span>Por R$1 depositado</span><span class="text-sky-400">+{{ config.scoring.xpPerDeposit }} XP</span></p>
              <p class="flex justify-between"><span>Por R$1 apostado</span><span class="text-sky-400">+{{ config.scoring.xpPerWager }} XP</span></p>
              <p class="flex justify-between"><span>Por R$1 ganho</span><span class="text-sky-400">+{{ config.scoring.xpPerRealWon }} XP</span></p>
              <p class="flex justify-between"><span>Login diário</span><span class="text-sky-400">+{{ config.scoring.xpPerLogin }} XP</span></p>
              <p class="flex justify-between"><span>Completar missões</span><span class="text-sky-400">Variável</span></p>
            </div>
            <div class="space-y-1">
              <p class="font-semibold">Pontos — Troca na loja</p>
              <p class="flex justify-between"><span>Por R$1 depositado</span><span class="text-amber-400">+{{ config.scoring.pointsPerDeposit }}</span></p>
              <p class="flex justify-between"><span>Por R$1 apostado</span><span class="text-amber-400">+{{ config.scoring.pointsPerWager }}</span></p>
              <p class="flex justify-between"><span>Por R$1 ganho</span><span class="text-amber-400">+{{ config.scoring.pointsPerRealWon }}</span></p>
              <p class="flex justify-between"><span>Login diário</span><span class="text-amber-400">+{{ config.scoring.pointsPerLogin }}</span></p>
              <p class="flex justify-between"><span>Completar missões</span><span class="text-amber-400">Variável</span></p>
            </div>
          </div>
        </section>

        <section class="rounded-xl border border-border bg-card p-4">
          <div class="flex items-center justify-between">
            <h3 class="text-sm font-semibold">Níveis</h3>
            <RouterLink :to="{ name: 'gamification.levels' }" class="text-xs text-primary underline">
              Configurar Níveis →
            </RouterLink>
          </div>
          <div class="mt-2 space-y-1">
            <div v-for="level in levels" :key="level.level" class="flex items-center justify-between text-xs">
              <span class="flex items-center gap-1"><span :style="{ color: level.color }">●</span> {{ level.icon }} {{ level.name }}</span>
              <span class="text-muted-foreground">
                {{ level.dailySpins }} jogadas · {{ level.pointsMultiplier }}x pts · {{ level.xpMultiplier }}x XP
              </span>
            </div>
          </div>
        </section>
      </div>
      </div>
    </div>

    <Dialog v-model:open="themeOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Personalizar tema do widget</DialogTitle>
          <DialogDescription>Escolha um tema pronto ou ajuste cada cor.</DialogDescription>
        </DialogHeader>

        <div v-if="themeColors" class="space-y-4">
          <div class="flex flex-wrap gap-2">
            <Button
              v-for="(_, name) in WIDGET_THEMES"
              :key="name"
              variant="outline"
              size="sm"
              @click="applyTheme(String(name))"
            >
              {{ name }}
            </Button>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div v-for="field in [
              { key: 'primary', label: 'Primária' },
              { key: 'secondary', label: 'Secundária' },
              { key: 'accent', label: 'Destaque' },
              { key: 'success', label: 'Sucesso' },
              { key: 'warning', label: 'Alerta' },
              { key: 'danger', label: 'Erro' },
              { key: 'background', label: 'Fundo' },
              { key: 'surface', label: 'Superfície' },
              { key: 'card', label: 'Cartão' },
              { key: 'text', label: 'Texto' },
              { key: 'textSecondary', label: 'Texto secundário' },
              { key: 'muted', label: 'Texto suave' },
            ]" :key="field.key" class="space-y-1">
              <Label class="text-xs text-muted-foreground">{{ field.label }}</Label>
              <ColorField
                :model-value="(themeColors as any)[field.key]"
                @update:model-value="(value) => themeColors && ((themeColors as any)[field.key] = value)"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="themeOpen = false">Cancelar</Button>
          <Button @click="saveTheme">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="scoringOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Editar regras de XP e pontos</DialogTitle>
          <DialogDescription>Ative ou desative cada regra e defina a quantidade.</DialogDescription>
        </DialogHeader>

        <div v-if="scoring" class="space-y-4">
          <div class="space-y-1.5 sm:w-40">
            <Label>Base de cálculo (a cada N unidades)</Label>
            <Input v-model="scoring.scoringBase" type="number" min="1" />
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-2">
              <p class="text-sm font-semibold">Experiência (XP)</p>
              <div v-for="field in [
                { key: 'xpPerDeposit', label: 'Por R$1 depositado' },
                { key: 'xpPerWager', label: 'Por R$1 apostado' },
                { key: 'xpPerRealWon', label: 'Por R$1 ganho na aposta' },
                { key: 'xpPerLogin', label: 'Login diário' },
              ]" :key="field.key" class="flex items-center justify-between gap-2">
                <Label class="text-xs">{{ field.label }}</Label>
                <Input v-model="(scoring as any)[field.key]" type="number" min="0" class="h-8 w-24" />
              </div>
            </div>

            <div class="space-y-2">
              <p class="text-sm font-semibold">Pontos</p>
              <div v-for="field in [
                { key: 'pointsPerDeposit', label: 'Por R$1 depositado' },
                { key: 'pointsPerWager', label: 'Por R$1 apostado' },
                { key: 'pointsPerRealWon', label: 'Por R$1 ganho na aposta' },
                { key: 'pointsPerLogin', label: 'Login diário' },
              ]" :key="field.key" class="flex items-center justify-between gap-2">
                <Label class="text-xs">{{ field.label }}</Label>
                <Input v-model="(scoring as any)[field.key]" type="number" min="0" class="h-8 w-24" />
              </div>
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Rollover dos pontos bloqueados (%)</Label>
              <Input v-model.number="scoring.lockedPointsRolloverPercent" type="number" min="0" />
            </div>
            <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
              Zerar pontos bloqueados em saque
              <Switch v-model:checked="scoring.resetLockedPointsOnWithdrawal" />
            </label>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
              Exigir depósito mínimo para rodadas
              <Switch v-model:checked="scoring.roundEligibility.minDepositRequired" />
            </label>
            <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
              Rodadas grátis para novos usuários
              <Switch v-model:checked="scoring.roundEligibility.freeSpinsForNewUsers" />
            </label>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="scoringOpen = false">Cancelar</Button>
          <Button data-test="save-scoring" @click="saveScoring">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="whitelistOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Whitelist</DialogTitle>
          <DialogDescription>
            Leads desta lista podem abrir a gamificação para testes, mesmo com o widget desativado.
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-3">
          <Input v-model="leadSearch" placeholder="Pesquisar por nome ou email..." @input="searchLeads" />

          <div v-if="leadResults.length" class="max-h-40 overflow-y-auto rounded-md border border-border p-2">
            <button
              v-for="lead in leadResults"
              :key="lead.id"
              type="button"
              class="flex w-full items-center justify-between rounded px-2 py-1 text-left text-sm hover:bg-accent"
              @click="addLead(lead)"
            >
              <span>{{ lead.name }} <span class="text-muted-foreground">{{ lead.email }}</span></span>
              <span class="text-xs text-primary">Adicionar</span>
            </button>
          </div>

          <p class="text-xs font-medium">Leads na whitelist ({{ whitelist.length }})</p>
          <div v-if="!whitelist.length" class="text-xs text-muted-foreground">Nenhum lead adicionado.</div>
          <div v-for="id in whitelist" :key="id" class="flex items-center justify-between rounded border border-border px-2 py-1 text-sm">
            <span class="font-mono text-xs">#{{ id }}</span>
            <Button variant="ghost" size="sm" class="text-destructive" @click="removeLead(id)">Remover</Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="whitelistOpen = false">Fechar</Button>
          <Button @click="saveWhitelist">Salvar whitelist</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="resetOpen">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Resetar gamificação</DialogTitle>
          <DialogDescription>
            Isso apaga níveis, missões, conquistas, itens da loja, rifas, torneios e check-ins deste projeto.
            Esta ação não pode ser desfeita. Digite RESETAR para confirmar.
          </DialogDescription>
        </DialogHeader>

        <Input v-model="resetConfirm" data-test="reset-input" placeholder="RESETAR" />

        <DialogFooter>
          <Button variant="outline" @click="resetOpen = false">Cancelar</Button>
          <Button
            variant="destructive"
            data-test="confirm-reset"
            :disabled="resetConfirm !== 'RESETAR' || resetting"
            @click="resetGamification"
          >
            Resetar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
