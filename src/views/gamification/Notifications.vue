<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { Bell, Eye, Plus, RefreshCw, Send, X } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  notifications as notificationsService,
  PUSH_SEGMENTS,
  type PushNotification,
  type PushPayload,
  type PushPagination,
  type PushSegment,
} from "@/services/gamification/notifications";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const pushes = ref<PushNotification[]>([]);
const pagination = ref<PushPagination | null>(null);
const page = ref(1);
const busyId = ref<string | null>(null);

const detailOpen = ref(false);
const detail = ref<PushNotification | null>(null);
const detailLoading = ref(false);

const composeOpen = ref(false);
const sending = ref(false);
const previewing = ref(false);
const previewResult = ref<string>("");
const composeError = ref("");
const compose = reactive({
  title: "",
  body: "",
  url: "",
  image: "",
  channelPush: true,
  channelSite: true,
  audienceMode: "segment" as "segment" | "user_ids",
  segment: "all" as PushSegment,
  userIds: "",
  scheduleAt: "",
});

const hasWorkspace = computed(() => Boolean(filterId.value));

const STATUS_META: Record<string, { label: string; class: string }> = {
  pending: { label: "Pendente", class: "border-amber-500/40 bg-amber-500/15 text-amber-400" },
  scheduled: { label: "Agendada", class: "border-sky-500/40 bg-sky-500/15 text-sky-400" },
  processing: { label: "Enviando", class: "border-sky-500/40 bg-sky-500/15 text-sky-400" },
  sending: { label: "Enviando", class: "border-sky-500/40 bg-sky-500/15 text-sky-400" },
  sent: { label: "Enviada", class: "border-emerald-500/40 bg-emerald-500/15 text-emerald-400" },
  completed: { label: "Concluída", class: "border-emerald-500/40 bg-emerald-500/15 text-emerald-400" },
  done: { label: "Concluída", class: "border-emerald-500/40 bg-emerald-500/15 text-emerald-400" },
  failed: { label: "Falha", class: "border-red-500/40 bg-red-500/15 text-red-400" },
  cancelled: { label: "Cancelada", class: "border-zinc-500/40 bg-zinc-500/15 text-zinc-300" },
  canceled: { label: "Cancelada", class: "border-zinc-500/40 bg-zinc-500/15 text-zinc-300" },
};

function statusOf(push: PushNotification): string {
  if (push.status) return String(push.status).toLowerCase();
  const pending = Number(push.pending_count ?? 0);
  const sent = Number(push.sent_count ?? 0);
  if (pending > 0 && sent > 0) return "processing";
  if (pending > 0) return "pending";
  if (sent > 0) return "sent";
  return "pending";
}

function statusMeta(push: PushNotification) {
  const key = statusOf(push);
  return STATUS_META[key] ?? { label: key, class: "border-border bg-muted text-muted-foreground" };
}

function totalOf(push: PushNotification): number {
  const explicit = Number(push.target_count ?? 0);
  if (explicit > 0) return explicit;
  return Number(push.sent_count ?? 0) + Number(push.failed_count ?? 0) + Number(push.pending_count ?? 0);
}

function percent(value: unknown, total: number): number {
  if (!total) return 0;
  return Math.min(100, Math.round((Number(value ?? 0) / total) * 100));
}

function segmentLabel(segment: string | null | undefined): string {
  if (!segment) return "—";
  return PUSH_SEGMENTS.find((item) => item.value === segment)?.label ?? segment;
}

function audienceLabel(push: PushNotification): string {
  if (push.segment) return `Segmento: ${segmentLabel(push.segment)}`;
  if (Array.isArray(push.user_ids) && push.user_ids.length) return `${push.user_ids.length} jogador(es)`;
  const total = totalOf(push);
  return total ? `${total} destinatário(s)` : "Público não informado";
}

function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function canCancel(push: PushNotification): boolean {
  const status = statusOf(push);
  if (["cancelled", "canceled", "sent", "completed", "done", "failed"].includes(status)) return false;
  return ["pending", "scheduled"].includes(status) || Number(push.pending_count ?? 0) > 0;
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    const response = await notificationsService.index(filterId.value as string, { page: page.value, limit: 20 });
    pushes.value = response.pushes;
    pagination.value = response.pagination;
  } catch {
    error.value = "Não foi possível carregar as notificações. Verifique se a API da plataforma está configurada.";
    pushes.value = [];
  } finally {
    loading.value = false;
  }
}

function changePage(delta: number) {
  const next = page.value + delta;
  if (next < 1) return;
  page.value = next;
  void load();
}

async function openDetail(push: PushNotification) {
  detail.value = push;
  detailOpen.value = true;
  if (!filterId.value) return;
  detailLoading.value = true;
  try {
    detail.value = await notificationsService.show(filterId.value as string, push.id);
  } catch {
    // mantém a linha da listagem como fallback
  } finally {
    detailLoading.value = false;
  }
}

function openCompose() {
  compose.title = "";
  compose.body = "";
  compose.url = "";
  compose.image = "";
  compose.channelPush = true;
  compose.channelSite = true;
  compose.audienceMode = "segment";
  compose.segment = "all";
  compose.userIds = "";
  compose.scheduleAt = "";
  previewResult.value = "";
  composeError.value = "";
  composeOpen.value = true;
}

function parseUserIds(): string[] {
  return compose.userIds
    .split(/[\s,;]+/)
    .map((value) => value.trim())
    .filter(Boolean);
}

function buildPayload(includeContent: boolean): PushPayload {
  const payload: PushPayload = {};
  const channels: string[] = [];
  if (compose.channelPush) channels.push("push");
  if (compose.channelSite) channels.push("site");
  if (channels.length) payload.channels = channels;

  if (includeContent) {
    payload.title = compose.title.trim();
    payload.body = compose.body.trim();
    if (compose.url.trim()) payload.url = compose.url.trim();
    if (compose.image.trim()) payload.image = compose.image.trim();
  }

  if (compose.audienceMode === "segment") {
    payload.segment = compose.segment;
    if (compose.scheduleAt) {
      const date = new Date(compose.scheduleAt);
      payload.schedule_at = Number.isNaN(date.getTime()) ? compose.scheduleAt : date.toISOString().replace(/\.\d{3}Z$/, "Z");
    }
  } else {
    payload.user_ids = parseUserIds();
  }

  return payload;
}

function validateAudience(): string | null {
  if (compose.audienceMode === "segment") return null;
  if (!parseUserIds().length) return "Informe ao menos um ID de jogador.";
  return null;
}

async function preview() {
  if (!filterId.value) return;
  composeError.value = "";
  const audienceError = validateAudience();
  if (audienceError) {
    composeError.value = audienceError;
    return;
  }
  previewing.value = true;
  try {
    const result = await notificationsService.preview(filterId.value as string, buildPayload(false));
    const count = result.count ?? result.target_count ?? result.total ?? result.users ?? result.audience;
    previewResult.value = count !== undefined ? `${count} pessoa(s) receberiam.` : JSON.stringify(result);
  } catch {
    previewResult.value = "Não foi possível pré-visualizar.";
  } finally {
    previewing.value = false;
  }
}

async function send() {
  if (!filterId.value) return;
  composeError.value = "";
  if (!compose.title.trim() || !compose.body.trim()) {
    composeError.value = "Informe título e texto da notificação.";
    return;
  }
  if (!compose.channelPush && !compose.channelSite) {
    composeError.value = "Escolha ao menos um canal (push ou site).";
    return;
  }
  const audienceError = validateAudience();
  if (audienceError) {
    composeError.value = audienceError;
    return;
  }

  sending.value = true;
  try {
    await notificationsService.send(filterId.value as string, buildPayload(true));
    toast.success("Notificação enviada");
    composeOpen.value = false;
    await load();
  } catch {
    toast.error("Não foi possível enviar a notificação.");
  } finally {
    sending.value = false;
  }
}

async function cancelPush(push: PushNotification) {
  if (!filterId.value) return;
  busyId.value = push.id;
  try {
    const updated = await notificationsService.cancel(filterId.value as string, push.id);
    toast.success("Notificação cancelada");
    if (detail.value?.id === push.id) detail.value = updated;
    await load();
  } catch {
    toast.error("Não foi possível cancelar a notificação.");
  } finally {
    busyId.value = null;
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  detailOpen.value = false;
  composeOpen.value = false;
  page.value = 1;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Notificações" description="Push enviado pela API da plataforma (Itech)">
      <template #actions>
        <Button variant="outline" :disabled="loading" @click="load">
          <RefreshCw class="mr-2 h-4 w-4" /> Atualizar
        </Button>
        <Button :disabled="!canManage" data-test="new-notification" @click="openCompose">
          <Plus class="mr-2 h-4 w-4" /> Nova notificação
        </Button>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="6" height="h-44" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <template v-else>
      <div v-if="!pushes.length" class="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Nenhuma notificação enviada por este projeto.
      </div>

      <div v-else class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div
          v-for="push in pushes"
          :key="push.id"
          class="flex flex-col gap-3 rounded-xl border border-border bg-card p-4"
          :data-test="`notification-card-${push.id}`"
        >
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h3 class="truncate text-sm font-semibold">{{ push.title || "Sem título" }}</h3>
              <p class="line-clamp-2 text-xs text-muted-foreground">{{ push.body || "—" }}</p>
            </div>
            <span class="shrink-0 rounded-md border px-2 py-0.5 text-[11px]" :class="statusMeta(push).class">
              {{ statusMeta(push).label }}
            </span>
          </div>

          <div class="flex flex-wrap items-center gap-1 text-[11px] text-muted-foreground">
            <span class="rounded border border-border px-1.5 py-0.5">{{ audienceLabel(push) }}</span>
            <span v-for="channel in push.channels ?? []" :key="channel" class="rounded border border-border px-1.5 py-0.5">
              {{ channel === "site" ? "Sino do site" : "Push" }}
            </span>
            <span v-if="push.schedule_at" class="rounded border border-sky-500/40 px-1.5 py-0.5 text-sky-400">
              Agendada {{ formatDate(push.schedule_at) }}
            </span>
          </div>

          <div class="space-y-2">
            <div class="flex justify-between text-[11px] text-muted-foreground">
              <span>Enviados</span>
              <span>{{ push.sent_count ?? 0 }} / {{ totalOf(push) }}</span>
            </div>
            <div class="h-1.5 overflow-hidden rounded-full bg-muted">
              <div class="h-full rounded-full bg-emerald-500" :style="{ width: `${percent(push.sent_count, totalOf(push))}%` }" />
            </div>
            <div class="grid grid-cols-3 gap-2 text-center text-[11px]">
              <div class="rounded-md border border-border p-1.5">
                <p class="font-semibold text-amber-400">{{ push.pending_count ?? 0 }}</p>
                <p class="text-muted-foreground">Pendentes</p>
              </div>
              <div class="rounded-md border border-border p-1.5">
                <p class="font-semibold text-red-400">{{ push.failed_count ?? 0 }}</p>
                <p class="text-muted-foreground">Falhas</p>
              </div>
              <div class="rounded-md border border-border p-1.5">
                <p class="font-semibold text-sky-400">{{ push.clicked_count ?? 0 }}</p>
                <p class="text-muted-foreground">Cliques</p>
              </div>
            </div>
          </div>

          <div class="mt-auto flex items-center justify-between border-t border-border pt-2 text-[11px] text-muted-foreground">
            <span>{{ formatDate(push.created_at ?? (push.schedule_at as string | undefined)) }}</span>
            <div class="flex items-center gap-1">
              <Button variant="ghost" size="icon" class="h-7 w-7" data-test="view-notification" @click="openDetail(push)">
                <Eye class="h-4 w-4" />
              </Button>
              <Button
                v-if="canManage && canCancel(push)"
                variant="ghost"
                size="icon"
                class="h-7 w-7 text-destructive"
                data-test="cancel-notification"
                :disabled="busyId === push.id"
                @click="cancelPush(push)"
              >
                <X class="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div v-if="pagination?.has_more || page > 1" class="flex items-center justify-between text-xs text-muted-foreground">
        <span>Página {{ page }}</span>
        <div class="flex gap-2">
          <Button variant="outline" size="sm" :disabled="page <= 1" @click="changePage(-1)">Anterior</Button>
          <Button variant="outline" size="sm" :disabled="!pagination?.has_more" @click="changePage(1)">Próxima</Button>
        </div>
      </div>
    </template>

    <Dialog v-model:open="detailOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle class="flex items-center gap-2">
            <Bell class="h-4 w-4" /> {{ detail?.title || "Notificação" }}
          </DialogTitle>
          <DialogDescription>
            {{ detail ? statusMeta(detail).label : "" }} · ID {{ detail?.id }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="detail" class="space-y-4 text-sm">
          <div class="rounded-md border border-border p-3">
            <p class="text-xs text-muted-foreground">Mensagem</p>
            <p class="mt-1 whitespace-pre-wrap">{{ detail.body || "—" }}</p>
            <p v-if="detail.url" class="mt-2 text-xs text-muted-foreground break-all">Link: {{ detail.url }}</p>
            <p v-if="detail.image" class="mt-1 text-xs text-muted-foreground break-all">Imagem: {{ detail.image }}</p>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="rounded-md border border-border p-3">
              <p class="text-xs text-muted-foreground">Público</p>
              <p class="font-medium">{{ audienceLabel(detail) }}</p>
              <p v-if="detail.user_ids?.length" class="mt-1 max-h-20 overflow-auto font-mono text-[11px] text-muted-foreground">
                {{ detail.user_ids.join(", ") }}
              </p>
            </div>
            <div class="rounded-md border border-border p-3">
              <p class="text-xs text-muted-foreground">Canais</p>
              <p class="font-medium">{{ (detail.channels ?? []).map((channel) => channel === "site" ? "Sino do site" : "Push").join(", ") || "—" }}</p>
              <p class="mt-1 text-xs text-muted-foreground">Agendada: {{ formatDate(detail.schedule_at) }}</p>
              <p class="text-xs text-muted-foreground">Criada: {{ formatDate(detail.created_at) }}</p>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div class="rounded-md border border-border p-3 text-center">
              <p class="text-lg font-bold">{{ totalOf(detail) }}</p>
              <p class="text-[11px] text-muted-foreground">Alvo</p>
            </div>
            <div class="rounded-md border border-border p-3 text-center">
              <p class="text-lg font-bold text-emerald-400">{{ detail.sent_count ?? 0 }}</p>
              <p class="text-[11px] text-muted-foreground">Enviados</p>
            </div>
            <div class="rounded-md border border-border p-3 text-center">
              <p class="text-lg font-bold text-amber-400">{{ detail.pending_count ?? 0 }}</p>
              <p class="text-[11px] text-muted-foreground">Pendentes</p>
            </div>
            <div class="rounded-md border border-border p-3 text-center">
              <p class="text-lg font-bold text-red-400">{{ detail.failed_count ?? 0 }}</p>
              <p class="text-[11px] text-muted-foreground">Falhas</p>
            </div>
            <div class="rounded-md border border-border p-3 text-center">
              <p class="text-lg font-bold text-sky-400">{{ detail.clicked_count ?? 0 }}</p>
              <p class="text-[11px] text-muted-foreground">Cliques</p>
            </div>
          </div>

          <div v-if="detailLoading" class="text-xs text-muted-foreground">Atualizando detalhes…</div>
        </div>

        <DialogFooter>
          <Button
            v-if="detail && canManage && canCancel(detail)"
            variant="destructive"
            :disabled="busyId === detail.id"
            @click="cancelPush(detail)"
          >
            Cancelar notificação
          </Button>
          <Button variant="outline" @click="detailOpen = false">Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="composeOpen">
      <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Nova notificação</DialogTitle>
          <DialogDescription>Enviada pelo push da API da plataforma (Itech).</DialogDescription>
        </DialogHeader>

        <div class="space-y-3 py-2">
          <p v-if="composeError" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
            {{ composeError }}
          </p>

          <div class="space-y-1.5">
            <Label>Título</Label>
            <Input v-model="compose.title" data-test="push-title" maxlength="200" placeholder="Bônus liberado!" />
          </div>

          <div class="space-y-1.5">
            <Label>Texto</Label>
            <Textarea v-model="compose.body" data-test="push-body" rows="3" maxlength="1000" placeholder="Você ganhou 10 giros grátis..." />
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Link (opcional)</Label>
              <Input v-model="compose.url" placeholder="https://site.com/loja" />
            </div>
            <div class="space-y-1.5">
              <Label>Imagem (opcional)</Label>
              <Input v-model="compose.image" placeholder="https://site.com/banner.png" />
            </div>
          </div>

          <div class="space-y-1.5">
            <Label>Canais</Label>
            <div class="flex gap-4 text-sm">
              <label class="flex items-center gap-2">
                <input v-model="compose.channelPush" type="checkbox" /> Push
              </label>
              <label class="flex items-center gap-2">
                <input v-model="compose.channelSite" type="checkbox" /> Sino do site
              </label>
            </div>
          </div>

          <div class="space-y-2">
            <Label>Público</Label>
            <div class="flex gap-2">
              <Button
                size="sm"
                :variant="compose.audienceMode === 'segment' ? 'default' : 'outline'"
                @click="compose.audienceMode = 'segment'"
              >
                Segmento
              </Button>
              <Button
                size="sm"
                :variant="compose.audienceMode === 'user_ids' ? 'default' : 'outline'"
                @click="compose.audienceMode = 'user_ids'"
              >
                Jogadores específicos
              </Button>
            </div>

            <template v-if="compose.audienceMode === 'segment'">
              <select
                v-model="compose.segment"
                data-test="push-segment"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option v-for="segment in PUSH_SEGMENTS" :key="segment.value" :value="segment.value">
                  {{ segment.label }}
                </option>
              </select>
              <div class="space-y-1.5">
                <Label>Agendar (opcional, só com segmento)</Label>
                <Input v-model="compose.scheduleAt" type="datetime-local" />
              </div>
            </template>

            <div v-else class="space-y-1.5">
              <Label>IDs dos jogadores (separados por vírgula ou linha)</Label>
              <Textarea v-model="compose.userIds" data-test="push-user-ids" rows="3" placeholder="691f7e89ac84bd4dfe310c3b" />
            </div>
          </div>

          <div v-if="previewResult" class="rounded-md border border-sky-500/40 bg-sky-500/10 p-2 text-xs text-sky-400">
            Pré-visualização: {{ previewResult }}
          </div>
        </div>

        <DialogFooter class="gap-2">
          <Button variant="outline" :disabled="previewing" data-test="preview-push" @click="preview">
            Pré-visualizar
          </Button>
          <Button variant="outline" @click="composeOpen = false">Cancelar</Button>
          <Button :disabled="sending || !canManage" data-test="send-push" @click="send">
            <Send class="mr-2 h-4 w-4" /> {{ sending ? "Enviando…" : "Enviar" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>
