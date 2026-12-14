<script setup lang="ts">
import { computed } from "vue";
import { cn } from "@/lib/utils";

const props = defineProps<{
  modelValue?: string;
  presets: string[];
  class?: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: string] }>();

const selected = computed(() => props.modelValue ?? "");
</script>

<template>
  <div :class="cn('flex flex-wrap gap-1.5', props.class)" role="listbox" aria-label="Ícone">
    <button
      v-for="emoji in presets"
      :key="emoji"
      type="button"
      role="option"
      :aria-pressed="selected === emoji"
      :aria-selected="selected === emoji"
      :class="
        cn(
          'flex h-9 w-9 items-center justify-center rounded-md border text-lg transition-colors',
          selected === emoji
            ? 'border-primary bg-primary/10 ring-1 ring-primary'
            : 'border-border bg-background hover:bg-accent',
        )
      "
      @click="emit('update:modelValue', emoji)"
    >
      {{ emoji }}
    </button>
  </div>
</template>
