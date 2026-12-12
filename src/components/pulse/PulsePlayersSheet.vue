<template>
  <Sheet v-model:open="isOpen">
    <SheetContent side="right" class="w-full overflow-y-auto sm:max-w-3xl">
      <SheetHeader>
        <SheetTitle>{{ title }}</SheetTitle>
        <SheetDescription>{{ description }}</SheetDescription>
      </SheetHeader>

      <div class="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p class="text-sm text-muted-foreground">
          <template v-if="meta">{{ formatNumber(meta.total) }} jogador(es)</template>
        </p>
        <div class="flex gap-2">
          <Button size="sm" variant="outline" :disabled="isLoading" @click="load(meta?.current_page ?? 1)">
            <Spinner v-if="isLoading" class="size-4" />
            <RefreshCw v-else class="size-4" />
            Atualizar
          </Button>
          <Button v-if="meta?.total" size="sm" variant="outline" @click="sendToList">
            <Send class="size-4" />
            Enviar pop-up
          </Button>
          <Button v-if="canCreateAudience" size="sm" @click="createAudience">
            <UsersRound class="size-4" />
            Criar público
          </Button>
        </div>
      </div>

      <div class="mt-4 rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Jogador</TableHead>
              <TableHead>{{ list === "visited" ? "Última sessão" : "Página atual" }}</TableHead>
              <TableHead class="text-right">{{ statsHeader }}</TableHead>
              <TableHead class="w-[1%]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="isLoading && !players.length">
              <TableRow v-for="n in 5" :key="n">
                <TableCell colspan="4"><Skeleton class="h-8 w-full" /></TableCell>
              </TableRow>
            </template>
            <TableRow v-else-if="!players.length">
              <TableCell colspan="4" class="py-10 text-center text-muted-foreground">Nenhum jogador identificado.</TableCell>
            </TableRow>
            <TableRow v-for="player in players" :key="player.player_id">
              <TableCell>
                <component
                  :is="canOpenPlayer ? RouterLink : 'span'"
                  v-bind="canOpenPlayer ? { to: { name: 'clients.show', params: { id: player.player_id } } } : {}"
                  class="font-medium"
                  :class="canOpenPlayer ? 'hover:underline' : ''"
                >
                  {{ player.name || `Jogador #${player.player_id}` }}
                </component>
                <p class="text-xs text-muted-foreground">
                  {{ [player.email, player.phone].filter(Boolean).join(" · ") || "Sem contato" }}
                </p>
              </TableCell>
              <TableCell>
                <template v-if="player.session">
                  <div class="flex items-center gap-2">
                    <span
                      class="size-2 shrink-0 rounded-full"
                      :class="player.session.active ? 'bg-green-500' : 'bg-muted-foreground/40'"
                      :title="player.session.active ? 'No site agora' : 'Fora do site'"
                    />
                    <span class="font-mono text-xs break-all">{{ player.current_page?.path || "—" }}</span>
                  </div>
                  <p class="mt-1 text-xs text-muted-foreground">
                    {{ player.session.active ? "No site há" : "Ficou" }} {{ formatDuration(player.session.duration_seconds) }}
                    · último sinal {{ formatRelative(player.session.last_activity_at) }}
                    <template v-if="player.session.utm_source"> · {{ player.session.utm_source }}</template>
                  </p>
                </template>
                <span v-else class="text-xs text-muted-foreground">Sem sessão no site</span>
              </TableCell>
              <TableCell class="text-right tabular-nums">{{ statsValue(player) }}</TableCell>
              <TableCell>
                <Button variant="ghost" size="icon" title="Enviar pop-up para este jogador" @click="sendToPlayer(player)">
                  <Send class="size-4" />
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div v-if="meta && meta.last_page > 1" class="mt-4 flex items-center justify-end gap-2">
        <Button size="sm" variant="outline" :disabled="isLoading || meta.current_page <= 1" @click="load(meta.current_page - 1)">
          Anterior
        </Button>
        <span class="text-sm text-muted-foreground">{{ meta.current_page }} de {{ meta.last_page }}</span>
        <Button
          size="sm"
          variant="outline"
          :disabled="isLoading || meta.current_page >= meta.last_page"
          @click="load(meta.current_page + 1)"
        >
          Próxima
        </Button>
      </div>
    </SheetContent>
  </Sheet>

  <PulseSendPopupDialog ref="sendDialog" :project-id="projectId" />
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRouter } from "vue-router";
import { toast } from "vue-sonner";
import { RefreshCw, Send, UsersRound } from "lucide-vue-next";
import PulseSendPopupDialog from "@/components/pulse/PulseSendPopupDialog.vue";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuthStore } from "@/stores/auth";
import SiteTracking, { type PulseList, type PulsePeriod, type PulsePlayer, type PulsePlayersPage } from "@/services/siteTracking";

const props = defineProps<{ projectId: number }>();

const router = useRouter();
const authStore = useAuthStore();

const isOpen = ref(false);
const isLoading = ref(false);
const list = ref<PulseList>("online");
const path = ref<string | null>(null);
const period = ref<PulsePeriod>({});
const periodLabel = ref("nas últimas 24 horas");
const players = ref<PulsePlayer[]>([]);
const meta = ref<PulsePlayersPage["meta"] | null>(null);

const hasPermission = (name: string) =>
  Boolean((authStore.user as any)?.roles?.some((role: any) => role.permissions?.some((p: any) => p.name === name)));
const canOpenPlayer = hasPermission("player-registrations");
const canCreateAudience = hasPermission("view-segments");

const LISTS: Record<PulseList, { title: string; description: string }> = {
  online: {
    title: "Jogadores online agora",
    description: "Quem está com o site aberto, com a página em que está agora.",
  },
  active: {
    title: "Sessões ativas agora",
    description: "Jogadores logados com sessão ativa nos últimos 3 minutos.",
  },
  visited: {
    title: "Jogadores no site",
    description: "Só quem fez login aparece aqui; visitantes sem login não têm nome.",
  },
  page: { title: "", description: "Jogadores logados que viram esta página." },
};

const title = computed(() => {
  if (list.value === "page") return `Quem viu ${path.value || "/"} ${periodLabel.value}`;
  return list.value === "visited" ? `${LISTS.visited.title} ${periodLabel.value}` : LISTS[list.value].title;
});
const description = computed(() => LISTS[list.value].description);
const statsHeader = computed(() => ({ online: "Na sessão", active: "Na sessão", visited: "Sessões · tempo", page: "Visualizações" })[list.value]);

const formatNumber = (value: number) => new Intl.NumberFormat("pt-BR").format(value);

const formatDuration = (seconds: number | null | undefined) => {
  if (seconds == null) return "—";
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

const formatRelative = (value: string | null) => {
  if (!value) return "—";
  const seconds = Math.max(0, Math.round((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 60) return "agora";
  if (seconds < 3600) return `há ${Math.floor(seconds / 60)} min`;
  if (seconds < 86400) return `há ${Math.floor(seconds / 3600)} h`;
  return new Date(value).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};

const statsValue = (player: PulsePlayer) => {
  if (list.value === "visited") {
    return `${formatNumber(player.stats.sessions ?? 0)} · ${formatDuration(player.stats.seconds ?? 0)}`;
  }
  if (list.value === "page") return formatNumber(player.stats.views ?? 0);
  return formatDuration(player.session?.duration_seconds);
};

const load = async (page = 1) => {
  isLoading.value = true;
  try {
    const result = await SiteTracking.players(props.projectId, { list: list.value, path: path.value, page, per_page: 20, ...period.value });
    players.value = result.data;
    meta.value = result.meta;
  } catch (error) {
    const message = (error as any)?.response?.data?.message;
    toast.error("Erro", { description: message || "Não foi possível carregar os jogadores." });
  } finally {
    isLoading.value = false;
  }
};

const open = (nextList: PulseList, nextPath: string | null = null, nextPeriod: PulsePeriod = {}, nextPeriodLabel = "nas últimas 24 horas") => {
  list.value = nextList;
  path.value = nextPath;
  period.value = nextPeriod;
  periodLabel.value = nextPeriodLabel;
  players.value = [];
  meta.value = null;
  isOpen.value = true;
  load(1);
};

// Mesmos critérios da lista, nos filtros que o Público alvo já tem.
const audiencePrefill = () => {
  switch (list.value) {
    case "online":
    case "active":
      return {
        name: "Online agora (Elevate Pulse)",
        conditions: [{ field: "user_property:is_online", operator: "equals", value: "true" }],
      };
    case "visited":
      return {
        name: "No site nas últimas 24 h (Elevate Pulse)",
        conditions: [{ field: "event:site_last_visit", operator: "on_or_after", value: "-1" }],
      };
    default:
      return {
        name: `Viu ${path.value || "/"} nas últimas 24 h (Elevate Pulse)`,
        conditions: [{ field: "event:site_visited_page_1d", operator: "equals", value: path.value || "/" }],
      };
  }
};

const sendDialog = ref<InstanceType<typeof PulseSendPopupDialog> | null>(null);

const sendToList = () => {
  sendDialog.value?.open({
    target: "list",
    list: list.value,
    path: path.value,
    ...period.value,
    label: `Para os ${formatNumber(meta.value?.total ?? 0)} jogador(es) desta lista: ${title.value.toLowerCase()}.`,
  });
};

const sendToPlayer = (player: PulsePlayer) => {
  sendDialog.value?.open({
    target: "players",
    player_ids: [player.player_id],
    label: `Para ${player.name || `o jogador #${player.player_id}`}.`,
  });
};

const createAudience = () => {
  isOpen.value = false;
  router.push({ name: "target-audiences", query: { prefill: JSON.stringify(audiencePrefill()) } });
};

defineExpose({ open });
</script>
