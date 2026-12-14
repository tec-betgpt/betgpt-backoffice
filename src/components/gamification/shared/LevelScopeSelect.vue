<script setup lang="ts">
import { computed, ref } from "vue";
import { Check, ChevronsUpDown } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { GamificationLevel } from "@/contracts/gamification";

const props = defineProps<{
  modelValue: number[];
  levels: GamificationLevel[];
  label?: string;
  placeholder?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{ "update:modelValue": [value: number[]] }>();

const open = ref(false);

const summary = computed(() => {
  if (!props.modelValue.length) return props.placeholder ?? "Todos os níveis";
  const names = props.levels
    .filter((level) => props.modelValue.includes(level.level))
    .map((level) => level.name);
  return names.length ? names.join(", ") : `${props.modelValue.length} níveis`;
});

function toggle(level: number) {
  const next = props.modelValue.includes(level)
    ? props.modelValue.filter((id) => id !== level)
    : [...props.modelValue, level].sort((a, b) => a - b);

  emit("update:modelValue", next);
}
</script>

<template>
  <div class="relative">
    <Button
      type="button"
      variant="outline"
      data-test="trigger"
      :disabled="disabled"
      :class="cn('w-full justify-between font-normal', !modelValue.length && 'text-muted-foreground')"
      @click="open = !open"
    >
      <span class="truncate">{{ summary }}</span>
      <ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
    </Button>

    <div
      v-if="open"
      class="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-border bg-popover p-1 shadow-md"
    >
      <p v-if="label" class="px-2 py-1.5 text-xs font-medium text-muted-foreground">{{ label }}</p>
      <button
        v-for="level in levels"
        :key="level.level"
        type="button"
        :data-test="`option-${level.level}`"
        class="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
        @click="toggle(level.level)"
      >
        <Check
          :class="cn('h-4 w-4', modelValue.includes(level.level) ? 'opacity-100' : 'opacity-0')"
        />
        <span
          class="h-2.5 w-2.5 rounded-full"
          :style="{ backgroundColor: level.color }"
          aria-hidden="true"
        />
        <span>{{ level.name }}</span>
      </button>
      <p v-if="!levels.length" class="px-2 py-3 text-center text-xs text-muted-foreground">
        Nenhum nível configurado.
      </p>
    </div>
  </div>
</template>
