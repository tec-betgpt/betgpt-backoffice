<script setup lang="ts">
import { ref, watch } from "vue";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const props = defineProps<{
  modelValue?: string;
  class?: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const HEX = /^#[0-9a-f]{6}$/i;

const text = ref(props.modelValue ?? "#000000");

watch(
  () => props.modelValue,
  (value) => {
    if (value && HEX.test(value)) text.value = value;
  },
);

function commit(value: string) {
  if (!HEX.test(value)) return;
  const normalized = value.toLowerCase();
  text.value = normalized;
  emit("update:modelValue", normalized);
}

function onTextInput(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  text.value = value;
  if (HEX.test(value)) emit("update:modelValue", value.toLowerCase());
}

function onBlur() {
  if (!HEX.test(text.value)) text.value = props.modelValue ?? "#000000";
}
</script>

<template>
  <div :class="cn('flex items-center gap-2', props.class)">
    <input
      type="color"
      :value="modelValue ?? '#000000'"
      class="h-9 w-10 cursor-pointer rounded-md border border-input bg-transparent p-0.5"
      @input="commit(($event.target as HTMLInputElement).value)"
    />
    <Input
      type="text"
      :model-value="text"
      maxlength="7"
      class="h-9 w-28 font-mono text-xs uppercase"
      @input="onTextInput"
      @blur="onBlur"
    />
  </div>
</template>
