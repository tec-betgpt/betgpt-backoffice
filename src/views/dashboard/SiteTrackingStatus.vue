<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="space-y-0.5 mb-10">
      <h2 class="text-2xl font-bold tracking-tight">Script de rastreamento</h2>
      <p class="text-muted-foreground">
        Mostra se o script da Elevate está instalado e recebendo visitas do site de {{ projectName }}.
      </p>
    </div>

    <Card v-if="!projectId">
      <CardContent class="py-10 text-center text-muted-foreground">
        O script é por projeto. Abra um projeto para ver a situação.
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
            <div v-for="item in metrics" :key="item.label" class="rounded-lg border p-4">
              <p class="text-xs text-muted-foreground">{{ item.label }}</p>
              <p class="mt-1 text-2xl font-semibold tabular-nums">{{ item.value }}</p>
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
              <TableRow v-for="page in topPages" :key="page.path">
                <TableCell class="font-mono text-sm break-all">{{ page.path || "/" }}</TableCell>
                <TableCell class="text-right tabular-nums">{{ formatNumber(page.pageviews) }}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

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
          <dl class="grid gap-3 text-sm md:grid-cols-3">
            <div>
              <dt class="text-muted-foreground">Domínios autorizados</dt>
              <dd class="font-medium">{{ state.tracker.allowed_domains.join(", ") || "Qualquer domínio" }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Identificação do jogador logado</dt>
              <dd class="font-medium">{{ state.tracker.detects_login ? "Automática" : "Não configurada" }}</dd>
            </div>
            <div>
              <dt class="text-muted-foreground">Chave</dt>
              <dd class="font-mono text-xs break-all">{{ state.tracker.public_key }}</dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { toast } from "vue-sonner";
import { CheckCircle2, CircleSlash, Clock, Copy, RefreshCw } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import SiteTracking, { type SiteTrackingState } from "@/services/siteTracking";

const workspace = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();

const state = ref<SiteTrackingState | null>(null);
const isLoading = ref(true);
const isRefreshing = ref(false);

const projectId = computed(() => (workspace.isGroupWorkspace ? null : workspace.numericProjectId));
const projectName = computed(() => workspace.activeGroupProject?.name ?? "este projeto");
const topPages = computed(() => state.value?.activity?.last_24h.top_pages ?? []);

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
        description: "Este projeto ainda não tem o script de rastreamento. Fale com a equipe da Elevate para ativar.",
      };
  }
});

const metrics = computed(() => {
  const activity = state.value?.activity;
  if (!activity) return [];

  return [
    { label: "Visitantes (24 h)", value: formatNumber(activity.last_24h.visitors) },
    { label: "Jogadores identificados (24 h)", value: formatNumber(activity.last_24h.identified_players) },
    { label: "Visitas (24 h)", value: formatNumber(activity.last_24h.sessions) },
    { label: "Páginas vistas (24 h)", value: formatNumber(activity.last_24h.pageviews) },
    { label: "Jogadores online agora", value: formatNumber(activity.online_now) },
  ];
});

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
  "Situação do script de rastreamento do site do projeto",
  () => ({ project_id: projectId.value ?? "" }),
  "/v1/projects/{project}/site-tracking",
);
</script>
