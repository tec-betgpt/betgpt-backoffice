<script setup lang="ts">
import { computed } from "vue";
import type { GamificationLevel, TagRef } from "@/contracts/gamification";

const props = defineProps<{
  levels: GamificationLevel[];
  levelIds: number[];
  tags: TagRef[];
  tagIds: number[];
  levelsLabel?: string;
  tagsLabel?: string;
}>();

const levelNames = computed(() => {
  if (!props.levelIds.length) return "Todos os níveis";
  const names = props.levels
    .filter((level) => props.levelIds.includes(level.level))
    .map((level) => level.name);
  return names.length ? names.join(", ") : `${props.levelIds.length} níveis`;
});

const tagNames = computed(() => {
  if (!props.tagIds.length) return "Todas as tags";
  const names = props.tags
    .filter((tag) => props.tagIds.includes(tag.id))
    .map((tag) => tag.name);
  return names.length ? names.join(", ") : `${props.tagIds.length} tags`;
});
</script>

<template>
  <span class="text-sm">
    <span class="text-muted-foreground">{{ levelsLabel ?? "Níveis" }}:</span>
    <span class="text-foreground"> {{ levelNames }}</span>
    <span class="mx-1 text-muted-foreground">·</span>
    <span class="text-muted-foreground">{{ tagsLabel ?? "Tags" }}:</span>
    <span class="text-foreground"> {{ tagNames }}</span>
  </span>
</template>
