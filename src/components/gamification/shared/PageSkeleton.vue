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
      class="animate-pulse rounded-xl border border-border bg-card p-4"
      :class="height"
    >
      <div class="h-4 w-1/3 rounded bg-muted" />
      <div class="mt-3 h-3 w-2/3 rounded bg-muted" />
      <div class="mt-2 h-3 w-1/2 rounded bg-muted" />
      <div class="mt-6 h-16 rounded bg-muted" />
    </div>
  </div>
</template>
