<template>
  <div class="grid gap-4">
    <div v-for="i in count" :key="i" class="space-y-2 rounded-lg border p-4">
      <Skeleton class="h-3 w-2/3" />
      <Skeleton class="h-7 w-1/2" />
      <Skeleton v-if="hint" class="h-3 w-3/4" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Skeleton } from "@/components/ui/skeleton";

withDefaults(defineProps<{ count?: number; hint?: boolean }>(), { count: 4, hint: false });
</script>
