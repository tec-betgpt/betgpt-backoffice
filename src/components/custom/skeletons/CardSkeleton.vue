<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between gap-4 space-y-0">
      <div class="w-full space-y-2">
        <Skeleton class="h-5 w-40" />
        <Skeleton v-if="description" class="h-4 w-2/3 max-w-md" />
      </div>
      <div v-if="actions" class="flex shrink-0 gap-2">
        <Skeleton v-for="i in actions" :key="i" class="h-8 w-24" />
      </div>
    </CardHeader>
    <CardContent v-if="$slots.default || rows" class="space-y-3 pt-0">
      <slot>
        <Skeleton v-for="i in rows" :key="i" class="h-10 w-full" />
      </slot>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

withDefaults(defineProps<{ description?: boolean; actions?: number; rows?: number }>(), {
  description: true,
  actions: 0,
  rows: 3,
});
</script>
