<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="space-y-0.5 mb-10">
      <h2 class="text-2xl font-bold tracking-tight">Elevate Pulse</h2>
      <p class="text-muted-foreground">
        Sessões, presença e navegação dos jogadores no site de {{ projectName }}.
      </p>
    </div>

    <Card v-if="!projectId">
      <CardContent class="py-10 text-center text-muted-foreground">
        O Elevate Pulse é por projeto. Abra um projeto para ver a situação.
      </CardContent>
    </Card>

    <template v-else-if="isLoading">
      <Skeleton class="h-40 w-full bg-gray-300" />
    </template>

    <template v-else-if="state">
      <Card>
        <CardHeader class="flex flex-row items-start justify-between gap-4 space-y-0">
          <div class="space-y-1">
            <CardTitle class="text-base">Situação</CardTitle>
            <CardDescription>{{ statusInfo.description }}</CardDescription>
          </div>
          <div class="flex shrink-0 items-center gap-2">
            <Badge :class="statusInfo.badge">
              <component :is="statusInfo.icon" class="size-3.5 mr-1" />
              {{ statusInfo.label }}
            </Badge>
            <Button size="sm" variant="outline" :disabled="isRefreshing" @click="refresh">
              <Spinner v-if="isRefreshing" class="size-4" />
              <RefreshCw v-else class="size-4" />
              Atualizar
            </Button>
          </div>
        </CardHeader>

        <CardContent v-if="state.activity" class="pt-0">
          <div class="grid grid-cols-2 gap-4 md:grid-cols-5">
            <button
              v-for="item in metrics"
              :key="item.label"
              type="button"
              class="rounded-lg border p-4 text-left transition-colors hover:bg-muted/50"
              :title="listHint"
              @click="openPlayers(item.list)"
            >
              <p class="text-xs text-muted-foreground">{{ item.label }}</p>
              <p class="mt-1 text-2xl font-semibold tabular-nums">{{ item.value }}</p>
            </button>
          </div>
        </CardContent>
      </Card>

      <Card v-if="sessions">
        <CardHeader>
          <CardTitle class="text-base">Sessões</CardTitle>
          <CardDescription>
            Cada visita abre uma sessão. Ela vira identificada quando o jogador faz login, e o tempo vai do início até o
            último sinal do site.
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-6 pt-0">
          <div class="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
            <button
              v-for="item in sessionMetrics"
              :key="item.label"
              type="button"
              class="rounded-lg border p-4 text-left transition-colors hover:bg-muted/50"
              :title="listHint"
              @click="openPlayers(item.list)"
            >
              <p class="text-xs text-muted-foreground">{{ item.label }}</p>
              <p class="mt-1 text-2xl font-semibold tabular-nums">{{ item.value }}</p>
              <p v-if="item.hint" class="mt-1 text-xs text-muted-foreground">{{ item.hint }}</p>
            </button>
          </div>

          <div>
            <p class="mb-2 text-sm font-medium">Últimos 14 dias</p>
            <apexchart
              v-if="sessions.daily.length"
              type="line"
              height="260"
              :options="dailyChartOptions"
              :series="dailyChartSeries"
            />
            <div
              v-else
              class="flex h-[260px] items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground"
            >
              Sem sessões no período
            </div>
          </div>
        </CardContent>
      </Card>

      <Card v-if="topPages.length">
        <CardHeader>
          <CardTitle class="text-base">Páginas mais vistas nas últimas 24 horas</CardTitle>
        </CardHeader>
        <CardContent class="pt-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Página</TableHead>
                <TableHead class="text-right">Visualizações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow
                v-for="page in topPages"
                :key="page.path"
                class="cursor-pointer"
                :title="listHint"
                @click="openPlayers('page', page.path)"
              >
                <TableCell class="font-mono text-sm break-all">{{ page.path || "/" }}</TableCell>
                <TableCell class="text-right tabular-nums">{{ formatNumber(page.pageviews) }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card v-if="state.tracker?.favorite_config?.selector || topFavorites.length">
        <CardHeader>
          <CardTitle class="text-base">Jogos favoritados nos últimos 7 dias</CardTitle>
          <CardDescription>
            Cliques no botão de favoritar do site. Para usar em público alvo ou jornada, filtre pelo evento "favoritou".
          </CardDescription>
        </CardHeader>
        <CardContent class="pt-0">
          <p v-if="!topFavorites.length" class="py-4 text-center text-sm text-muted-foreground">
            Ninguém favoritou um jogo nos últimos 7 dias.
          </p>
          <Table v-else>
            <TableHeader>
              <TableRow>
                <TableHead>Jogo</TableHead>
                <TableHead class="text-right">Favoritou</TableHead>
                <TableHead class="text-right">Desfavoritou</TableHead>
                <TableHead class="text-right">Visitantes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="item in topFavorites" :key="item.game ?? ''">
                <TableCell class="font-medium">{{ item.game || "Sem nome" }}</TableCell>
                <TableCell class="text-right tabular-nums">{{ formatNumber(item.favorited) }}</TableCell>
                <TableCell class="text-right tabular-nums">{{ formatNumber(item.unfavorited) }}</TableCell>
                <TableCell class="text-right tabular-nums">{{ formatNumber(item.visitors) }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <PulsePlayersSheet v-if="projectId" ref="playersSheet" :project-id="projectId" />

      <PulseLiveCard v-if="state.tracker && projectId" :project-id="projectId" />

      <PulseRulesCard v-if="state.tracker && projectId" :project-id="projectId" />

      <Card v-if="state.tracker">
        <CardHeader>
          <CardTitle class="text-base">Instalação</CardTitle>
          <CardDescription>
            Cole este código no site, ou numa tag "HTML personalizado" do Google Tag Manager disparada em todas as
            páginas.
          </CardDescription>
        </CardHeader>
        <CardContent class="space-y-4 pt-0">
          <div class="relative">
            <pre class="max-h-48 overflow-auto rounded-md bg-muted p-4 pr-28 text-xs whitespace-pre-wrap break-all">{{ state.tracker.snippet }}</pre>
            <Button size="sm" variant="outline" class="absolute right-2 top-2" @click="copySnippet">
              <Copy class="size-4" />
              Copiar
            </Button>
          </div>
          <dl class="grid gap-3 text-sm md:grid-cols-4">
            <div>
              <dt class="text-muted-foreground">Domínios autorizados</dt>
              <dd class="font-medium">{{ state.tracker.allowed_domains.join(", ") || "Qualquer domínio" }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Identificação do jogador logado</dt>
              <dd class="font-medium">{{ state.tracker.detects_login ? "Automática" : "Não configurada" }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Botão de favoritar jogo</dt>
              <dd class="flex items-center gap-2">
                <span v-if="state.tracker.favorite_config?.selector" class="font-mono text-xs break-all">{{ state.tracker.favorite_config.selector }}</span>
                <span v-else class="font-medium">Não configurado</span>
                <Button size="sm" variant="link" class="h-auto p-0" @click="openFavoriteDialog">Alterar</Button>
              </dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Chave</dt>
              <dd class="font-mono text-xs break-all">{{ state.tracker.public_key }}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </template>

    <Dialog v-model:open="favoriteDialogOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Botão de favoritar jogo</DialogTitle>
          <DialogDescription>
            Com isso o Pulse registra "favoritou" e "desfavoritou" com o nome do jogo, em qualquer site. Use seletores
            CSS do site do cliente (inspecione o elemento no navegador). Vale a partir da próxima página aberta.
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4">
          <div class="space-y-1.5">
            <Label>Botão de favoritar *</Label>
            <Input v-model="favoriteForm.selector" class="font-mono" placeholder=".icon-favorite" maxlength="200" />
            <p class="text-xs text-muted-foreground">O botão ou ícone que o jogador clica. Vazio desliga o registro.</p>
          </div>
          <div class="space-y-1.5">
            <Label>Quando o jogo já está favoritado (opcional)</Label>
            <Input v-model="favoriteForm.active_selector" class="font-mono" placeholder=".is-favorite, [aria-pressed=true]" maxlength="200" />
            <p class="text-xs text-muted-foreground">
              Seletor que só existe no botão quando o jogo já é favorito. Sem ele, o Pulse deduz pelo ícone (vazio ou cheio).
            </p>
          </div>
          <div class="space-y-1.5">
            <Label>Nome do jogo (opcional)</Label>
            <Input v-model="favoriteForm.name_selector" class="font-mono" placeholder=".game-title" maxlength="200" />
            <p class="text-xs text-muted-foreground">
              Onde está o nome do jogo, perto do botão ou na página. Sem ele, o Pulse usa o título ou a imagem mais próxima.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="favoriteDialogOpen = false">Cancelar</Button>
          <Button :disabled="isSavingFavorite" @click="saveFavorite">
            <Spinner v-if="isSavingFavorite" class="mr-2 size-4" />
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import type { ApexOptions } from "apexcharts";
import VueApexCharts from "vue3-apexcharts";
import { useDark } from "@vueuse/core";
import { toast } from "vue-sonner";
import { CheckCircle2, CircleSlash, Clock, Copy, RefreshCw } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import SiteTracking, { type PulseList, type SiteTrackingState } from "@/services/siteTracking";
import PulseRulesCard from "@/components/pulse/PulseRulesCard.vue";
import PulseLiveCard from "@/components/pulse/PulseLiveCard.vue";
import PulsePlayersSheet from "@/components/pulse/PulsePlayersSheet.vue";

const apexchart = VueApexCharts;
const isDark = useDark();
const workspace = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();

const state = ref<SiteTrackingState | null>(null);
const isLoading = ref(true);
const isRefreshing = ref(false);

const projectId = computed(() => (workspace.isGroupWorkspace ? null : workspace.numericProjectId));
const projectName = computed(() => workspace.activeGroupProject?.name ?? "este projeto");
const topPages = computed(() => state.value?.activity?.last_24h.top_pages ?? []);
const topFavorites = computed(() => state.value?.activity?.top_favorites ?? []);

const favoriteDialogOpen = ref(false);
const favoriteForm = ref({ selector: "", active_selector: "", name_selector: "" });
const isSavingFavorite = ref(false);

const openFavoriteDialog = () => {
  const config = state.value?.tracker?.favorite_config;
  favoriteForm.value = {
    selector: config?.selector ?? "",
    active_selector: config?.active_selector ?? "",
    name_selector: config?.name_selector ?? "",
  };
  favoriteDialogOpen.value = true;
};

const saveFavorite = async () => {
  if (!projectId.value) return;
  isSavingFavorite.value = true;
  try {
    const saved = await SiteTracking.updateSettings(projectId.value, { favorite_config: favoriteForm.value });
    if (state.value?.tracker) state.value.tracker.favorite_config = saved.favorite_config;
    favoriteDialogOpen.value = false;
    toast.success("Botão de favoritar salvo");
  } finally {
    isSavingFavorite.value = false;
  }
};

const formatNumber = (value: number) => new Intl.NumberFormat("pt-BR").format(value);

const formatDateTime = (value: string | null) =>
  value
    ? new Date(value).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
    : "nunca";

const statusInfo = computed(() => {
  const lastEvent = formatDateTime(state.value?.activity?.last_event_at ?? null);

  switch (state.value?.status) {
    case "active":
      return {
        label: "Ativo",
        icon: CheckCircle2,
        badge: "bg-green-600 hover:bg-green-600 text-white",
        description: `O site está enviando visitas. Último evento recebido em ${lastEvent}.`,
      };
    case "idle":
      return {
        label: "Sem dados recentes",
        icon: Clock,
        badge: "bg-yellow-400 hover:bg-yellow-400 text-black",
        description: `Nenhum evento na última hora. Último evento recebido em ${lastEvent}.`,
      };
    case "waiting":
      return {
        label: "Aguardando instalação",
        icon: Clock,
        badge: "bg-yellow-400 hover:bg-yellow-400 text-black",
        description: "A chave existe, mas o site ainda não enviou nenhum evento. Instale o código abaixo.",
      };
    case "disabled":
      return {
        label: "Desativado",
        icon: CircleSlash,
        badge: "bg-muted hover:bg-muted text-foreground",
        description: "A coleta deste projeto está desligada pela Elevate.",
      };
    default:
      return {
        label: "Não instalado",
        icon: CircleSlash,
        badge: "bg-muted hover:bg-muted text-foreground",
        description: "Este projeto ainda não tem o Elevate Pulse. Fale com a equipe da Elevate para ativar.",
      };
  }
});

const metrics = computed(() => {
  const activity = state.value?.activity;
  if (!activity) return [];

  return [
    { label: "Visitantes (24 h)", list: "visited" as PulseList, value: formatNumber(activity.last_24h.visitors) },
    { label: "Jogadores identificados (24 h)", list: "visited" as PulseList, value: formatNumber(activity.last_24h.identified_players) },
    { label: "Visitas (24 h)", list: "visited" as PulseList, value: formatNumber(activity.last_24h.sessions) },
    { label: "Páginas vistas (24 h)", list: "visited" as PulseList, value: formatNumber(activity.last_24h.pageviews) },
    { label: "Jogadores online agora", list: "online" as PulseList, value: formatNumber(activity.online_now) },
  ];
});

const sessions = computed(() => state.value?.activity?.sessions ?? null);

const formatDuration = (seconds: number | null | undefined) => {
  if (seconds == null) return "—";
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ${seconds % 60} s`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

const formatPercent = (rate: number | null | undefined) =>
  rate == null ? "—" : new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 }).format(rate);

const sessionMetrics = computed(() => {
  const data = sessions.value;
  if (!data) return [];

  return [
    { label: "Sessões (24 h)", list: "visited" as PulseList, value: formatNumber(data.last_24h.sessions) },
    { label: "Sessões identificadas (24 h)", list: "visited" as PulseList, value: formatNumber(data.last_24h.identified_sessions) },
    { label: "Taxa de identificação", list: "visited" as PulseList, value: formatPercent(data.last_24h.identification_rate), hint: "Sessões que chegaram ao login" },
    {
      label: "Sessões ativas agora",
      list: "active" as PulseList,
      value: formatNumber(data.active_now),
      hint: `${formatNumber(data.identified_active_now)} identificadas`,
    },
    { label: "Tempo médio de sessão", list: "visited" as PulseList, value: formatDuration(data.last_24h.avg_duration_seconds), hint: "Últimas 24 h" },
    {
      label: "Tempo médio identificada",
      list: "visited" as PulseList,
      value: formatDuration(data.last_24h.avg_identified_duration_seconds),
      hint: "Últimas 24 h, com login",
    },
  ];
});

const toMinutes = (seconds: number | null) => (seconds == null ? null : Math.round((seconds / 60) * 10) / 10);

const dailyChartSeries = computed(() => {
  const days = sessions.value?.daily ?? [];

  return [
    { name: "Sessões", type: "bar", data: days.map((day) => day.sessions) },
    { name: "Identificadas", type: "bar", data: days.map((day) => day.identified_sessions) },
    { name: "Tempo médio (min)", type: "line", data: days.map((day) => toMinutes(day.avg_duration_seconds)) },
    {
      name: "Tempo médio identificada (min)",
      type: "line",
      data: days.map((day) => toMinutes(day.avg_identified_duration_seconds)),
    },
  ];
});

const axisLabels = { style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" } };

const dailyChartOptions = computed<ApexOptions>(() => ({
  chart: { background: "transparent", animations: { enabled: false }, toolbar: { show: false }, zoom: { enabled: false } },
  theme: { mode: isDark.value ? "dark" : "light" },
  colors: ["#3b82f6", "#22c55e", "#f59e0b", "#a855f7"],
  dataLabels: { enabled: false },
  plotOptions: { bar: { borderRadius: 4, columnWidth: "55%" } },
  grid: { borderColor: "hsl(var(--border))", strokeDashArray: 4 },
  legend: { position: "top", horizontalAlign: "left", fontSize: "11px", labels: { colors: "hsl(var(--muted-foreground))" } },
  stroke: { width: [0, 0, 3, 3], curve: "smooth" },
  markers: { size: [0, 0, 3, 3] },
  tooltip: {
    shared: true,
    intersect: false,
    y: {
      formatter: (value, { seriesIndex }) =>
        value == null ? "—" : seriesIndex >= 2 ? formatDuration(Math.round(value * 60)) : formatNumber(value),
    },
  },
  xaxis: {
    categories: (sessions.value?.daily ?? []).map((day) => day.date.slice(8, 10) + "/" + day.date.slice(5, 7)),
    labels: axisLabels,
    axisBorder: { color: "hsl(var(--border))" },
    axisTicks: { color: "hsl(var(--border))" },
  },
  yaxis: [
    { seriesName: "Sessões", min: 0, forceNiceScale: true, labels: { ...axisLabels, formatter: (v) => formatNumber(Math.round(Number(v))) } },
    { seriesName: "Sessões", show: false },
    {
      seriesName: "Tempo médio (min)",
      opposite: true,
      min: 0,
      forceNiceScale: true,
      labels: { ...axisLabels, formatter: (v) => `${Math.round(Number(v))} min` },
    },
    { seriesName: "Tempo médio (min)", show: false },
  ],
}));

const playersSheet = ref<InstanceType<typeof PulsePlayersSheet> | null>(null);
const listHint = "Clique para ver os jogadores";

const openPlayers = (list: PulseList, path: string | null = null) => {
  playersSheet.value?.open(list, path);
};

const fetchState = async () => {
  if (!projectId.value) {
    state.value = null;
    return;
  }

  try {
    state.value = await SiteTracking.show(projectId.value);
  } catch (error) {
    const message = (error as any)?.response?.data?.message;
    toast.error("Erro", { description: message || "Não foi possível carregar a situação do script." });
  }
};

const load = async () => {
  isLoading.value = true;
  await fetchState();
  isLoading.value = false;
};

const refresh = async () => {
  isRefreshing.value = true;
  await fetchState();
  isRefreshing.value = false;
};

const copySnippet = async () => {
  try {
    await navigator.clipboard.writeText(state.value?.tracker?.snippet ?? "");
    toast.success("Código copiado");
  } catch {
    toast.error("Erro", { description: "Não foi possível copiar. Selecione o código e copie manualmente." });
  }
};

onMounted(load);
onWorkspaceChange(load);

useScreenContext(
  "Elevate Pulse: situação do script, sessões e navegação do site do projeto",
  () => ({ project_id: projectId.value ?? "" }),
  "/v1/projects/{project}/site-tracking",
);
</script>
