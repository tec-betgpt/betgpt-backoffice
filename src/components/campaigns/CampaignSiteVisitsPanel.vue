<template>
  <div v-if="data && (data.bridge_ready || data.visits > 0)" class="rounded-lg border bg-card shadow-sm">
    <div class="flex items-center gap-2 border-b px-4 py-2.5">
      <Radar class="size-4 text-violet-500" />
      <h3 class="text-sm font-semibold">Visitas no site</h3>
      <GlossaryTooltipComponent
        description="Cliques nos links da campanha que viraram visita no site, segundo o Elevate Pulse. Vale para os domínios configurados na instalação do Pulse."
        class="-my-2"
      />
    </div>

    <div class="grid grid-cols-2 gap-2 p-3 md:grid-cols-3 xl:grid-cols-6">
      <div
        v-for="item in kpis"
        :key="item.label"
        class="rounded-md border border-border/50 bg-muted/15 px-3 py-2 dark:bg-muted/40"
        :title="item.tooltip"
      >
        <div class="truncate text-xs text-muted-foreground">{{ item.label }}</div>
        <div class="text-lg font-bold tabular-nums">{{ item.value }}</div>
        <div class="truncate text-[11px] text-muted-foreground">{{ item.hint || "&nbsp;" }}</div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Radar } from "lucide-vue-next";
import GlossaryTooltipComponent from "@/components/custom/GlossaryTooltipComponent.vue";
import type { CampaignSiteVisits } from "@/contracts/campaigns";
import { getCampaignSiteVisits } from "@/services/campaigns";

const props = defineProps<{
  campaignId: number;
}>();

const data = ref<CampaignSiteVisits | null>(null);

const kpis = computed(() => {
  const visits = data.value;
  if (!visits) return [];

  return [
    {
      label: "Cliques",
      value: formatCount(visits.clicks),
      hint: "",
      tooltip: "Cliques nos links rastreados da campanha.",
    },
    {
      label: "Visitas",
      value: formatCount(visits.visits),
      hint: visits.clicks ? `${formatPercent((visits.clicks_with_visit / visits.clicks) * 100)} dos cliques` : "",
      tooltip: "Sessões no site abertas a partir dos cliques. O percentual conta os cliques que chegaram ao site com o Pulse carregado.",
    },
    {
      label: "Logados",
      value: formatCount(visits.identified_visits),
      hint: `${formatCount(visits.players)} ${visits.players === 1 ? "jogador" : "jogadores"}`,
      tooltip: "Visitas em que o jogador estava logado ou fez login durante a sessão.",
    },
    {
      label: "Destinatários",
      value: formatCount(visits.recipients),
      hint: "",
      tooltip: "Destinatários diferentes da campanha que visitaram o site.",
    },
    {
      label: "Tempo médio",
      value: formatDuration(visits.avg_duration_seconds),
      hint: "",
      tooltip: "Tempo médio de sessão das visitas da campanha.",
    },
    {
      label: "Páginas por visita",
      value: visits.avg_pageviews === null ? "—" : new Intl.NumberFormat("pt-BR").format(visits.avg_pageviews),
      hint: "",
      tooltip: "Média de páginas vistas em cada visita da campanha.",
    },
  ];
});

onMounted(load);

async function load() {
  try {
    data.value = await getCampaignSiteVisits(props.campaignId);
  } catch {
    data.value = null;
  }
}

defineExpose({ refresh: load });

function formatCount(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatPercent(value: number) {
  return `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value)}%`;
}

function formatDuration(seconds: number | null) {
  if (seconds === null) return "—";
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}min ${String(seconds % 60).padStart(2, "0")}s`;
}
</script>
