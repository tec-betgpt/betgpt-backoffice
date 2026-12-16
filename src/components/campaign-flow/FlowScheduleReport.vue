<template>
  <Card>
    <CardHeader>
      <CardTitle>Relatório da jornada por horário</CardTitle>
      <CardDescription>
        Rodadas e mensagens no Telegram no período, no horário de Brasília. O histórico das rodadas fica guardado por
        {{ report?.retention_days ?? 30 }} dias.
      </CardDescription>
    </CardHeader>
    <CardContent class="space-y-6">
      <div class="flex flex-wrap items-end gap-3">
        <div class="space-y-1">
          <Label for="schedule-report-start" class="text-xs">De</Label>
          <Input id="schedule-report-start" v-model="startDate" type="date" class="h-9 w-[150px]" />
        </div>
        <div class="space-y-1">
          <Label for="schedule-report-end" class="text-xs">Até</Label>
          <Input id="schedule-report-end" v-model="endDate" type="date" class="h-9 w-[150px]" />
        </div>
        <Button size="sm" class="h-9" :disabled="loading" @click="load">
          {{ loading ? "Carregando..." : "Atualizar" }}
        </Button>
      </div>

      <p v-if="errorMessage" class="text-sm text-destructive">{{ errorMessage }}</p>

      <template v-if="report">
        <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div v-for="item in kpis" :key="item.label" class="rounded-md border border-border p-3">
            <div class="text-xs text-muted-foreground">{{ item.label }}</div>
            <div class="mt-1 text-lg font-semibold" :class="item.alert ? 'text-destructive' : ''">{{ item.value }}</div>
            <div v-if="item.hint" class="text-[11px] text-muted-foreground">{{ item.hint }}</div>
          </div>
        </div>

        <section class="space-y-2">
          <h4 class="text-sm font-medium">Por grupo</h4>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Grupo</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead class="text-right">Enviadas</TableHead>
                <TableHead class="text-right">Falhas</TableHead>
                <TableHead>Último envio</TableHead>
                <TableHead>Última falha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="group in report.groups" :key="group.id">
                <TableCell>
                  <div class="font-medium">{{ group.name }}</div>
                  <div v-if="group.bot" class="text-xs text-muted-foreground">@{{ group.bot.username }}</div>
                </TableCell>
                <TableCell>
                  <Badge :variant="groupStatus(group).variant" class="whitespace-nowrap">{{ groupStatus(group).label }}</Badge>
                  <div v-if="group.last_error && !group.can_post" class="mt-1 max-w-[220px] text-xs text-muted-foreground">
                    {{ group.last_error }}
                  </div>
                </TableCell>
                <TableCell class="text-right">{{ formatCount(group.sent) }}</TableCell>
                <TableCell class="text-right" :class="group.failed ? 'text-destructive' : ''">{{ formatCount(group.failed) }}</TableCell>
                <TableCell class="whitespace-nowrap text-sm">{{ formatMoment(group.last_sent_at) }}</TableCell>
                <TableCell class="text-sm">
                  <template v-if="group.last_failure_at">
                    <div class="whitespace-nowrap">{{ formatMoment(group.last_failure_at) }}</div>
                    <div class="max-w-[240px] text-xs text-muted-foreground">{{ group.last_failure }}</div>
                  </template>
                  <span v-else class="text-muted-foreground">—</span>
                </TableCell>
              </TableRow>
              <CustomTableEmpty v-if="!report.groups.length" :colspan="6" title="Nenhum grupo no fluxo" />
            </TableBody>
          </Table>
        </section>

        <section class="space-y-2">
          <h4 class="text-sm font-medium">Por hora do dia</h4>
          <div class="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
            <div
              v-for="hour in report.hourly"
              :key="hour.hour"
              class="rounded-md border border-border px-2 py-1.5"
              :class="hour.runs ? '' : 'opacity-50'"
              :title="`${hour.hour}h: ${hour.runs} rodadas, ${hour.sent} mensagens`"
            >
              <div class="text-[11px] text-muted-foreground">{{ String(hour.hour).padStart(2, "0") }}h</div>
              <div class="text-sm font-semibold">{{ formatCount(hour.runs) }}</div>
              <div class="mt-1 h-1 rounded-full bg-muted">
                <div class="h-1 rounded-full bg-primary" :style="{ width: `${barWidth(hour.runs)}%` }" />
              </div>
            </div>
          </div>
          <p class="text-[11px] text-muted-foreground">Rodadas iniciadas em cada hora, somando os dias do período.</p>
        </section>

        <section class="space-y-2">
          <h4 class="text-sm font-medium">Por dia</h4>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Dia</TableHead>
                <TableHead class="text-right">Rodadas</TableHead>
                <TableHead class="text-right">Enviadas</TableHead>
                <TableHead class="text-right">Falhas</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-for="day in report.daily" :key="day.date">
                <TableCell>{{ formatDay(day.date) }}</TableCell>
                <TableCell class="text-right">{{ formatCount(day.runs) }}</TableCell>
                <TableCell class="text-right">{{ formatCount(day.sent) }}</TableCell>
                <TableCell class="text-right" :class="day.failed ? 'text-destructive' : ''">{{ formatCount(day.failed) }}</TableCell>
              </TableRow>
              <CustomTableEmpty v-if="!report.daily.length" :colspan="4" title="Nenhum dia no período" />
            </TableBody>
          </Table>
        </section>

        <section v-if="report.links.length" class="space-y-2">
          <h4 class="text-sm font-medium">Cliques nos links</h4>
          <ul class="space-y-1 text-sm">
            <li v-for="link in report.links" :key="link.id" class="flex items-center justify-between gap-3 rounded-md border border-border px-3 py-2">
              <span class="truncate">{{ link.short_url }}</span>
              <span class="whitespace-nowrap font-medium">{{ formatCount(link.clicks) }} {{ link.clicks === 1 ? "clique" : "cliques" }}</span>
            </li>
          </ul>
          <p class="text-[11px] text-muted-foreground">Conta todos os cliques do link no período, mesmo os que vieram de fora desta jornada.</p>
        </section>
      </template>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import { computed, onMounted, ref } from "vue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { FlowScheduleReport, FlowScheduleReportGroup } from "@/contracts/campaignFlow";
import { getFlowScheduleReport } from "@/services/campaigns";

const props = defineProps<{
  campaignId: number;
}>();

const report = ref<FlowScheduleReport | null>(null);
const loading = ref(false);
const errorMessage = ref("");
const endDate = ref(saoPauloDate(new Date()));
const startDate = ref(saoPauloDate(new Date(Date.now() - 6 * 86400000)));

const kpis = computed(() => {
  const totals = report.value?.totals;
  if (!totals) return [];

  return [
    {
      label: "Rodadas",
      value: formatCount(totals.runs),
      hint: `${formatCount(totals.completed)} concluídas · ${formatCount(totals.open)} em andamento · ${formatCount(totals.failed)} com falha`,
      alert: false,
    },
    { label: "Mensagens enviadas", value: formatCount(totals.sent), hint: "sinais e respostas, somando os grupos", alert: false },
    { label: "Falhas de envio", value: formatCount(totals.send_failures), hint: "por grupo", alert: totals.send_failures > 0 },
    { label: "Cliques no link", value: formatCount(totals.link_clicks), hint: report.value?.links.length ? "" : "nenhum link rastreado nos nós", alert: false },
  ];
});

const maxRuns = computed(() => Math.max(1, ...(report.value?.hourly.map((hour) => hour.runs) ?? [0])));

onMounted(load);

async function load() {
  loading.value = true;
  errorMessage.value = "";

  try {
    report.value = await getFlowScheduleReport(props.campaignId, { start_date: startDate.value, end_date: endDate.value });
  } catch (error) {
    const response = (error as { response?: { data?: { message?: string } } })?.response;
    errorMessage.value = response?.data?.message || "Não foi possível carregar o relatório.";
  } finally {
    loading.value = false;
  }
}

function groupStatus(group: FlowScheduleReportGroup): { label: string; variant: "default" | "secondary" | "destructive" | "outline" } {
  if (!group.exists) return { label: "Removido da Elevate", variant: "outline" };
  if (group.bot?.status === "invalid") return { label: "Bot com token inválido", variant: "destructive" };
  if (!group.can_post) return { label: "Bot não pode postar", variant: "destructive" };
  if (!group.in_flow) return { label: "Fora do fluxo", variant: "secondary" };
  return { label: "Postando", variant: "default" };
}

function barWidth(runs: number) {
  return Math.round((runs / maxRuns.value) * 100);
}

function saoPauloDate(date: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(date);
}

function formatDay(value: string) {
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

function formatMoment(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatCount(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}
</script>
