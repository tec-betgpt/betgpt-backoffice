<script setup lang="ts">
import type { Component } from "vue";

defineProps<{
  title: string;
  description?: string;
  icon?: Component;
}>();
</script>

<template>
  <div class="w-full flex justify-between items-start gap-4 max-sm:flex-col">
    <div class="space-y-1">
      <h2 class="text-2xl font-bold tracking-tight flex items-center gap-2">
        <component :is="icon" v-if="icon" class="h-5 w-5 text-primary" />
        {{ title }}
      </h2>
      <p v-if="description" class="text-sm text-muted-foreground">{{ description }}</p>
    </div>

    <div class="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:justify-start">
      <slot name="actions" />
    </div>
  </div>
</template>
