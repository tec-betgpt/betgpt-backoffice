<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Elevate Pulse</h2>
        <p class="text-muted-foreground">
          Sessões, presença e navegação dos jogadores no site de {{ projectName }}.
        </p>
      </div>
      <div class="flex flex-col justify-end sm:flex-row gap-2 w-full">
        <CustomDatePicker v-model="selectedRange" />
      </div>
    </div>

    <Card v-if="!projectId">
      <CardContent class="py-10 text-center text-muted-foreground">
        O Elevate Pulse é por projeto. Abra um projeto para ver a situação.
      </CardContent>
    </Card>

    <template v-else-if="isLoading">
      <CardSkeleton :actions="2">
        <StatTilesSkeleton :count="5" class="grid-cols-2 md:grid-cols-5" />
      </CardSkeleton>

      <CardSkeleton>
        <StatTilesSkeleton :count="6" hint class="grid-cols-2 md:grid-cols-3 xl:grid-cols-6" />
        <Skeleton class="mt-3 h-[260px] w-full" />
      </CardSkeleton>

      <CardSkeleton :description="false" :rows="5" />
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
            <p class="mb-2 text-sm font-medium">{{ sessions.granularity === "hour" ? "Por hora" : "Por dia" }}</p>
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
          <CardTitle class="text-base">Páginas mais vistas {{ periodLabel }}</CardTitle>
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
          <CardTitle class="text-base">Jogos favoritados {{ periodLabel }}</CardTitle>
          <CardDescription>
            Cliques no botão de favoritar do site. Para usar em público alvo ou jornada, filtre pelo evento "favoritou".
          </CardDescription>
        </CardHeader>
        <CardContent class="pt-0">
          <p v-if="!topFavorites.length" class="py-4 text-center text-sm text-muted-foreground">
            Ninguém favoritou um jogo {{ periodLabel }}.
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

      <PulseNotificationsCard
        v-if="state.tracker && projectId"
        :project-id="projectId"
        :enabled="Boolean(state.tracker.notification_config?.enabled)"
      />

      <PulseRulesCard v-if="state.tracker && projectId" :project-id="projectId" />

      <PulseSetupCard v-if="projectId" :project-id="projectId" :tracker="state.tracker" @changed="refresh" />
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, shallowRef, watch } from "vue";
import type { DateRange } from "reka-ui";
import type { ApexOptions } from "apexcharts";
import VueApexCharts from "vue3-apexcharts";
import { useDark } from "@vueuse/core";
import { toast } from "vue-sonner";
import { CheckCircle2, CircleSlash, Clock, RefreshCw } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import SiteTracking, { type PulseList, type PulsePeriod, type SiteTrackingSessionDay, type SiteTrackingState } from "@/services/siteTracking";
import PulseRulesCard from "@/components/pulse/PulseRulesCard.vue";
import PulseLiveCard from "@/components/pulse/PulseLiveCard.vue";
import PulseNotificationsCard from "@/components/pulse/PulseNotificationsCard.vue";
import PulsePlayersSheet from "@/components/pulse/PulsePlayersSheet.vue";
import PulseSetupCard from "@/components/pulse/PulseSetupCard.vue";
import CustomDatePicker from "@/components/custom/CustomDatePicker.vue";
import CardSkeleton from "@/components/custom/skeletons/CardSkeleton.vue";
import StatTilesSkeleton from "@/components/custom/skeletons/StatTilesSkeleton.vue";

const apexchart = VueApexCharts;
const isDark = useDark();
const workspace = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();

const state = ref<SiteTrackingState | null>(null);
const isLoading = ref(true);
const isRefreshing = ref(false);
const selectedRange = shallowRef<DateRange>({ start: undefined, end: undefined });

const period = computed<PulsePeriod>(() => {
  const { start, end } = selectedRange.value ?? {};
  return start && end ? { start_date: start.toString(), end_date: end.toString() } : {};
});

const periodLabel = computed(() => {
  const { start_date: start, end_date: end } = period.value;
  if (!start || !end) return "nas últimas 24 horas";
  const short = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;
  return start === end ? `em ${short(start)}` : `de ${short(start)} a ${short(end)}`;
});

const projectId = computed(() => (workspace.isGroupWorkspace ? null : workspace.numericProjectId));
const projectName = computed(() => workspace.activeGroupProject?.name ?? "este projeto");
const topPages = computed(() => state.value?.activity?.period.top_pages ?? []);
const topFavorites = computed(() => state.value?.activity?.top_favorites ?? []);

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
        description: "O site ainda não enviou nenhum evento. Instale o código mostrado em Instalação, no fim da página.",
      };
    case "disabled":
      return {
        label: "Desativado",
        icon: CircleSlash,
        badge: "bg-muted hover:bg-muted text-foreground",
        description: "A coleta está pausada. Retome em Instalação, no fim da página.",
      };
    default:
      return {
        label: "Não instalado",
        icon: CircleSlash,
        badge: "bg-muted hover:bg-muted text-foreground",
        description: "Este projeto ainda não tem o Elevate Pulse. Ative abaixo para gerar o código do site.",
      };
  }
});

const metrics = computed(() => {
  const activity = state.value?.activity;
  if (!activity) return [];

  return [
    { label: "Visitantes", list: "visited" as PulseList, value: formatNumber(activity.period.visitors) },
    { label: "Jogadores identificados", list: "visited" as PulseList, value: formatNumber(activity.period.identified_players) },
    { label: "Visitas", list: "visited" as PulseList, value: formatNumber(activity.period.sessions) },
    { label: "Páginas vistas", list: "visited" as PulseList, value: formatNumber(activity.period.pageviews) },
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
    { label: "Sessões", list: "visited" as PulseList, value: formatNumber(data.period.sessions) },
    { label: "Sessões identificadas", list: "visited" as PulseList, value: formatNumber(data.period.identified_sessions) },
    { label: "Taxa de identificação", list: "visited" as PulseList, value: formatPercent(data.period.identification_rate), hint: "Sessões que chegaram ao login" },
    {
      label: "Sessões ativas agora",
      list: "active" as PulseList,
      value: formatNumber(data.active_now),
      hint: `${formatNumber(data.identified_active_now)} identificadas`,
    },
    { label: "Tempo médio de sessão", list: "visited" as PulseList, value: formatDuration(data.period.avg_duration_seconds) },
    {
      label: "Tempo médio identificada",
      list: "visited" as PulseList,
      value: formatDuration(data.period.avg_identified_duration_seconds),
      hint: "Com login",
    },
  ];
});

const toMinutes = (seconds: number | null) => (seconds == null ? null : Math.round((seconds / 60) * 10) / 10);

const pad = (value: number) => String(value).padStart(2, "0");
const isoDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

// Todo dia (ou hora) do período entra no eixo, com zero onde não houve sessão.
const chartDays = computed<SiteTrackingSessionDay[]>(() => {
  const data = sessions.value;
  const { start_date: start, end_date: end } = period.value;
  if (!data || !start || !end) return data?.daily ?? [];

  const byKey = new Map(data.daily.map((day) => [day.date, day]));
  const empty = (date: string) => ({ date, sessions: 0, identified_sessions: 0, avg_duration_seconds: null, avg_identified_duration_seconds: null });
  const keys: string[] = [];
  const now = new Date();

  if (data.granularity === "hour") {
    const lastHour = start === isoDay(now) ? now.getHours() : 23;
    for (let hour = 0; hour <= lastHour; hour++) keys.push(`${start} ${pad(hour)}:00`);
  } else {
    const cursor = new Date(`${start}T12:00:00`);
    const last = new Date(`${end}T12:00:00`);
    while (cursor <= last) {
      keys.push(isoDay(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  return keys.map((key) => byKey.get(key) ?? empty(key));
});

const dailyChartSeries = computed(() => {
  const days = chartDays.value;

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
    categories: chartDays.value.map((day) =>
      sessions.value?.granularity === "hour" ? `${day.date.slice(11, 13)}h` : day.date.slice(8, 10) + "/" + day.date.slice(5, 7),
    ),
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
  const live = list === "online" || list === "active";
  playersSheet.value?.open(list, path, live ? {} : period.value, periodLabel.value);
};

const fetchState = async () => {
  if (!projectId.value) {
    state.value = null;
    return;
  }

  try {
    state.value = await SiteTracking.show(projectId.value, period.value);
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

// O seletor emite o período ao montar, e é isso que faz a primeira carga.
watch(period, (next, previous) => {
  if (JSON.stringify(next) === JSON.stringify(previous)) return;
  state.value ? refresh() : load();
});
onWorkspaceChange(load);

useScreenContext(
  "Elevate Pulse: situação do script, sessões e navegação do site do projeto",
  () => ({ project_id: projectId.value ?? "" }),
  "/v1/projects/{project}/site-tracking",
);
</script>
