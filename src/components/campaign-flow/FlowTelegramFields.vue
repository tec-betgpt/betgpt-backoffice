<template>
  <div class="nodrag nowheel space-y-2">
    <div v-if="isSend" class="space-y-1">
      <Label class="text-[11px]">Grupos *</Label>
      <p v-if="chats === null" class="text-[10px] text-muted-foreground">Carregando grupos...</p>
      <p v-else-if="chats.length === 0" class="text-[10px] text-muted-foreground">Nenhum grupo cadastrado neste projeto.</p>
      <div v-else class="max-h-32 space-y-1 overflow-y-auto rounded-md border p-1.5">
        <label v-for="chat in chats" :key="chat.id" class="flex items-start gap-2 text-[11px]">
          <input
            type="checkbox"
            class="mt-0.5"
            :disabled="disabled"
            :checked="chatIds.includes(chat.id)"
            @change="toggleChat(chat.id, ($event.target as HTMLInputElement).checked)"
          />
          <span class="min-w-0">
            <span class="block truncate">{{ chat.name }}</span>
            <span v-if="!chat.can_post" class="block text-[10px] text-amber-600 dark:text-amber-400">O bot não pode postar aqui</span>
            <span v-else-if="chat.bot" class="block text-[10px] text-muted-foreground">@{{ chat.bot.username }}</span>
          </span>
        </label>
      </div>
      <p v-if="missingChats > 0" class="text-[10px] text-destructive">
        {{ missingChats === 1 ? "1 grupo escolhido não existe mais." : `${missingChats} grupos escolhidos não existem mais.` }}
      </p>
      <router-link :to="{ name: 'marketing.telegram' }" class="inline-block text-[10px] text-primary underline" @click.stop>
        Gerenciar bots e grupos
      </router-link>
    </div>

    <div v-else class="space-y-1">
      <Label class="text-[11px]">Responder a</Label>
      <select
        class="h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
        :disabled="disabled"
        :value="String(config.reply_to ?? '')"
        @change="update({ reply_to: ($event.target as HTMLSelectElement).value || null })"
      >
        <option value="">Último envio no Telegram</option>
        <option v-for="option in sendNodes" :key="option.id" :value="option.id">{{ option.label }}</option>
      </select>
      <p v-if="replyToMissing" class="text-[10px] text-destructive">O envio escolhido não está mais no fluxo.</p>
      <p v-else-if="sendNodes.length === 0" class="text-[10px] text-destructive">Adicione um "Enviar no Telegram" antes.</p>
      <p v-else class="text-[10px] text-muted-foreground">Responde à mensagem em cada grupo; {{ variablesHint }} repetem o sorteio daquele grupo.</p>
    </div>

    <div class="space-y-1">
      <Label class="text-[11px]">Template (opcional)</Label>
      <SearchableCombobox
        trigger-class="h-8 px-2 text-xs"
        :model-value="assetId"
        :options="assets.map((asset) => ({ value: asset.id, label: asset.name }))"
        :disabled="disabled"
        placeholder="Escrever a mensagem aqui"
        search-placeholder="Buscar template..."
        no-options-text="Nenhum template de Telegram neste projeto."
        @update:model-value="(value) => update({ asset_id: Number(value) || null })"
      />
      <button
        v-if="assetId && !disabled"
        type="button"
        class="text-[10px] text-primary underline"
        @click="update({ asset_id: null })"
      >
        Escrever a mensagem aqui em vez do template
      </button>
    </div>

    <div v-if="!assetId" class="space-y-1">
      <Label class="text-[11px]">Mensagem *</Label>
      <TelegramTextEditor
        :rows="6"
        :extra-variables="codeVariables"
        :model-value="String(config.message ?? '')"
        @update:model-value="(value) => update({ message: value })"
      />
      <p v-if="tooLong" class="text-[10px] text-destructive">Passa do limite de 4096 caracteres do Telegram.</p>
      <p v-for="error in functionErrors" :key="error" class="text-[10px] text-destructive">{{ error }}</p>
    </div>

    <details v-if="previewBody" class="rounded-md border bg-muted/30 p-2 text-[11px]">
      <summary class="cursor-pointer font-medium">Prévia{{ previewAsset ? `: ${previewAsset.name}` : "" }}</summary>
      <div class="mt-2">
        <TelegramMessagePreview :body="previewBody" />
      </div>
    </details>

    <div class="grid grid-cols-[1fr_auto] items-end gap-2">
      <div class="space-y-1">
        <Label class="text-[11px]">ID do link rastreado</Label>
        <Input
          type="number"
          min="1"
          class="h-7 text-xs"
          placeholder="Usado no {{link}}"
          :disabled="disabled"
          :model-value="(config.link_id as number | null) ?? ''"
          @update:model-value="(value) => update({ link_id: value === '' || value === null ? null : Number(value) })"
        />
      </div>
      <label class="flex h-7 items-center gap-1.5 text-[11px]">
        <input
          type="checkbox"
          :disabled="disabled"
          :checked="Boolean(config.disable_preview)"
          @change="update({ disable_preview: ($event.target as HTMLInputElement).checked })"
        />
        Sem prévia de link
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import TelegramMessagePreview from "@/components/marketing/telegram/TelegramMessagePreview.vue";
import TelegramTextEditor from "@/components/marketing/telegram/TelegramTextEditor.vue";
import type { MarketingAsset, MarketingAssetSummaryItem } from "@/contracts/marketingAssets";
import type { TelegramChat } from "@/contracts/telegram";
import { TELEGRAM_MAX_LENGTH, telegramVisibleLength } from "@/lib/telegramHtml";
import { templateFunctionErrors } from "@/lib/templateFunctions";
import { getMarketingAsset } from "@/services/marketingAssets";

const props = defineProps<{
  nodeType: "send_telegram" | "reply_telegram";
  config: Record<string, unknown>;
  disabled?: boolean;
  /** null enquanto carrega. */
  chats: TelegramChat[] | null;
  assets: MarketingAssetSummaryItem[];
  sendNodes: { id: string; label: string }[];
  /** Variáveis que os nós de código do fluxo devolvem. */
  codeVariables?: string[];
}>();

const emit = defineEmits<{
  (e: "update", config: Record<string, unknown>): void;
}>();

const variablesHint = "as variáveis do envio";
const isSend = computed(() => props.nodeType === "send_telegram");
const chatIds = computed(() => (Array.isArray(props.config.chat_ids) ? (props.config.chat_ids as unknown[]).map(Number) : []));
const missingChats = computed(() => (props.chats ? chatIds.value.filter((id) => !props.chats!.some((chat) => chat.id === id)).length : 0));
const replyToMissing = computed(() => Boolean(props.config.reply_to) && !props.sendNodes.some((node) => node.id === props.config.reply_to));
const assetId = computed(() => {
  const value = Number(props.config.asset_id);
  return Number.isFinite(value) && value > 0 ? value : null;
});
const message = computed(() => String(props.config.message ?? ""));
const tooLong = computed(() => telegramVisibleLength(message.value) > TELEGRAM_MAX_LENGTH);
const functionErrors = computed(() => templateFunctionErrors(message.value));

const previewAsset = ref<MarketingAsset | null>(null);
const previewBody = computed(() => (assetId.value ? previewAsset.value?.body ?? "" : message.value));

watch(
  assetId,
  async (id) => {
    previewAsset.value = null;
    if (!id) return;
    try {
      previewAsset.value = await getMarketingAsset(id);
    } catch {
      previewAsset.value = null;
    }
  },
  { immediate: true },
);

function update(config: Record<string, unknown>) {
  emit("update", config);
}

function toggleChat(id: number, checked: boolean) {
  const next = checked ? [...chatIds.value.filter((item) => item !== id), id] : chatIds.value.filter((item) => item !== id);
  update({ chat_ids: next });
}
</script>
