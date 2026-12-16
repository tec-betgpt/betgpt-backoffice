<template>
  <div class="space-y-6">
    <div>
      <h3 class="text-base font-semibold">Canais</h3>
      <p class="mt-1 text-sm text-muted-foreground">Selecione os canais que deseja utilizar na campanha.</p>
    </div>

    <CampaignValidationList :errors="errors" :warnings="warnings" />

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <button
        v-for="option in visibleChannelOptions"
        :key="option.value"
        type="button"
        :disabled="readonly"
        :aria-pressed="isSelected(option.value)"
        class="relative flex min-h-32 flex-col items-center justify-center gap-3 rounded-lg border bg-background p-5 text-sm font-medium shadow-sm transition-colors hover:border-primary hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
        :class="isSelected(option.value) ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary' : 'bg-background'"
        @click="toggleChannel(option.value)"
      >
        <component :is="channelIcon(option.value)" class="size-8" stroke-width="1.8" />
        {{ channelLabel(option.value) }}
        <Check v-if="isSelected(option.value)" class="absolute right-2 top-2 size-4" />
      </button>
    </div>

    <Alert v-if="summaryError" variant="destructive"><AlertDescription>{{ summaryError }}</AlertDescription></Alert>

    <Alert v-if="hasSiteChannel">
      <AlertDescription>
        <template v-if="isSelected('webpush')">
          O Web Push chega pelo Elevate Pulse, só para jogadores que ativaram as notificações no site. Use em uma campanha
          só desse canal; para SMS ou e-mail, crie outra campanha.
        </template>
        <template v-else>
          Inbox e OnSite chegam pelo Elevate Pulse, só para jogadores logados que o site já reconheceu. Use em uma campanha
          só desse canal; para SMS ou e-mail, crie outra campanha.
        </template>
      </AlertDescription>
    </Alert>

    <Card v-for="channel in selectedChannels" :key="channel" class="overflow-hidden">
      <CardHeader class="pb-4">
        <div class="flex items-center gap-2">
          <component :is="channelIcon(channel)" class="size-5 text-muted-foreground" />
          <CardTitle class="text-base">{{ channelLabel(channel) }}</CardTitle>
          <Badge v-if="messageFor(channel)?.asset_id" variant="secondary">Asset</Badge>
        </div>
      </CardHeader>
      <CardContent class="space-y-4">
        <SearchableCombobox
          :model-value="messageFor(channel)?.asset_id ?? null"
          :options="(summary?.[channel] || []).map((asset) => ({ value: asset.id, label: asset.name }))"
          :loading="summaryLoading"
          placeholder="Selecionar template"
          search-placeholder="Buscar template..."
          :no-options-text="`Nenhum template de ${MARKETING_CHANNEL_NAMES[channel]} neste projeto.`"
          :create-label="readonly || !projectId ? '' : `Criar template de ${MARKETING_CHANNEL_NAMES[channel]}`"
          :disabled="readonly || selectingChannel === channel"
          @update:model-value="selectAsset(channel, $event)"
          @create="openCreate(channel)"
        />

        <p v-if="selectingChannel === channel" class="text-xs text-muted-foreground">Carregando conteúdo do asset...</p>
        <Alert v-if="messageFor(channel) && !messageFor(channel)?.asset_id && messageFor(channel)?.body?.trim()">
          <AlertDescription>Este rascunho usa conteúdo inline legado. Ele será preservado até você selecionar um asset.</AlertDescription>
        </Alert>

        <div v-if="messageFor(channel)">
          <Button
            variant="outline"
            size="sm"
            :disabled="previewLoadingChannel === channel"
            :aria-label="`Pré-visualizar ${channelLabel(channel)}`"
            @click="openPreview(channel)"
          >
            <Eye class="mr-2 size-4" />
            {{ previewLoadingChannel === channel ? "Carregando..." : "Pré-visualizar" }}
          </Button>
        </div>
      </CardContent>
    </Card>

    <MarketingAssetFormDialog
      v-model:open="isCreateOpen"
      :channel="creatingChannel"
      :project-id="projectId"
      @saved="assetCreated"
    />
    <MarketingAssetPreviewDialog v-model:open="isPreviewOpen" :asset="previewAsset" />
  </div>
</template>

<script setup lang="ts">
import { MARKETING_CHANNEL_NAMES } from "@/contracts/marketingAssets";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import { computed, ref, watch } from "vue";
import type { Component } from "vue";
import {
  Bell,
  Check,
  Eye,
  Inbox,
  Mail,
  MessageCircle,
  MessageSquareText,
  PanelsTopLeft,
  Mic,
  Radio,
  SendHorizontal,
} from "lucide-vue-next";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import MarketingAssetFormDialog from "@/components/marketing/MarketingAssetFormDialog.vue";
import MarketingAssetPreviewDialog from "@/components/marketing/MarketingAssetPreviewDialog.vue";
import CampaignValidationList from "./CampaignValidationList.vue";
import type { CampaignChannel, CampaignMessagePayload, CampaignValidationItem } from "@/contracts/campaigns";
import {
  MARKETING_CHANNEL_LABELS,
  MARKETING_CHANNEL_OPTIONS,
  type MarketingAsset,
  type MarketingAssetSummary,
} from "@/contracts/marketingAssets";
import { getMarketingAsset, getMarketingAssetSummary } from "@/services/marketingAssets";
import { applyAssetToMessage, createChannelMessage } from "./campaignChannels";

const props = withDefaults(defineProps<{
  projectId: number | null;
  errors?: CampaignValidationItem[];
  warnings?: CampaignValidationItem[];
  loading?: boolean;
  readonly?: boolean;
  onSave?: () => void | Promise<void>;
}>(), { errors: () => [], warnings: () => [], loading: false, readonly: false });

const model = defineModel<CampaignMessagePayload[]>({ required: true });
const emit = defineEmits<{ (event: "change"): void }>();
const summary = ref<MarketingAssetSummary | null>(null);
const summaryLoading = ref(false);
const summaryError = ref("");
const selectingChannel = ref<CampaignChannel | null>(null);
const creatingChannel = ref<CampaignChannel>("sms");
const isCreateOpen = ref(false);
const isPreviewOpen = ref(false);
const previewAsset = ref<MarketingAsset | null>(null);
const previewLoadingChannel = ref<CampaignChannel | null>(null);
const assetCache = new Map<number, MarketingAsset>();
const channelOptions = MARKETING_CHANNEL_OPTIONS;
const icons: Record<CampaignChannel, Component> = {
  email: Mail,
  inbox: Inbox,
  webpush: Bell,
  sms: MessageSquareText,
  popup: PanelsTopLeft,
  callcenter: Mic,
  whatsapp: MessageCircle,
  rcs: Radio,
  telegram: SendHorizontal,
};

const visibleChannelOptions = computed(() =>
  channelOptions.filter((option) => option.value !== "rcs" || isSelected("rcs")),
);
const hasSiteChannel = computed(() => isSelected("inbox") || isSelected("popup") || isSelected("webpush"));
const selectedChannels = computed(() =>
  visibleChannelOptions.value.map((option) => option.value).filter((channel) => isSelected(channel)),
);

watch(() => props.projectId, loadSummary, { immediate: true });

async function loadSummary() {
  summary.value = null;
  summaryError.value = "";
  if (!props.projectId) return;
  summaryLoading.value = true;
  try {
    summary.value = await getMarketingAssetSummary(props.projectId);
  } catch (error: any) {
    summaryError.value = error?.response?.data?.message || error?.message || "Não foi possível carregar os assets.";
  } finally {
    summaryLoading.value = false;
  }
}

function isSelected(channel: CampaignChannel) {
  return model.value.some((message) => message.channel === channel);
}

function messageFor(channel: CampaignChannel) {
  return model.value.find((message) => message.channel === channel);
}

function toggleChannel(channel: CampaignChannel) {
  const index = model.value.findIndex((message) => message.channel === channel);
  if (index >= 0) {
    model.value.splice(index, 1);
  } else {
    model.value.push(createChannelMessage(channel));
  }
  emit("change");
}

async function selectAsset(channel: CampaignChannel, value: unknown) {
  const assetId = Number(value);
  if (!assetId || props.readonly) return;
  selectingChannel.value = channel;
  summaryError.value = "";
  try {
    const asset = await getMarketingAsset(assetId);
    applyAsset(channel, asset);
  } catch (error: any) {
    summaryError.value = error?.response?.data?.message || error?.message || "Não foi possível carregar o asset.";
  } finally {
    selectingChannel.value = null;
  }
}

function applyAsset(channel: CampaignChannel, asset: MarketingAsset) {
  assetCache.set(asset.id, asset);
  const index = model.value.findIndex((message) => message.channel === channel);
  const current = model.value[index] ?? createChannelMessage(channel);
  const message = applyAssetToMessage(current, asset);
  if (index >= 0) model.value.splice(index, 1, message);
  else model.value.push(message);
  emit("change");
}

function openCreate(channel: CampaignChannel) {
  creatingChannel.value = channel;
  isCreateOpen.value = true;
}

async function assetCreated(asset: MarketingAsset) {
  await loadSummary();
  applyAsset(creatingChannel.value, asset);
}

async function openPreview(channel: CampaignChannel) {
  const message = messageFor(channel);
  if (!message) return;

  previewLoadingChannel.value = channel;
  summaryError.value = "";
  try {
    const cached = message.asset_id ? assetCache.get(message.asset_id) : null;
    const related = isCompleteAsset(message.asset) ? message.asset : null;
    previewAsset.value = cached
      ?? related
      ?? (message.asset_id ? await getMarketingAsset(message.asset_id) : snapshotAsset(channel, message));
    if (message.asset_id && previewAsset.value) assetCache.set(message.asset_id, previewAsset.value);
    isPreviewOpen.value = true;
  } catch (error: any) {
    summaryError.value = error?.response?.data?.message || error?.message || "Não foi possível carregar a pré-visualização.";
  } finally {
    previewLoadingChannel.value = null;
  }
}

function isCompleteAsset(asset: CampaignMessagePayload["asset"]): asset is MarketingAsset {
  return Boolean(asset && "body" in asset && "channel" in asset && "payload" in asset);
}

function snapshotAsset(channel: CampaignChannel, message: CampaignMessagePayload): MarketingAsset {
  const metadata = isRecord(message.metadata) ? message.metadata : {};
  const payload = isRecord(metadata.asset_payload) ? metadata.asset_payload : null;
  return {
    id: message.asset_id ?? message.id ?? 0,
    project_id: props.projectId ?? 0,
    channel: message.channel ?? channel,
    name: selectedAssetName(channel) ?? channelLabel(channel),
    subject: message.subject ?? null,
    body: message.body ?? "",
    locale: message.locale ?? null,
    payload,
    variables: message.variables ?? null,
    metadata: message.metadata ?? null,
    audio_url: typeof payload?.audio_url === "string" ? payload.audio_url : null,
    created_at: null,
    updated_at: null,
  };
}

function isRecord(value: unknown): value is Record<string, any> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function selectedAssetName(channel: CampaignChannel) {
  const message = messageFor(channel);
  return summary.value?.[channel]?.find((asset) => asset.id === message?.asset_id)?.name
    ?? message?.asset?.name
    ?? null;
}

function channelIcon(channel: CampaignChannel) {
  return icons[channel];
}

function channelLabel(channel: CampaignChannel) {
  const labels: Record<CampaignChannel, string> = {
    email: "Email",
    inbox: "Inbox",
    webpush: "Web Push",
    sms: "SMS",
    popup: "OnSite",
    callcenter: "Voz",
    whatsapp: "WhatsApp",
    rcs: MARKETING_CHANNEL_LABELS.rcs,
    telegram: MARKETING_CHANNEL_LABELS.telegram,
  };
  return labels[channel];
}
</script>
