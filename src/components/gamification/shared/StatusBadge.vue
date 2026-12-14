<script setup lang="ts">
import { computed } from "vue";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type GamificationStatus =
  | "draft"
  | "active"
  | "paused"
  | "scheduled"
  | "finished"
  | "cancelled"
  | "archived";

const props = defineProps<{ status: GamificationStatus }>();

const META: Record<GamificationStatus, { label: string; class: string }> = {
  draft: { label: "Rascunho", class: "border-border bg-muted text-muted-foreground" },
  active: { label: "Ativo", class: "border-emerald-500/30 bg-emerald-500/15 text-emerald-400" },
  paused: { label: "Pausado", class: "border-amber-500/30 bg-amber-500/15 text-amber-400" },
  scheduled: { label: "Agendado", class: "border-sky-500/30 bg-sky-500/15 text-sky-400" },
  finished: { label: "Encerrado", class: "border-zinc-500/30 bg-zinc-500/15 text-zinc-300" },
  cancelled: { label: "Cancelado", class: "border-red-500/30 bg-red-500/15 text-red-400" },
  archived: { label: "Arquivado", class: "border-border bg-muted text-muted-foreground" },
};

const meta = computed(() => META[props.status] ?? META.draft);
</script>

<template>
  <Badge variant="outline" :class="cn('whitespace-nowrap', meta.class)">
    {{ meta.label }}
  </Badge>
</template>
