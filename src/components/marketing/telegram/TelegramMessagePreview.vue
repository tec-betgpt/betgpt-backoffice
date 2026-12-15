<template>
  <div class="rounded-xl bg-[#8fb6d6] p-4 dark:bg-[#0e1621]">
    <div class="max-w-[420px] rounded-2xl rounded-bl-sm bg-white px-3 py-2 text-[15px] leading-snug text-[#000] shadow-sm dark:bg-[#182533] dark:text-[#f5f5f5]">
      <div v-if="botName" class="mb-0.5 text-sm font-semibold text-[#3a8bd1]">{{ botName }}</div>
      <!-- v-html seguro: o texto passa pelo mesmo filtro de tags do envio -->
      <div v-if="rendered" class="telegram-message whitespace-pre-wrap break-words" v-html="rendered" />
      <div v-else class="text-sm italic text-muted-foreground">A mensagem aparece aqui.</div>
      <div class="mt-1 text-right text-[11px] text-[#8b9fae]">{{ time }}</div>
    </div>
    <p v-if="length > TELEGRAM_MAX_LENGTH" class="mt-2 text-xs font-medium text-red-900 dark:text-red-300">
      {{ length }} / {{ TELEGRAM_MAX_LENGTH }} caracteres: o Telegram recusa mensagens maiores.
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { TELEGRAM_MAX_LENGTH, sanitizeTelegramHtml, telegramVisibleLength } from "@/lib/telegramHtml";

const props = withDefaults(defineProps<{ body: string; botName?: string | null }>(), { botName: null });

const rendered = computed(() => sanitizeTelegramHtml(props.body, { preview: true }));
const length = computed(() => telegramVisibleLength(props.body));
const time = new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
</script>

<style scoped>
.telegram-message :deep(a) {
  color: #168acd;
  text-decoration: underline;
}
.telegram-message :deep(code),
.telegram-message :deep(pre) {
  font-family: ui-monospace, monospace;
  font-size: 0.875em;
  border-radius: 4px;
  background: rgb(0 0 0 / 0.06);
  padding: 0 0.25em;
}
.telegram-message :deep(pre) {
  display: block;
  padding: 0.5em;
}
.telegram-message :deep(blockquote) {
  border-left: 3px solid #3a8bd1;
  padding-left: 0.5em;
}
.telegram-message :deep(tg-spoiler) {
  background: rgb(0 0 0 / 0.15);
  border-radius: 4px;
}
</style>
