<template>
  <div class="nodrag nowheel space-y-2">
    <div class="space-y-1">
      <Label class="text-[11px]">Código *</Label>
      <div class="flex max-h-72 overflow-auto rounded-md border border-input bg-background focus-within:ring-1 focus-within:ring-ring" data-testid="code-editor">
        <div class="select-none border-r bg-muted/40 px-1.5 py-2 text-right font-mono text-[11px] leading-[18px] text-muted-foreground" aria-hidden="true">
          <div v-for="line in lineCount" :key="line" :class="line === errorLine ? 'font-semibold text-destructive' : ''">{{ line }}</div>
        </div>
        <textarea
          ref="textarea"
          :value="code"
          :rows="lineCount + 1"
          :disabled="disabled"
          aria-label="Código JavaScript"
          spellcheck="false"
          autocapitalize="off"
          autocomplete="off"
          class="block min-w-0 flex-1 resize-none overflow-x-auto overflow-y-hidden whitespace-pre bg-transparent px-2 py-2 font-mono text-[11px] leading-[18px] outline-none"
          @input="setCode(($event.target as HTMLTextAreaElement).value)"
          @keydown.tab.prevent="insertIndent"
        />
      </div>
      <p class="text-[10px] text-muted-foreground">
        Devolva um objeto (<code>return { giros }</code>) ou o formato do n8n. Recebe <code>vars</code> e <code>jogador</code>
        (vazio no fluxo por horário). Sem internet nem arquivos; até 3 s por execução.
      </p>
      <p v-if="tooLong" class="text-[10px] text-destructive">O código passa do limite de 20 KB.</p>
    </div>

    <div class="flex items-center gap-2">
      <Button type="button" size="sm" variant="outline" class="h-7 px-2 text-xs" :disabled="!canTest" @click="test">
        <Play class="mr-1 size-3" />
        {{ isTesting ? "Rodando..." : "Testar" }}
      </Button>
      <span v-if="isPlayerFlow" class="text-[10px] text-muted-foreground">Usa um jogador de exemplo.</span>
    </div>

    <div v-if="result" class="space-y-1.5 rounded-md border bg-muted/30 p-2 text-[11px]" data-testid="code-result">
      <p v-if="!result.ok" class="whitespace-pre-wrap text-destructive">
        {{ result.error }}<template v-if="result.line"> (linha {{ result.line }})</template>
      </p>
      <div v-else-if="Object.keys(result.vars).length" class="space-y-1">
        <p class="font-medium">Variáveis para os próximos nós</p>
        <div v-for="(value, name) in result.vars" :key="name" class="flex gap-1.5">
          <code class="shrink-0 rounded bg-background px-1">{{ variableToken(String(name)) }}</code>
          <span class="truncate text-muted-foreground" :title="value">{{ value }}</span>
        </div>
      </div>
      <p v-else class="text-muted-foreground">Rodou, mas não devolveu nenhuma variável.</p>

      <div v-if="result.logs.length" class="space-y-0.5">
        <p class="font-medium">console.log</p>
        <pre class="max-h-24 overflow-auto whitespace-pre-wrap font-mono text-[10px] text-muted-foreground">{{ result.logs.join("\n") }}</pre>
      </div>
    </div>
    <p v-else-if="guessedOutputs.length" class="text-[10px] text-muted-foreground">
      Variáveis: {{ guessedOutputs.map(variableToken).join(", ") }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { Play } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import type { FlowCodeRunResult } from "@/contracts/campaignFlow";
import { normalizeApiError } from "@/lib/apiError";
import { guessCodeOutputs } from "@/lib/flowCode";
import { runFlowCode } from "@/services/campaigns";

const MAX_CODE_BYTES = 20480;

const props = defineProps<{
  config: Record<string, unknown>;
  disabled?: boolean;
  isPlayerFlow?: boolean;
}>();

const emit = defineEmits<{
  (e: "update", config: Record<string, unknown>): void;
}>();

const textarea = ref<HTMLTextAreaElement | null>(null);
const result = ref<FlowCodeRunResult | null>(null);
const isTesting = ref(false);

const code = computed(() => String(props.config.code ?? ""));
const lineCount = computed(() => code.value.split("\n").length);
const tooLong = computed(() => new TextEncoder().encode(code.value).length > MAX_CODE_BYTES);
const canTest = computed(() => !isTesting.value && code.value.trim() !== "" && !tooLong.value);
const errorLine = computed(() => (result.value && !result.value.ok ? result.value.line : null));
const guessedOutputs = computed(() => guessCodeOutputs(code.value));

function variableToken(name: string) {
  return `{{${name}}}`;
}

function setCode(value: string) {
  result.value = null;
  emit("update", { code: value, outputs: [] });
}

async function insertIndent() {
  const element = textarea.value;
  if (!element || props.disabled) return;

  const { selectionStart: start, selectionEnd: end } = element;
  setCode(`${code.value.slice(0, start)}  ${code.value.slice(end)}`);

  await nextTick();
  element.setSelectionRange(start + 2, start + 2);
}

async function test() {
  isTesting.value = true;
  try {
    result.value = await runFlowCode({ code: code.value, player: props.isPlayerFlow });
    if (result.value.ok) emit("update", { outputs: Object.keys(result.value.vars) });
  } catch (error) {
    result.value = { ok: false, vars: {}, logs: [], error: normalizeApiError(error).message ?? "Não foi possível testar o código.", line: null };
  } finally {
    isTesting.value = false;
  }
}
</script>
