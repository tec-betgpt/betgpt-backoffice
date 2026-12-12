<template>
  <div class="mx-auto flex w-full max-w-7xl flex-col gap-4 p-4 md:p-8">
    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-2xl font-semibold tracking-tight">Conversas do site</h1>
        <p class="text-sm text-muted-foreground">
          Chat do site para jogadores logados. A IA responde primeiro e chama a equipe quando precisa.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <Badge v-if="settings" :variant="settings.is_enabled ? 'default' : 'secondary'">
          {{ settings.is_enabled ? "Chat ligado no site" : "Chat desligado" }}
        </Badge>
        <Badge v-if="realtime" variant="outline" class="gap-1">
          <span class="size-2 rounded-full" :class="connected ? 'bg-emerald-500' : 'bg-amber-500'" />
          {{ connected ? "Tempo real" : "Conectando..." }}
        </Badge>
        <Button variant="outline" size="sm" :disabled="!settings" @click="openSettings">
          <Settings class="mr-2 size-4" />
          Configurar chat
        </Button>
      </div>
    </div>

    <Card v-if="!projectId">
      <CardContent class="py-10 text-center text-sm text-muted-foreground">Escolha um projeto para ver as conversas.</CardContent>
    </Card>

    <div v-else class="grid min-h-[600px] gap-4 md:grid-cols-[340px_1fr]">
      <Card class="flex flex-col overflow-hidden">
        <div class="flex gap-1 border-b p-2">
          <Button
            v-for="tab in tabs"
            :key="tab.value"
            size="sm"
            :variant="listStatus === tab.value ? 'secondary' : 'ghost'"
            class="flex-1"
            @click="changeTab(tab.value)"
          >
            {{ tab.label }}
          </Button>
        </div>
        <div v-if="isLoading">
          <div v-for="i in 6" :key="i" class="space-y-2 border-b px-4 py-3">
            <div class="flex justify-between gap-2">
              <Skeleton class="h-4 w-32" />
              <Skeleton class="h-3 w-10" />
            </div>
            <Skeleton class="h-3 w-3/4" />
          </div>
        </div>
        <p v-else-if="!conversations.length" class="px-4 py-10 text-center text-sm text-muted-foreground">
          {{ listStatus === "open" ? "Nenhuma conversa aberta." : "Nenhuma conversa encerrada." }}
        </p>
        <div v-else class="flex-1 overflow-y-auto">
          <button
            v-for="item in conversations"
            :key="item.id"
            class="flex w-full flex-col gap-1 border-b px-4 py-3 text-left transition-colors hover:bg-muted/60"
            :class="item.id === selectedId ? 'bg-muted' : ''"
            @click="select(item.id)"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="truncate font-medium">{{ item.player_name || "Jogador" }}</span>
              <span class="shrink-0 text-xs text-muted-foreground">{{ formatTime(item.last_message_at) }}</span>
            </div>
            <div class="flex items-center gap-2">
              <Badge :variant="statusVariant(item.status)" class="shrink-0 text-[10px]">{{ statusLabel(item.status) }}</Badge>
              <span class="truncate text-xs text-muted-foreground">{{ preview(item) }}</span>
              <span
                v-if="item.unread_count && item.id !== selectedId"
                class="ml-auto flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] text-primary-foreground"
              >{{ item.unread_count }}</span>
            </div>
          </button>
        </div>
      </Card>

      <Card class="flex min-h-[600px] flex-col overflow-hidden">
        <div v-if="!current" class="flex flex-1 items-center justify-center p-10 text-sm text-muted-foreground">
          Escolha uma conversa.
        </div>
        <template v-else>
          <div class="flex flex-wrap items-start justify-between gap-3 border-b p-4">
            <div class="min-w-0 space-y-1">
              <div class="flex items-center gap-2">
                <router-link
                  v-if="current.player_id"
                  :to="`/audiences/clients/${current.player_id}`"
                  class="font-semibold hover:underline"
                >{{ current.player_name || "Jogador" }}</router-link>
                <span v-else class="font-semibold">Jogador</span>
                <Badge :variant="statusVariant(current.status)">{{ statusLabel(current.status) }}</Badge>
              </div>
              <p class="text-xs text-muted-foreground">
                {{ current.player_email || "sem e-mail" }}
                <template v-if="current.page"> · está em <span class="font-mono">{{ current.page }}</span></template>
              </p>
              <p v-if="current.handoff_reason && current.status !== 'bot'" class="text-xs text-amber-600 dark:text-amber-400">
                Motivo da IA: {{ current.handoff_reason }}
              </p>
              <p v-if="current.assigned_user" class="text-xs text-muted-foreground">Atendente: {{ current.assigned_user }}</p>
            </div>
            <div class="flex flex-wrap gap-2">
              <Button v-if="current.status === 'waiting' || current.status === 'bot'" size="sm" :disabled="isActing" @click="act('take')">
                Assumir
              </Button>
              <Button
                v-if="current.status === 'human' || current.status === 'waiting'"
                size="sm"
                variant="outline"
                :disabled="isActing || !settings?.bot_enabled"
                @click="act('release')"
              >
                <Bot class="mr-2 size-4" />
                Devolver para a IA
              </Button>
              <Button v-if="current.status !== 'closed'" size="sm" variant="outline" :disabled="isActing" @click="act('close')">
                Encerrar
              </Button>
            </div>
          </div>

          <div ref="thread" class="flex flex-1 flex-col gap-2 overflow-y-auto bg-muted/30 p-4">
            <template v-if="isLoadingThread">
              <Skeleton
                v-for="i in 5"
                :key="i"
                class="h-12 rounded-xl"
                :class="i % 2 ? 'w-1/2' : 'self-end w-2/5'"
              />
            </template>
            <template v-else>
              <div
                v-for="message in messages"
                :key="message.id"
                class="max-w-[75%] whitespace-pre-wrap break-words rounded-xl px-3 py-2 text-sm"
                :class="bubbleClass(message.from)"
              >
                <p v-if="message.from === 'bot' || message.from === 'agent'" class="mb-0.5 text-[10px] font-medium opacity-70">
                  {{ message.from === "bot" ? `IA (${settings?.bot_name || "Assistente"})` : message.agent || "Atendente" }}
                </p>
                {{ message.body }}
                <p v-if="message.from !== 'system'" class="mt-0.5 text-right text-[10px] opacity-60">{{ formatTime(message.at) }}</p>
              </div>
            </template>
          </div>

          <form class="flex items-end gap-2 border-t p-3" @submit.prevent="sendReply">
            <Textarea
              v-model="reply"
              rows="2"
              class="min-h-[44px] flex-1 resize-none"
              :placeholder="current.status === 'closed' ? 'Conversa encerrada' : 'Escreva a resposta (Enter envia)'"
              :disabled="current.status === 'closed' || isSending"
              @keydown.enter.exact.prevent="sendReply"
            />
            <Button type="submit" :disabled="!reply.trim() || current.status === 'closed' || isSending">
              <Send class="size-4" />
            </Button>
          </form>
          <p v-if="current.status === 'bot'" class="px-3 pb-2 text-[11px] text-muted-foreground">
            A IA está respondendo. Ao escrever, você assume a conversa.
          </p>
        </template>
      </Card>
    </div>

    <Dialog v-model:open="settingsOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Chat do site</DialogTitle>
          <DialogDescription>
            O balão aparece no site para jogadores logados, pelo mesmo script do Elevate Pulse.
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4">
          <div class="flex items-center justify-between gap-4 rounded-md border p-3">
            <div>
              <Label>Mostrar o chat no site</Label>
              <p class="text-xs text-muted-foreground">Desligado, o balão some do site na próxima página.</p>
            </div>
            <Switch v-model:checked="form.is_enabled" />
          </div>
          <div class="flex items-center justify-between gap-4 rounded-md border p-3">
            <div>
              <Label>IA responde primeiro</Label>
              <p class="text-xs text-muted-foreground">
                Desligada, toda conversa já entra esperando um atendente.
                <span v-if="settings && settings.ai_available === false" class="text-destructive">A IA não está configurada no servidor.</span>
              </p>
            </div>
            <Switch v-model:checked="form.bot_enabled" />
          </div>
          <div class="grid gap-4 sm:grid-cols-3">
            <div class="space-y-1.5 sm:col-span-2">
              <Label>Título do chat</Label>
              <Input v-model="form.title" maxlength="60" />
            </div>
            <div class="space-y-1.5">
              <Label>Cor</Label>
              <div class="flex gap-2">
                <Input v-model="colorValue" type="color" class="h-9 w-14 p-1" />
                <Input v-model="colorValue" maxlength="7" class="font-mono" />
              </div>
            </div>
          </div>
          <div class="grid gap-4 sm:grid-cols-3">
            <div class="space-y-1.5">
              <Label>Nome da IA</Label>
              <Input v-model="form.bot_name" maxlength="40" />
            </div>
            <div class="space-y-1.5 sm:col-span-2">
              <Label>Primeira mensagem</Label>
              <Input v-model="welcomeValue" maxlength="300" placeholder="Olá! Como posso ajudar?" />
            </div>
          </div>
          <div class="space-y-1.5">
            <Label>O que a IA precisa saber sobre o site</Label>
            <Textarea
              v-model="instructionsValue"
              rows="10"
              placeholder="Ex.: depósito mínimo, prazos de retirada, como funciona o bônus de boas-vindas, horário do suporte, regras de jogo responsável..."
            />
            <p class="text-xs text-muted-foreground">
              A IA usa só estas informações. Fora delas, ou quando o assunto é depósito que não caiu, conta ou documento, ela chama a equipe.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="settingsOpen = false">Cancelar</Button>
          <Button :disabled="isSaving || !form.title.trim() || !form.bot_name.trim()" @click="saveSettings">
            <Spinner v-if="isSaving" class="mr-2 size-4" />
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import { toast } from "vue-sonner";
import { Bot, Send, Settings } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import { createPulseSocket, type PulseSocketConfig } from "@/lib/pulseSocket";
import SiteChat, {
  type SiteChatMessage,
  type SiteChatSettings,
  type SiteConversation,
  type SiteConversationStatus,
} from "@/services/siteChat";

const POLL_MS = 10000;

const workspace = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();
const projectId = computed(() => (workspace.isGroupWorkspace ? null : workspace.numericProjectId));

const tabs = [
  { value: "open" as const, label: "Abertas" },
  { value: "closed" as const, label: "Encerradas" },
];

const settings = ref<SiteChatSettings | null>(null);
const realtime = ref<PulseSocketConfig | null>(null);
const connected = ref(false);
const conversations = ref<SiteConversation[]>([]);
const listStatus = ref<"open" | "closed">("open");
const isLoading = ref(true);
const selectedId = ref<number | null>(null);
const current = ref<SiteConversation | null>(null);
const messages = ref<SiteChatMessage[]>([]);
const isLoadingThread = ref(false);
const reply = ref("");
const isSending = ref(false);
const isActing = ref(false);
const thread = ref<HTMLElement | null>(null);

const settingsOpen = ref(false);
const isSaving = ref(false);
const form = ref<SiteChatSettings>(emptySettings());

const colorValue = computed({
  get: () => form.value.color || "#16a34a",
  set: (value: string) => (form.value.color = value),
});
const welcomeValue = computed({
  get: () => form.value.welcome_message ?? "",
  set: (value: string) => (form.value.welcome_message = value || null),
});
const instructionsValue = computed({
  get: () => form.value.instructions ?? "",
  set: (value: string) => (form.value.instructions = value || null),
});

let socket: ReturnType<typeof createPulseSocket> | null = null;
let socketChannel: string | null = null;
let pollTimer: ReturnType<typeof setInterval> | null = null;
let reloadTimer: ReturnType<typeof setTimeout> | null = null;

function emptySettings(): SiteChatSettings {
  return { is_enabled: false, bot_enabled: true, title: "Atendimento", bot_name: "Assistente", welcome_message: null, instructions: null, color: null };
}

const statusLabels: Record<SiteConversationStatus, string> = {
  bot: "Com a IA",
  waiting: "Esperando atendente",
  human: "Em atendimento",
  closed: "Encerrada",
};

const statusLabel = (status: SiteConversationStatus) => statusLabels[status];
const statusVariant = (status: SiteConversationStatus) =>
  status === "waiting" ? "destructive" : status === "human" ? "default" : status === "bot" ? "secondary" : "outline";

const bubbleClass = (from: SiteChatMessage["from"]) =>
  ({
    player: "self-start border bg-background",
    bot: "self-end bg-secondary text-secondary-foreground",
    agent: "self-end bg-primary text-primary-foreground",
    system: "self-center bg-transparent px-0 py-0 text-center text-xs text-muted-foreground",
  })[from];

const formatTime = (value: string | null) => {
  if (!value) return "";
  const date = new Date(value);
  const sameDay = date.toDateString() === new Date().toDateString();
  return date.toLocaleString("pt-BR", sameDay ? { hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};

const preview = (item: SiteConversation) => {
  if (!item.last_message) return "";
  const prefix = { player: "", bot: "IA: ", agent: "Você: ", system: "" }[item.last_message.from as SiteChatMessage["from"]] ?? "";
  return prefix + item.last_message.body;
};

async function load(showSpinner = true) {
  if (!projectId.value) {
    isLoading.value = false;
    return;
  }
  if (showSpinner) isLoading.value = true;
  try {
    const data = await SiteChat.inbox(projectId.value, listStatus.value);
    settings.value = data.settings;
    conversations.value = data.conversations;
    connectRealtime(data.realtime, data.channel);
    const updated = data.conversations.find((item) => item.id === selectedId.value);
    if (updated && current.value) current.value = { ...current.value, ...updated, unread_count: 0 };
  } finally {
    isLoading.value = false;
  }
}

function scheduleReload() {
  if (reloadTimer) clearTimeout(reloadTimer);
  reloadTimer = setTimeout(() => load(false), 300);
}

function connectRealtime(config: PulseSocketConfig | null, channel: string | null) {
  realtime.value = config;
  if (!config || !channel) {
    startPolling();
    return;
  }
  if (socket && socketChannel === channel) return;
  socket?.close();
  socket = createPulseSocket(config);
  socketChannel = channel;
  socket.onConnection((value) => {
    connected.value = value;
    if (value) {
      stopPolling();
      load(false);
      if (selectedId.value) loadThread(selectedId.value, false);
    } else {
      startPolling();
    }
  });
  socket.subscribe(channel, (event, data) => {
    if (event !== "conversa") return;
    if (data.id === selectedId.value && data.message && !messages.value.some((item) => item.id === data.message.id)) {
      messages.value.push(data.message);
      scrollToEnd();
    }
    if (data.id === selectedId.value && current.value && data.status) current.value.status = data.status;
    scheduleReload();
  });
}

function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(() => {
    load(false);
    if (selectedId.value) loadThread(selectedId.value, false);
  }, POLL_MS);
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer);
  pollTimer = null;
}

async function loadThread(id: number, showSpinner = true) {
  if (!projectId.value) return;
  if (showSpinner) isLoadingThread.value = true;
  try {
    const data = await SiteChat.conversation(projectId.value, id);
    if (selectedId.value !== id) return;
    current.value = data.conversation;
    const before = messages.value.length;
    messages.value = data.messages;
    const item = conversations.value.find((conversation) => conversation.id === id);
    if (item) item.unread_count = 0;
    if (showSpinner || data.messages.length !== before) scrollToEnd();
  } finally {
    isLoadingThread.value = false;
  }
}

function select(id: number) {
  selectedId.value = id;
  messages.value = [];
  reply.value = "";
  loadThread(id);
}

function changeTab(value: "open" | "closed") {
  listStatus.value = value;
  load();
}

function scrollToEnd() {
  nextTick(() => {
    if (thread.value) thread.value.scrollTop = thread.value.scrollHeight;
  });
}

async function sendReply() {
  const body = reply.value.trim();
  if (!body || !projectId.value || !current.value || isSending.value) return;
  isSending.value = true;
  try {
    const message = await SiteChat.reply(projectId.value, current.value.id, body);
    reply.value = "";
    if (!messages.value.some((item) => item.id === message.id)) messages.value.push(message);
    scrollToEnd();
    await loadThread(current.value.id, false);
    load(false);
  } finally {
    isSending.value = false;
  }
}

async function act(action: "take" | "release" | "close") {
  if (!projectId.value || !current.value) return;
  isActing.value = true;
  try {
    await SiteChat.action(projectId.value, current.value.id, action);
    await loadThread(current.value.id, false);
    load(false);
  } finally {
    isActing.value = false;
  }
}

function openSettings() {
  form.value = { ...emptySettings(), ...(settings.value ?? {}) };
  settingsOpen.value = true;
}

async function saveSettings() {
  if (!projectId.value) return;
  isSaving.value = true;
  try {
    settings.value = await SiteChat.saveSettings(projectId.value, form.value);
    settingsOpen.value = false;
    toast.success("Chat atualizado");
  } finally {
    isSaving.value = false;
  }
}

function reset() {
  socket?.close();
  socket = null;
  socketChannel = null;
  connected.value = false;
  stopPolling();
  selectedId.value = null;
  current.value = null;
  messages.value = [];
  load();
}

onWorkspaceChange(reset);
load();

onBeforeUnmount(() => {
  socket?.close();
  stopPolling();
  if (reloadTimer) clearTimeout(reloadTimer);
});

useScreenContext(
  "Elevate Pulse: conversas do chat do site (IA e atendentes)",
  () => ({ project_id: projectId.value ?? "" }),
  "/v1/projects/{project}/site-chat",
);
</script>
