<template>
  <FlowNodeShell
    :icon="actionIcon"
    :title="data.label"
    :description="data.description"
    :selected="selected"
    :node-id="id"
    icon-color-class="text-rose-500 dark:text-rose-400"
    icon-background-class="bg-rose-500/15"
    :width-class="isCodeNode ? 'w-[380px]' : isTelegramNode ? 'w-[320px]' : 'w-[270px]'"
  >
    <FlowCodeFields
      v-if="isCodeNode"
      :config="data.config"
      :disabled="isReadonly"
      :is-player-flow="triggerMode === 'player'"
      @update="updateConfig"
    />

    <FlowTelegramFields
      v-else-if="isTelegramNode"
      :node-type="data.nodeType as 'send_telegram' | 'reply_telegram'"
      :config="data.config"
      :disabled="isReadonly"
      :chats="telegramChatList"
      :assets="telegramAssets"
      :send-nodes="telegramSendNodes"
      :code-variables="codeVariables"
      @update="updateConfig"
    />

    <div v-else-if="isMessageNode" class="space-y-2">
      <div class="space-y-1">
        <Label class="text-[11px]">Template de {{ channelLabel }} *</Label>
        <SearchableCombobox
          class="nodrag"
          trigger-class="h-8 px-2 text-xs"
          :model-value="selectedAssetId ?? null"
          :options="availableAssets.map((asset) => ({ value: asset.id, label: asset.name }))"
          :disabled="isReadonly || isLoadingAsset"
          placeholder="Selecionar template"
          search-placeholder="Buscar template..."
          :no-options-text="`Nenhum template de ${MARKETING_CHANNEL_NAMES[channel]} neste projeto.`"
          @update:model-value="selectAsset"
        />
        <p v-if="isLoadingAsset" class="text-[10px] text-muted-foreground">Carregando template...</p>
        <p v-else-if="selectedAssetId && !previewAsset" class="text-[10px] text-destructive">
          Template selecionado não foi encontrado neste projeto.
        </p>
        <p v-else-if="!selectedAssetId && legacyContent" class="text-[10px] text-amber-600 dark:text-amber-400">
          Conteúdo inline legado. Selecione um template para substituí-lo.
        </p>
        <router-link
          :to="{ name: manageRoute }"
          class="inline-block text-[10px] text-primary underline"
          @click.stop
        >Gerenciar templates</router-link>
      </div>

      <details v-if="previewAsset" class="rounded-md border bg-muted/30 p-2 text-[11px]">
        <summary class="cursor-pointer font-medium">{{ previewAsset.name }}</summary>
        <p v-if="channel === 'email'" class="mt-2 text-muted-foreground">Assunto: {{ previewAsset.subject }}</p>
        <pre v-if="channel !== 'popup'" class="mt-1 max-h-24 overflow-auto whitespace-pre-wrap text-muted-foreground">{{ bodyPreview }}</pre>
      </details>
      <pre v-else-if="!selectedAssetId && legacyContent" class="max-h-20 overflow-auto whitespace-pre-wrap rounded-md border bg-muted/30 p-2 text-[11px] text-muted-foreground">{{ legacyPreview }}</pre>

      <div v-if="channel === 'popup'" class="space-y-1">
        <Label class="text-[11px]">Vale por (horas)</Label>
        <Input
          type="number"
          min="1"
          class="nodrag h-7 text-xs"
          :disabled="isReadonly"
          :model-value="(data.config.expires_hours as number | null) ?? 24"
          @update:model-value="(value) => updateConfig({ expires_hours: Number(value) || 24 })"
        />
        <p class="text-[10px] text-muted-foreground">Aparece quando o jogador estiver no site dentro desse prazo.</p>
      </div>

      <div v-else class="space-y-1">
        <Label class="text-[11px]">ID do link rastreado (opcional)</Label>
        <Input
          type="number"
          min="1"
          class="nodrag h-7 text-xs"
          placeholder="ID do link do projeto"
          :disabled="isReadonly"
          :model-value="(data.config.link_id as number | null) ?? ''"
          @update:model-value="updateLinkId"
        />
      </div>
    </div>

    <div v-else-if="isNotificationNode" class="nodrag space-y-2">
      <div class="space-y-1">
        <Label class="text-[11px]">Título *</Label>
        <Input
          class="h-7 text-xs"
          maxlength="120"
          :disabled="isReadonly"
          :model-value="String(data.config.title ?? '')"
          @update:model-value="(value) => updateConfig({ title: String(value) })"
        />
      </div>
      <div class="space-y-1">
        <Label class="text-[11px]">Texto</Label>
        <Textarea
          class="min-h-14 text-xs"
          maxlength="500"
          :disabled="isReadonly"
          :model-value="String(data.config.body ?? '')"
          @update:model-value="(value) => updateConfig({ body: String(value) })"
        />
        <p class="text-[10px] text-muted-foreground">Aceita {{ variablesHint }}.</p>
      </div>
      <div class="grid grid-cols-[1fr_90px] gap-2">
        <div class="space-y-1">
          <Label class="text-[11px]">Link</Label>
          <Input
            class="h-7 text-xs"
            placeholder="https://..."
            :disabled="isReadonly"
            :model-value="String(data.config.link_url ?? '')"
            @update:model-value="(value) => updateConfig({ link_url: String(value).trim() })"
          />
        </div>
        <div class="space-y-1">
          <Label class="text-[11px]">Botão</Label>
          <Input
            class="h-7 text-xs"
            maxlength="40"
            placeholder="Abrir"
            :disabled="isReadonly"
            :model-value="String(data.config.link_label ?? '')"
            @update:model-value="(value) => updateConfig({ link_label: String(value) })"
          />
        </div>
      </div>
      <div class="space-y-1">
        <Label class="text-[11px]">Imagem (opcional)</Label>
        <Input
          class="h-7 text-xs"
          placeholder="https://..."
          :disabled="isReadonly"
          :model-value="String(data.config.image_url ?? '')"
          @update:model-value="(value) => updateConfig({ image_url: String(value).trim() })"
        />
      </div>
      <div class="space-y-1">
        <Label class="text-[11px]">Fica no Inbox por (horas)</Label>
        <Input
          type="number"
          min="1"
          max="2160"
          class="h-7 text-xs"
          :disabled="isReadonly"
          :model-value="(data.config.expires_hours as number | null) ?? 72"
          @update:model-value="(value) => updateConfig({ expires_hours: Number(value) || 72 })"
        />
        <p class="text-[10px] text-muted-foreground">Só aparece com o Inbox ligado na instalação do Pulse. Sem ele, o passo é pulado.</p>
      </div>
    </div>

    <template #handles>
      <Handle type="target" :position="Position.Top" />
      <Handle type="source" :position="Position.Bottom" />
    </template>
  </FlowNodeShell>
</template>

<script setup lang="ts">
import { MARKETING_CHANNEL_NAMES } from "@/contracts/marketingAssets";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import { computed, inject, ref, watch, type Ref } from "vue";
import { Handle, Position, useVueFlow, type NodeProps } from "@vue-flow/core";
import { AppWindow, Bell, CheckCircle2, Code2, Mail, MessageSquare, Reply, Send } from "lucide-vue-next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import FlowNodeShell from "@/components/campaign-flow/FlowNodeShell.vue";
import FlowCodeFields from "@/components/campaign-flow/FlowCodeFields.vue";
import FlowTelegramFields from "@/components/campaign-flow/FlowTelegramFields.vue";
import type { FlowMode } from "@/contracts/campaignFlow";
import { flowCodeOutputs } from "@/lib/flowCode";
import type { TelegramChat } from "@/contracts/telegram";
import type { FlowCanvasNodeData } from "@/lib/flowDefinition";
import type { MarketingAsset, MarketingAssetSummary } from "@/contracts/marketingAssets";
import { getMarketingAsset } from "@/services/marketingAssets";

const props = defineProps<NodeProps<FlowCanvasNodeData>>();
const { updateNodeData, getNodes } = useVueFlow();
const isReadonly = inject<Ref<boolean>>("flowReadonly", ref(false));
const flowAssets = inject<Ref<MarketingAssetSummary | null> | null>("flowAssets", null);
const telegramChats = inject<Ref<TelegramChat[] | null> | null>("flowTelegramChats", null);
const flowTriggerMode = inject<Ref<FlowMode | null> | null>("flowTriggerMode", null);
const previewAsset = ref<MarketingAsset | null>(null);
const isLoadingAsset = ref(false);

const isMessageNode = computed(() => ["send_sms", "send_email", "send_popup"].includes(props.data.nodeType));
const isTelegramNode = computed(() => ["send_telegram", "reply_telegram"].includes(props.data.nodeType));
const isCodeNode = computed(() => props.data.nodeType === "run_code");
const triggerMode = computed(() => flowTriggerMode?.value ?? null);
const codeVariables = computed(() => (isTelegramNode.value ? flowCodeOutputs(getNodes.value) : []));
const telegramSendNodes = computed(() => {
  const sends = getNodes.value.filter((node) => node.data?.nodeType === "send_telegram");
  return sends.map((node, index) => ({
    id: node.id,
    label: sends.length > 1 ? `${node.data?.label || "Enviar no Telegram"} (${index + 1})` : node.data?.label || "Enviar no Telegram",
  }));
});
const telegramChatList = computed(() => telegramChats?.value ?? null);
const telegramAssets = computed(() => flowAssets?.value?.telegram ?? []);
const isNotificationNode = computed(() => props.data.nodeType === "send_notification");
const variablesHint = "{{first_name}} e {{valor}}";
const channel = computed(() => props.data.nodeType === "send_email" ? "email" : props.data.nodeType === "send_popup" ? "popup" : "sms");
const channelLabel = computed(() => ({ email: "E-mail", popup: "pop-up", sms: "SMS" })[channel.value]);
const manageRoute = computed(() => ({ email: "marketing.emails", popup: "marketing.popups", sms: "marketing.sms" })[channel.value]);
const selectedAssetId = computed(() => {
  const value = Number(props.data.config.asset_id);
  return Number.isFinite(value) && value > 0 ? value : null;
});
const availableAssets = computed(() => flowAssets?.value?.[channel.value] ?? []);
const legacyContent = computed(() => String(props.data.config.message || ""));
const bodyPreview = computed(() => (previewAsset.value?.body || "").slice(0, 600));
const legacyPreview = computed(() => legacyContent.value.slice(0, 400));

const actionIcon = computed(() => {
  if (props.data.nodeType === "send_sms") return MessageSquare;
  if (props.data.nodeType === "send_email") return Mail;
  if (props.data.nodeType === "send_popup") return AppWindow;
  if (props.data.nodeType === "send_notification") return Bell;
  if (props.data.nodeType === "send_telegram") return Send;
  if (props.data.nodeType === "reply_telegram") return Reply;
  if (props.data.nodeType === "run_code") return Code2;
  return CheckCircle2;
});

watch(selectedAssetId, (assetId) => isMessageNode.value && loadPreview(assetId), { immediate: true });

async function loadPreview(assetId: number | null) {
  previewAsset.value = null;
  if (!assetId) return;
  isLoadingAsset.value = true;
  try {
    previewAsset.value = await getMarketingAsset(assetId);
  } catch {
    previewAsset.value = null;
  } finally {
    isLoadingAsset.value = false;
  }
}

function selectAsset(selected: string | number | null) {
  const value = Number(selected) || null;
  previewAsset.value = null;
  updateConfig({ asset_id: value });
  loadPreview(value);
}

function updateLinkId(value: unknown) {
  updateConfig({
    link_id: value === "" || value === null
      ? null
      : typeof value === "string" && !Number.isNaN(Number(value))
        ? Number(value)
        : value,
  });
}

function updateConfig(config: Record<string, unknown>) {
  updateNodeData(props.id, { config: { ...props.data.config, ...config } });
}
</script>
