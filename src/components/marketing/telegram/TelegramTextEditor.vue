<template>
  <div class="overflow-hidden rounded-md border border-input focus-within:ring-1 focus-within:ring-ring">
    <div class="flex flex-wrap gap-1 border-b bg-muted/40 p-1">
      <Button
        v-for="action in actions"
        :key="action.tag"
        type="button"
        variant="ghost"
        size="sm"
        class="h-7 px-2"
        :title="action.title"
        @click="wrap(action.tag)"
      >
        <component :is="action.icon" class="size-4" />
      </Button>
      <span class="mx-1 w-px self-stretch bg-border" />
      <Button
        v-for="variable in variables"
        :key="variable.text"
        type="button"
        variant="ghost"
        size="sm"
        class="h-7 px-2 font-mono text-xs"
        :title="variable.title"
        @click="insert(variable.text)"
      >
        {{ variable.label }}
      </Button>
    </div>
    <textarea
      :id="id"
      ref="textarea"
      :value="modelValue"
      :rows="rows"
      class="block w-full resize-y bg-background px-3 py-2 font-mono outline-none"
      :class="rows < 12 ? 'text-xs' : 'text-sm'"
      placeholder="Digite a mensagem. Quebras de linha saem como estão."
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from "vue";
import { Bold, Code, EyeOff, Italic, Link, Quote, Strikethrough, Underline } from "lucide-vue-next";
import { Button } from "@/components/ui/button";

const props = withDefaults(
  defineProps<{ modelValue: string; id?: string; rows?: number; extraVariables?: string[] }>(),
  { id: undefined, rows: 12, extraVariables: () => [] },
);
const emit = defineEmits<{ (event: "update:modelValue", value: string): void }>();
const textarea = ref<HTMLTextAreaElement | null>(null);

const actions = [
  { tag: "b", title: "Negrito", icon: Bold },
  { tag: "i", title: "Itálico", icon: Italic },
  { tag: "u", title: "Sublinhado", icon: Underline },
  { tag: "s", title: "Riscado", icon: Strikethrough },
  { tag: "a", title: "Link", icon: Link },
  { tag: "code", title: "Código", icon: Code },
  { tag: "blockquote", title: "Citação", icon: Quote },
  { tag: "tg-spoiler", title: "Spoiler", icon: EyeOff },
];

const builtInVariables = [
  { label: "sortear", text: "{{sortear:giros=7,8,10,12,15,20,25}}", title: "Sorteia um item da lista. Com nome (giros=), o mesmo valor volta em {{giros}}." },
  { label: "número", text: "{{numero:1-100}}", title: "Número inteiro aleatório no intervalo" },
  { label: "hora", text: "{{hora:+5min}}", title: "Hora de Brasília, com acréscimo opcional (+5min, +1h)" },
  { label: "data", text: "{{data}}", title: "Data de hoje (DD/MM), com acréscimo opcional (+1d)" },
  { label: "link", text: "{{link}}", title: "Link rastreado escolhido no nó da jornada" },
];

const variables = computed(() => [
  ...builtInVariables,
  ...props.extraVariables.map((name) => ({ label: name, text: `{{${name}}}`, title: "Variável do nó de código" })),
]);

async function insert(text: string) {
  const element = textarea.value;
  if (!element) return;

  const { selectionStart: start, selectionEnd: end } = element;
  emit("update:modelValue", `${props.modelValue.slice(0, start)}${text}${props.modelValue.slice(end)}`);

  await nextTick();
  element.focus();
  element.setSelectionRange(start + text.length, start + text.length);
}

async function wrap(tag: string) {
  const element = textarea.value;
  if (!element) return;

  const { selectionStart: start, selectionEnd: end } = element;
  const selected = props.modelValue.slice(start, end) || (tag === "a" ? "texto do link" : "texto");
  const open = tag === "a" ? '<a href="https://">' : `<${tag}>`;
  const value = `${props.modelValue.slice(0, start)}${open}${selected}</${tag}>${props.modelValue.slice(end)}`;
  emit("update:modelValue", value);

  await nextTick();
  element.focus();
  if (tag === "a") {
    // Deixa o endereço selecionado para colar o link.
    const urlStart = start + '<a href="'.length;
    element.setSelectionRange(urlStart, urlStart + "https://".length);
  } else {
    element.setSelectionRange(start + open.length, start + open.length + selected.length);
  }
}
</script>
