<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useDark } from "@vueuse/core";
import type { ApexOptions } from "apexcharts";
import VueApexCharts from "vue3-apexcharts";
import {
  Activity,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ServerCog,
  Users,
  Wrench,
} from "lucide-vue-next";
import McpUsageService, {
  EMPTY_MCP_USAGE_STATS,
  type McpUsageParams,
  type McpUsageResponse,
  type McpUsageStatus,
} from "@/services/mcpUsage";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const apexchart = VueApexCharts;
const isDark = useDark();

const filters = reactive({
  days: "30",
  user_id: "",
  filter: "",
  tool: "",
  status: "",
});

const loading = ref(true);
const hasError = ref(false);
let requestSeq = 0;

function emptyResponse(): McpUsageResponse {
  return {
    items: [],
    pagination: { current_page: 1, last_page: 1, per_page: 25, total: 0 },
    stats: { ...EMPTY_MCP_USAGE_STATS },
    series: [],
    by_tool: [],
    by_user: [],
    by_project: [],
    options: { tools: [], filters: [], users: [] },
  };
}

const data = ref<McpUsageResponse>(emptyResponse());

async function load(page = 1) {
  const seq = ++requestSeq;
  loading.value = true;
  hasError.value = false;

  try {
    const params: McpUsageParams = {
      days: Number(filters.days) || 30,
      page,
      per_page: 25,
    };

    if (filters.user_id) params.user_id = Number(filters.user_id);
    if (filters.filter) params.filter = filters.filter;
    if (filters.tool) params.tool = filters.tool;
    if (filters.status) params.status = filters.status as McpUsageStatus;

    const result = await McpUsageService.list(params);
    if (seq !== requestSeq) return;
    data.value = result;
  } catch {
    if (seq === requestSeq) hasError.value = true;
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
}

watch(
  () => [filters.days, filters.user_id, filters.filter, filters.tool, filters.status],
  () => load(1),
);

onMounted(() => load(1));

const chartSeries = computed(() => [
  {
    name: "Chamadas",
    type: "bar",
    data: data.value.series.map((item) => item.calls),
  },
]);

const chartOptions = computed<ApexOptions>(() => ({
  chart: {
    animations: { enabled: false },
    toolbar: { show: false },
    zoom: { enabled: false },
  },
  theme: { mode: isDark.value ? "dark" : "light" },
  colors: ["#3b82f6"],
  dataLabels: { enabled: false },
  plotOptions: {
    bar: { borderRadius: 4, columnWidth: "55%" },
  },
  grid: { borderColor: "hsl(var(--border))", strokeDashArray: 4 },
  legend: { show: false },
  tooltip: { shared: false, intersect: false },
  xaxis: {
    categories: data.value.series.map((item) => formatShortDate(item.date)),
    labels: {
      rotate: -45,
      style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
    },
    axisBorder: { color: "hsl(var(--border))" },
    axisTicks: { color: "hsl(var(--border))" },
  },
  yaxis: {
    labels: {
      formatter: (value) => formatNumber(Number(value)),
      style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
    },
    min: 0,
    forceNiceScale: true,
  },
}));

const numberFormatter = new Intl.NumberFormat("pt-BR");

function formatNumber(value: number | null | undefined) {
  return numberFormatter.format(Number.isFinite(Number(value)) ? Number(value) : 0);
}

function formatPercent(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return `${Number(value).toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}%`;
}

function formatDuration(value: number | null | undefined) {
  if (value === null || value === undefined) return "—";
  return `${formatNumber(value)} ms`;
}

function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatShortDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function workspaceTypeLabel(type: string) {
  switch (type) {
    case "project":
      return "Projeto";
    case "group":
      return "Grupo";
    case "all":
      return "Todos";
    case "none":
      return "Sem filtro";
    default:
      return "Outro";
  }
}
</script>

<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div class="space-y-0.5">
        <div class="flex items-center gap-2">
          <ServerCog class="size-6" />
          <h2 class="text-2xl font-bold tracking-tight">Uso do MCP</h2>
        </div>
        <p class="text-muted-foreground">
          Visão global de quem está usando o MCP, quais projetos/grupos e ferramentas são acionados.
        </p>
      </div>

      <Button variant="outline" size="sm" :disabled="loading" @click="load(data.pagination.current_page)">
        <RefreshCw :class="['mr-2 h-4 w-4', loading ? 'animate-spin' : '']" />
        Atualizar
      </Button>
    </div>

    <Alert v-if="hasError" variant="destructive">
      <AlertTriangle class="h-4 w-4" />
      <AlertTitle>Falha ao carregar o uso do MCP</AlertTitle>
      <AlertDescription class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <span>Não foi possível carregar os dados de uso do MCP.</span>
        <Button variant="outline" size="sm" :disabled="loading" @click="load(1)">
          Tentar novamente
        </Button>
      </AlertDescription>
    </Alert>

    <Card>
      <CardContent class="p-4">
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <div class="space-y-1.5">
            <Label for="mcp-days">Período</Label>
            <select
              id="mcp-days"
              v-model="filters.days"
              class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="90">Últimos 90 dias</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <Label for="mcp-user">Usuário</Label>
            <select
              id="mcp-user"
              v-model="filters.user_id"
              class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Todos os usuários</option>
              <option v-for="user in data.options.users" :key="user.id ?? user.name" :value="String(user.id ?? '')">
                {{ user.name }}
              </option>
            </select>
          </div>

          <div class="space-y-1.5">
            <Label for="mcp-project">Projeto / Grupo</Label>
            <select
              id="mcp-project"
              v-model="filters.filter"
              class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Todos os projetos/grupos</option>
              <option v-for="item in data.options.filters" :key="item.filter_id" :value="item.filter_id">
                {{ item.label }}
              </option>
            </select>
          </div>

          <div class="space-y-1.5">
            <Label for="mcp-tool">Ferramenta</Label>
            <select
              id="mcp-tool"
              v-model="filters.tool"
              class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Todas as ferramentas</option>
              <option v-for="tool in data.options.tools" :key="tool" :value="tool">
                {{ tool }}
              </option>
            </select>
          </div>

          <div class="space-y-1.5">
            <Label for="mcp-status">Status</Label>
            <select
              id="mcp-status"
              v-model="filters.status"
              class="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Todos</option>
              <option value="success">Sucesso</option>
              <option value="error">Erro</option>
            </select>
          </div>
        </div>
      </CardContent>
    </Card>

    <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium">Chamadas</CardTitle>
          <Activity class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ formatNumber(data.stats.calls) }}</div>
          <p class="text-xs text-muted-foreground">
            {{ formatNumber(data.stats.successes) }} sucesso(s) · {{ formatNumber(data.stats.failures) }} falha(s)
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium">Usuários ativos</CardTitle>
          <Users class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ formatNumber(data.stats.active_users) }}</div>
          <p class="text-xs text-muted-foreground">Usuários que chamaram ferramentas no período</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium">Ferramentas usadas</CardTitle>
          <Wrench class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ formatNumber(data.stats.tools_used) }}</div>
          <p class="text-xs text-muted-foreground">Ferramentas distintas acionadas</p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle class="text-sm font-medium">Taxa de sucesso</CardTitle>
          <Activity class="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div class="text-2xl font-bold">{{ formatPercent(data.stats.success_rate) }}</div>
          <p class="text-xs text-muted-foreground">
            Duração média: {{ formatDuration(data.stats.avg_duration_ms) }}
          </p>
        </CardContent>
      </Card>
    </div>

    <div class="grid gap-4 xl:grid-cols-3">
      <Card class="xl:col-span-2">
        <CardHeader class="pb-2">
          <CardTitle>Chamadas por dia</CardTitle>
          <p class="text-sm text-muted-foreground">Volume diário de chamadas ao MCP no período.</p>
        </CardHeader>
        <CardContent>
          <apexchart
            v-if="data.series.length"
            type="bar"
            height="240"
            :options="chartOptions"
            :series="chartSeries"
          />
          <div v-else class="flex h-[240px] items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
            Sem dados no período
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="pb-2">
          <CardTitle>Por ferramenta</CardTitle>
          <p class="text-sm text-muted-foreground">Quais ferramentas foram mais usadas.</p>
        </CardHeader>
        <CardContent>
          <div class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ferramenta</TableHead>
                  <TableHead class="text-right">Chamadas</TableHead>
                  <TableHead class="text-right">Falhas</TableHead>
                  <TableHead class="text-right">Média</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="item in data.by_tool" :key="item.tool">
                  <TableCell class="font-medium">{{ item.tool }}</TableCell>
                  <TableCell class="text-right">{{ formatNumber(item.calls) }}</TableCell>
                  <TableCell class="text-right">{{ formatNumber(item.failures) }}</TableCell>
                  <TableCell class="text-right">{{ formatDuration(item.avg_duration_ms) }}</TableCell>
                </TableRow>
                <TableRow v-if="!loading && data.by_tool.length === 0">
                  <TableCell colspan="4" class="py-6 text-center text-sm text-muted-foreground">
                    Sem dados no período
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>

    <div class="grid gap-4 xl:grid-cols-2">
      <Card>
        <CardHeader class="pb-2">
          <CardTitle>Por usuário</CardTitle>
          <p class="text-sm text-muted-foreground">Quem está usando o MCP e quanto.</p>
        </CardHeader>
        <CardContent>
          <div class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Usuário</TableHead>
                  <TableHead class="text-right">Chamadas</TableHead>
                  <TableHead class="text-right">Falhas</TableHead>
                  <TableHead class="text-right">Último uso</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="item in data.by_user" :key="`${item.user_id}-${item.main_api_user_id}`">
                  <TableCell>
                    <div class="font-medium">{{ item.name }}</div>
                    <div v-if="item.email" class="text-xs text-muted-foreground">{{ item.email }}</div>
                  </TableCell>
                  <TableCell class="text-right">{{ formatNumber(item.calls) }}</TableCell>
                  <TableCell class="text-right">{{ formatNumber(item.failures) }}</TableCell>
                  <TableCell class="text-right whitespace-nowrap">{{ formatDateTime(item.last_used_at) }}</TableCell>
                </TableRow>
                <TableRow v-if="!loading && data.by_user.length === 0">
                  <TableCell colspan="4" class="py-6 text-center text-sm text-muted-foreground">
                    Sem dados no período
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="pb-2">
          <CardTitle>Por projeto / grupo</CardTitle>
          <p class="text-sm text-muted-foreground">Requisições agrupadas pelo filtro usado em cada chamada.</p>
        </CardHeader>
        <CardContent>
          <div class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Projeto / Grupo</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead class="text-right">Chamadas</TableHead>
                  <TableHead class="text-right">Falhas</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="item in data.by_project" :key="item.filter_id ?? 'none'">
                  <TableCell class="font-medium">{{ item.label }}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{{ workspaceTypeLabel(item.type) }}</Badge>
                  </TableCell>
                  <TableCell class="text-right">{{ formatNumber(item.calls) }}</TableCell>
                  <TableCell class="text-right">{{ formatNumber(item.failures) }}</TableCell>
                </TableRow>
                <TableRow v-if="!loading && data.by_project.length === 0">
                  <TableCell colspan="4" class="py-6 text-center text-sm text-muted-foreground">
                    Sem dados no período
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>

    <Card>
      <CardHeader class="pb-2">
        <CardTitle>Requisições recentes</CardTitle>
        <p class="text-sm text-muted-foreground">
          Últimas chamadas registradas com usuário, projeto/grupo, ferramenta, status e duração.
        </p>
      </CardHeader>
      <CardContent class="space-y-4">
        <div v-if="loading && data.items.length === 0" class="space-y-2">
          <Skeleton v-for="item in 6" :key="item" class="h-10 w-full" />
        </div>
        <div v-else class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data/hora</TableHead>
                <TableHead>Usuário</TableHead>
                <TableHead>Projeto / Grupo</TableHead>
                <TableHead>Ferramenta</TableHead>
                <TableHead>Status</TableHead>
                <TableHead class="text-right">Duração</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Erro</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="item in data.items" :key="item.id">
                <TableCell class="whitespace-nowrap">{{ formatDateTime(item.occurred_at) }}</TableCell>
                <TableCell>
                  <div class="font-medium">{{ item.user.name }}</div>
                  <div v-if="item.user.email" class="text-xs text-muted-foreground">{{ item.user.email }}</div>
                </TableCell>
                <TableCell>
                  <div>{{ item.workspace.label }}</div>
                  <div class="text-xs text-muted-foreground">{{ workspaceTypeLabel(item.workspace.type) }}</div>
                </TableCell>
                <TableCell class="font-medium">{{ item.tool }}</TableCell>
                <TableCell>
                  <Badge :variant="item.status === 'success' ? 'secondary' : 'destructive'">
                    {{ item.status === "success" ? "Sucesso" : "Erro" }}
                  </Badge>
                </TableCell>
                <TableCell class="text-right whitespace-nowrap">{{ formatDuration(item.duration_ms) }}</TableCell>
                <TableCell class="max-w-[180px] truncate" :title="item.client ?? ''">{{ item.client ?? "—" }}</TableCell>
                <TableCell class="max-w-[280px] truncate" :title="item.error ?? ''">{{ item.error ?? "—" }}</TableCell>
              </TableRow>
              <TableRow v-if="!loading && data.items.length === 0">
                <TableCell colspan="8" class="py-8 text-center text-sm text-muted-foreground">
                  Nenhuma requisição encontrada no período.
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>

        <div class="flex flex-col gap-3 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>
            Página {{ data.pagination.current_page }} de {{ data.pagination.last_page }} · {{ formatNumber(data.pagination.total) }} requisição(ões)
          </span>
          <div class="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              :disabled="loading || data.pagination.current_page <= 1"
              @click="load(data.pagination.current_page - 1)"
            >
              <ChevronLeft class="mr-1 h-4 w-4" />
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              :disabled="loading || data.pagination.current_page >= data.pagination.last_page"
              @click="load(data.pagination.current_page + 1)"
            >
              Próxima
              <ChevronRight class="ml-1 h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
</template>
