<script setup lang="ts">
withDefaults(
  defineProps<{
    count?: number;
    height?: string;
  }>(),
  { count: 6, height: "h-40" },
);
</script>

<template>
  <div
    class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    aria-busy="true"
    aria-live="polite"
    aria-label="Carregando"
  >
    <div
      v-for="index in count"
      :key="index"
      data-test="skeleton-card"
      class="flex animate-pulse flex-col gap-1.5 overflow-hidden rounded-xl border border-border bg-card p-3.5"
      :class="height"
    >
      <div class="h-4 w-1/3 shrink-0 rounded bg-muted" />
      <div class="h-3 w-2/3 shrink-0 rounded bg-muted" />
      <div class="h-3 w-1/2 shrink-0 rounded bg-muted" />
      <div class="min-h-0 flex-1 rounded bg-muted" />
    </div>
  </div>
</template>
