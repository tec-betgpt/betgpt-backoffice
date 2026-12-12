<template>
  <Card v-if="profile || isLoading" class="shadow-sm border-none md:border">
    <CardHeader class="pb-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle class="flex items-center gap-2 text-lg md:text-xl">
            <Radar class="h-5 w-5 text-slate-400" />
            No site (Elevate Pulse)
          </CardTitle>
          <CardDescription class="text-xs">O que o jogador fez no site nos últimos {{ profile?.days ?? 30 }} dias.</CardDescription>
        </div>
        <Badge v-if="profile?.summary.is_online" class="gap-1 bg-emerald-600 hover:bg-emerald-600">
          <span class="size-2 rounded-full bg-white" />
          No site agora
        </Badge>
      </div>
    </CardHeader>
    <CardContent class="space-y-4 p-2 pt-0 md:p-6 md:pt-0">
      <div v-if="isLoading" class="space-y-4">
        <StatTilesSkeleton class="grid-cols-2 gap-3 md:grid-cols-4" />
        <Skeleton class="h-9 w-full max-w-lg" />
        <Skeleton v-for="i in 4" :key="i" class="h-10 w-full" />
      </div>
      <template v-else-if="profile">
        <div class="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <div class="rounded-lg border p-3">
            <p class="text-[10px] font-bold uppercase text-slate-500">Sessões</p>
            <p class="text-lg font-semibold tabular-nums">{{ profile.summary.sessions }}</p>
          </div>
          <div class="rounded-lg border p-3">
            <p class="text-[10px] font-bold uppercase text-slate-500">Tempo médio</p>
            <p class="text-lg font-semibold tabular-nums">{{ formatDuration(profile.summary.avg_duration_seconds) }}</p>
          </div>
          <div class="rounded-lg border p-3">
            <p class="text-[10px] font-bold uppercase text-slate-500">Páginas vistas</p>
            <p class="text-lg font-semibold tabular-nums">{{ profile.summary.pageviews }}</p>
          </div>
          <div class="rounded-lg border p-3">
            <p class="text-[10px] font-bold uppercase text-slate-500">{{ profile.summary.is_online ? "Está em" : "Última vez" }}</p>
            <p v-if="profile.summary.is_online" class="truncate font-mono text-xs" :title="profile.summary.current_page ?? ''">
              {{ profile.summary.current_page || "—" }}
            </p>
            <p v-else class="text-sm font-medium">{{ formatDateTime(profile.summary.last_seen_at) }}</p>
          </div>
        </div>

        <p v-if="!profile.summary.sessions && !profile.conversations.length" class="py-6 text-center text-sm text-muted-foreground">
          Nenhuma visita identificada no site nos últimos {{ profile.days }} dias.
        </p>

        <Tabs v-else default-value="sessions">
          <TabsList class="flex h-auto flex-wrap justify-start">
            <TabsTrigger value="sessions">Sessões</TabsTrigger>
            <TabsTrigger value="pages">Páginas</TabsTrigger>
            <TabsTrigger value="searches">Pesquisas ({{ profile.searches.length }})</TabsTrigger>
            <TabsTrigger value="favorites">Favoritos ({{ profile.favorites.length }})</TabsTrigger>
            <TabsTrigger value="actions">Pop-ups ({{ profile.actions.length }})</TabsTrigger>
            <TabsTrigger value="chats">Conversas ({{ profile.conversations.length }})</TabsTrigger>
          </TabsList>

          <TabsContent value="sessions">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Início</TableHead>
                  <TableHead>Duração</TableHead>
                  <TableHead class="text-right">Páginas</TableHead>
                  <TableHead>Entrou por</TableHead>
                  <TableHead>Origem</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="session in profile.sessions" :key="session.id">
                  <TableCell class="whitespace-nowrap text-xs">{{ formatDateTime(session.started_at) }}</TableCell>
                  <TableCell class="text-xs tabular-nums">{{ formatDuration(session.duration_seconds) }}</TableCell>
                  <TableCell class="text-right text-xs tabular-nums">{{ session.pageviews }}</TableCell>
                  <TableCell class="max-w-[180px] truncate font-mono text-xs">{{ session.landing_path || "—" }}</TableCell>
                  <TableCell class="text-xs">
                    <router-link
                      v-if="session.campaign"
                      :to="{ name: 'campaign-drafts.show', params: { id: session.campaign.id } }"
                      class="text-primary underline"
                    >
                      {{ session.origin }}
                    </router-link>
                    <template v-else>{{ session.origin }}</template>
                    <span class="text-muted-foreground">· {{ session.device }}</span>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="pages">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Página</TableHead>
                  <TableHead class="text-right">Visitas</TableHead>
                  <TableHead>Última</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="page in profile.top_pages" :key="page.path">
                  <TableCell class="break-all font-mono text-xs">{{ page.path || "/" }}</TableCell>
                  <TableCell class="text-right text-xs tabular-nums">{{ page.views }}</TableCell>
                  <TableCell class="whitespace-nowrap text-xs">{{ formatDateTime(page.last_at) }}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </TabsContent>

          <TabsContent value="searches">
            <EventList :items="profile.searches" empty="Nenhuma pesquisa.">
              <template #default="{ item }">Pesquisou <strong>"{{ item.term }}"</strong></template>
            </EventList>
          </TabsContent>

          <TabsContent value="favorites">
            <EventList :items="profile.favorites" empty="Nenhum jogo favoritado.">
              <template #default="{ item }">
                {{ item.action === "favoritou" ? "Favoritou" : "Desfavoritou" }} <strong>{{ item.game || "um jogo" }}</strong>
              </template>
            </EventList>
          </TabsContent>

          <TabsContent value="actions">
            <EventList :items="profile.actions" empty="Nenhum pop-up ou ação do site.">
              <template #default="{ item }">
                {{ actionLabels[item.action] ?? item.action }} <strong>{{ item.name || "pop-up" }}</strong>
                <span class="ml-1 text-muted-foreground">({{ item.source === "envio" ? "enviado na hora" : "ação do site" }})</span>
              </template>
            </EventList>
          </TabsContent>

          <TabsContent value="chats">
            <p v-if="!profile.conversations.length" class="py-6 text-center text-sm text-muted-foreground">Nenhuma conversa no chat do site.</p>
            <div v-else class="divide-y">
              <div v-for="chat in profile.conversations" :key="chat.id" class="flex items-center justify-between gap-3 py-2 text-sm">
                <div class="min-w-0">
                  <p>
                    {{ formatDateTime(chat.started_at) }} · {{ chat.player_messages }} mensage{{ chat.player_messages === 1 ? "m" : "ns" }} do jogador
                  </p>
                  <p v-if="chat.handoff_reason" class="truncate text-xs text-muted-foreground">Motivo: {{ chat.handoff_reason }}</p>
                </div>
                <div class="flex shrink-0 items-center gap-2">
                  <Badge variant="outline" class="text-[10px]">{{ chatLabels[chat.status] }}</Badge>
                  <router-link :to="{ name: 'pulse-chat' }" class="text-xs text-primary underline">Abrir conversas</router-link>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>

        <div v-if="profile.summary.sessions || profile.conversations.length" class="flex justify-end border-t pt-3">
          <Button variant="ghost" size="sm" class="text-destructive" @click="eraseOpen = true">Apagar dados do site (LGPD)</Button>
        </div>
      </template>
    </CardContent>
  </Card>

  <AlertDialog v-model:open="eraseOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Apagar os dados do site deste jogador?</AlertDialogTitle>
        <AlertDialogDescription>
          Use quando o jogador pedir a exclusão (LGPD). Saem as visitas, páginas, pesquisas, favoritos, pop-ups recebidos e
          conversas do chat. O cadastro e o restante do perfil não mudam. Não dá para desfazer.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction class="bg-destructive text-destructive-foreground hover:bg-destructive/90" :disabled="isErasing" @click="erase">
          Apagar
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>

<script setup lang="ts">
import { defineComponent, h, ref, watch, type PropType } from "vue";
import { Radar } from "lucide-vue-next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import StatTilesSkeleton from "@/components/custom/skeletons/StatTilesSkeleton.vue";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "vue-sonner";
import { erasePulsePlayerData, getPulsePlayerProfile, type PulsePlayerProfile } from "@/services/siteTracking";

const props = defineProps<{ projectId: number; playerId: number }>();

const profile = ref<PulsePlayerProfile | null>(null);
const isLoading = ref(false);

const actionLabels: Record<string, string> = { acao_exibida: "Viu", acao_clicada: "Clicou em", acao_fechada: "Fechou" };
const chatLabels: Record<string, string> = { bot: "Com a IA", waiting: "Esperando atendente", human: "Em atendimento", closed: "Encerrada" };

const formatDateTime = (value: string | null) =>
  value ? new Date(value).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "—";

const formatDuration = (seconds: number | null) => {
  if (seconds === null || seconds === undefined) return "—";
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

// Lista simples de eventos com data e página.
const EventList = defineComponent({
  props: {
    items: { type: Array as PropType<{ path: string; at: string | null }[]>, required: true },
    empty: { type: String, required: true },
  },
  setup(listProps, { slots }) {
    return () =>
      listProps.items.length
        ? h(
            "div",
            { class: "divide-y" },
            listProps.items.map((item) =>
              h("div", { class: "flex items-start justify-between gap-3 py-2 text-sm" }, [
                h("p", { class: "min-w-0" }, slots.default?.({ item })),
                h("p", { class: "shrink-0 text-right text-xs text-muted-foreground" }, [
                  formatDateTime(item.at),
                  h("br"),
                  h("span", { class: "font-mono" }, item.path),
                ]),
              ]),
            ),
          )
        : h("p", { class: "py-6 text-center text-sm text-muted-foreground" }, listProps.empty);
  },
});

async function load() {
  profile.value = null;
  if (!props.projectId || !props.playerId) return;
  isLoading.value = true;
  try {
    profile.value = await getPulsePlayerProfile(props.projectId, props.playerId);
  } catch {
    // sem permissão do Pulse ou jogador de outro projeto: o cartão não aparece
    profile.value = null;
  } finally {
    isLoading.value = false;
  }
}

const eraseOpen = ref(false);
const isErasing = ref(false);

async function erase() {
  isErasing.value = true;
  try {
    await erasePulsePlayerData(props.projectId, props.playerId);
    toast.success("Dados do site apagados");
    await load();
  } catch (error) {
    toast.error("Erro", { description: (error as any)?.response?.data?.message || "Não foi possível apagar." });
  } finally {
    isErasing.value = false;
  }
}

watch(() => [props.projectId, props.playerId], load, { immediate: true });
</script>
