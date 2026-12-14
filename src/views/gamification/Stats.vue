<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Download } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import StatCard from "@/components/gamification/shared/StatCard.vue";
import { Button } from "@/components/ui/button";
import { exportCsv, compactNumber, percent, points, stats as statsService, type GamificationStats, type Period } from "@/services/gamification/stats";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";

const { filterId } = useWorkspaceScope();

const loading = ref(true);
const error = ref("");
const period = ref<Period>(30);
const data = ref<GamificationStats | null>(null);

const hasWorkspace = computed(() => Boolean(filterId.value));
const general = computed(() => data.value?.general);
const maxLevelCount = computed(() =>
  Math.max(1, ...(data.value?.levelDistribution ?? []).map((row) => row.count)),
);
const maxDaily = computed(() =>
  Math.max(1, ...(data.value?.dailyActivity ?? []).map((row) => row.transactions)),
);

function shopTypeLabel(type: string) {
  const labels: Record<string, string> = {
    platform_credit: "Bônus",
    real_balance: "Saldo real",
    freespin: "Giros Grátis",
    coupon: "Cupom",
    pix: "PIX",
    gift_card: "Gift Card",
    physical: "Físico",
  };
  return labels[type] ?? type;
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    data.value = await statsService.show(filterId.value as string, period.value);
  } catch {
    error.value = "Não foi possível carregar as estatísticas.";
  } finally {
    loading.value = false;
  }
}

async function exportData() {
  if (!filterId.value) return;
  try {
    const blob = await exportCsv(filterId.value as string, period.value);
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `gamificacao-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  } catch {
    toast.error("Não foi possível exportar o CSV.");
  }
}

function setPeriod(value: string) {
  period.value = Number(value) as Period;
  void load();
}

onMounted(load);
watch(filterId, load);
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Estatísticas" description="Acompanhe o engajamento e o uso da gamificação pelos seus leads">
      <template #actions>
        <Button variant="outline" data-test="export-csv" @click="exportData">
          <Download class="mr-2 h-4 w-4" /> Exportar CSV
        </Button>
        <select
          :value="String(period)"
          data-test="period"
          class="h-9 rounded-md border border-input bg-background px-2 text-sm"
          @change="setPeriod(($event.target as HTMLSelectElement).value)"
        >
          <option value="7">Últimos 7 dias</option>
          <option value="30">Últimos 30 dias</option>
          <option value="90">Últimos 90 dias</option>
        </select>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="() => toast.info('Use o seletor de projeto no topo da tela.')" />
    <PageSkeleton v-else-if="loading" :count="8" height="h-24" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
      <button class="ml-2 underline" type="button" @click="load">Tentar novamente</button>
    </div>

    <div v-else-if="general" class="space-y-6">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Leads Engajados" :value="compactNumber(general.totalLeads)" :hint="`${compactNumber(general.activeLeads)} ativos no período`" />
        <StatCard label="XP Total Distribuído" :value="compactNumber(general.totalXp)" :hint="`Média de ${compactNumber(general.avgXp)} por lead`" />
        <StatCard label="Pontos Distribuídos" :value="compactNumber(general.totalPointsEarned)" :hint="`Gasto: ${points(general.totalPointsSpent)}`" />
        <StatCard label="Nível Médio" :value="String(general.avgLevel).replace('.', ',')" :hint="`Maior streak: ${general.maxStreak} dias`" />
        <StatCard label="Jogos Jogados" :value="compactNumber(general.totalGamesPlayed)" :hint="`${percent(general.winRate)} taxa de vitória`" />
        <StatCard label="Missões Completadas" :value="compactNumber(general.totalMissionsCompleted)" :hint="`${percent(data!.missions.completionRate)} concluídas · ${percent(data!.missions.claimRate)} resgatadas`" />
        <StatCard label="Conquistas Desbloqueadas" :value="compactNumber(general.totalBadgesEarned)" />
        <StatCard label="Compras na Loja" :value="compactNumber(data!.store.totalPurchases)" :hint="`${compactNumber(data!.store.totalRevenue)} pontos gastos`" />
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-3 text-sm font-semibold">Distribuição por Nível</h3>
          <div class="space-y-2">
            <div v-for="row in data!.levelDistribution" :key="row.level" class="flex items-center gap-2 text-xs">
              <span class="w-20 shrink-0 truncate">{{ row.levelIcon }} {{ row.levelName }}</span>
              <div class="h-2 flex-1 rounded-full bg-muted">
                <div class="h-full rounded-full" :style="{ width: `${(row.count / maxLevelCount) * 100}%`, backgroundColor: row.levelColor }" />
              </div>
              <span class="w-24 shrink-0 text-right text-muted-foreground">{{ row.count }} leads</span>
            </div>
          </div>
        </section>

        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-3 text-sm font-semibold">Top 10 Jogadores</h3>
          <ol class="space-y-2">
            <li v-for="player in data!.topPlayers" :key="player.leadId" class="flex items-center gap-2 text-xs">
              <a
                :href="`/players/${player.leadId}`"
                target="_blank"
                rel="noopener"
                class="contents"
                :title="`Abrir perfil de ${player.name}`"
              >
              <span class="w-5 text-muted-foreground">{{ player.position }}º</span>
              <div class="min-w-0 flex-1">
                <p class="truncate font-medium">{{ player.name }}</p>
                <p class="text-[11px] text-muted-foreground">Nível {{ player.level }} · {{ player.missionsCompleted }} missões</p>
              </div>
              <div class="text-right">
                <p>{{ compactNumber(player.xp) }} XP</p>
                <p class="text-[11px] text-muted-foreground">{{ compactNumber(player.points) }} pts</p>
              </div>
              </a>
            </li>
          </ol>
        </section>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-2 text-sm font-semibold">Missões</h3>
          <div class="grid grid-cols-3 gap-2 text-center text-xs">
            <div><p class="text-lg font-semibold">{{ compactNumber(data!.missions.total) }}</p><p class="text-muted-foreground">Participações</p></div>
            <div><p class="text-lg font-semibold text-emerald-400">{{ compactNumber(data!.missions.completed) }}</p><p class="text-muted-foreground">Completas</p></div>
            <div><p class="text-lg font-semibold text-amber-400">{{ compactNumber(data!.missions.claimed) }}</p><p class="text-muted-foreground">Resgatadas</p></div>
          </div>
          <div class="mt-3 space-y-2">
            <div v-for="mission in data!.missions.topMissions.slice(0, 5)" :key="mission.id" class="text-xs">
              <div class="flex items-center justify-between">
                <span class="truncate">{{ mission.icon }} {{ mission.name }}</span>
                <span class="text-muted-foreground">{{ percent(mission.completionRate) }}</span>
              </div>
              <div class="mt-1 h-1.5 rounded-full bg-muted">
                <div class="h-full rounded-full bg-sky-500" :style="{ width: `${Number(mission.completionRate)}%` }" />
              </div>
            </div>
          </div>
        </section>

        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-2 text-sm font-semibold">Conquistas</h3>
          <p class="text-xs text-muted-foreground">{{ compactNumber(data!.badges.total) }} conquistas desbloqueadas</p>
          <div class="mt-3 space-y-2">
            <div v-for="badge in data!.badges.topBadges.slice(0, 6)" :key="badge.id" class="flex items-center justify-between text-xs">
              <span class="truncate">{{ badge.icon }} {{ badge.name }} <span class="text-muted-foreground">({{ badge.rarity }})</span></span>
              <span class="text-muted-foreground">{{ badge.earned }} leads</span>
            </div>
          </div>
        </section>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-2 text-sm font-semibold">Loja</h3>
          <div class="grid grid-cols-3 gap-2 text-center text-xs">
            <div><p class="text-lg font-semibold">{{ compactNumber(data!.store.totalPurchases) }}</p><p class="text-muted-foreground">Compras</p></div>
            <div><p class="text-lg font-semibold text-emerald-400">{{ compactNumber(data!.store.completed) }}</p><p class="text-muted-foreground">Entregues</p></div>
            <div><p class="text-lg font-semibold text-amber-400">{{ compactNumber(data!.store.pending) }}</p><p class="text-muted-foreground">Pendentes</p></div>
          </div>
          <div class="mt-3 space-y-1 text-xs">
            <div v-for="row in data!.store.byType" :key="row.type" class="flex items-center justify-between">
              <span>{{ shopTypeLabel(row.type) }}</span>
              <span class="text-muted-foreground">{{ compactNumber(row.count) }} compras · {{ compactNumber(row.revenue) }} pts</span>
            </div>
          </div>
        </section>

        <section class="rounded-xl border border-border bg-card p-4">
          <h3 class="mb-2 text-sm font-semibold">Rifas</h3>
          <div class="grid grid-cols-4 gap-2 text-center text-xs">
            <div><p class="text-lg font-semibold">{{ data!.raffles.active }}</p><p class="text-muted-foreground">Ativas</p></div>
            <div><p class="text-lg font-semibold">{{ data!.raffles.completed }}</p><p class="text-muted-foreground">Sorteadas</p></div>
            <div><p class="text-lg font-semibold">{{ data!.raffles.cancelled }}</p><p class="text-muted-foreground">Canceladas</p></div>
            <div><p class="text-lg font-semibold">{{ data!.raffles.draft }}</p><p class="text-muted-foreground">Rascunhos</p></div>
          </div>
          <p class="mt-3 text-xs text-muted-foreground">
            {{ compactNumber(data!.raffles.totalTicketsSold) }} bilhetes vendidos · {{ percent(data!.raffles.sellRate) }} de venda
          </p>
          <div class="mt-2 space-y-1 text-xs">
            <div v-for="raffle in data!.raffles.topRaffles" :key="raffle.id" class="flex items-center justify-between">
              <span class="truncate">{{ raffle.name }}</span>
              <span class="text-muted-foreground">{{ raffle.ticketsSold }}/{{ raffle.totalTickets }}</span>
            </div>
          </div>
        </section>
      </div>

      <section class="rounded-xl border border-border bg-card p-4">
        <h3 class="mb-2 text-sm font-semibold">Itens Mais Vendidos</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-xs">
            <thead class="text-muted-foreground">
              <tr>
                <th class="px-2 py-1 text-left">Item</th>
                <th class="px-2 py-1 text-left">Tipo</th>
                <th class="px-2 py-1 text-right">Vendas</th>
                <th class="px-2 py-1 text-right">Receita</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in data!.store.topItems" :key="item.id" class="border-t border-border">
                <td class="px-2 py-1">{{ item.name }}</td>
                <td class="px-2 py-1 text-muted-foreground">{{ shopTypeLabel(item.type) }}</td>
                <td class="px-2 py-1 text-right">{{ item.sold }}</td>
                <td class="px-2 py-1 text-right">{{ compactNumber(item.revenue) }} pts</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="rounded-xl border border-border bg-card p-4">
        <h3 class="mb-2 text-sm font-semibold">Resumo do Período</h3>
        <p class="text-xs text-muted-foreground">Transações por dia nos últimos {{ period }} dias</p>

        <div v-if="!data!.dailyActivity.length" class="py-4 text-center text-xs text-muted-foreground">
          Sem movimentação no período.
        </div>
        <div v-else class="mt-3 flex h-32 items-end gap-1">
          <div
            v-for="day in data!.dailyActivity"
            :key="day.date"
            class="flex-1 rounded-t bg-sky-500/70"
            :style="{ height: `${(day.transactions / maxDaily) * 100}%` }"
            :title="`${day.date}: ${day.transactions} transações`"
          />
        </div>
      </section>
    </div>
  </div>
</template>
