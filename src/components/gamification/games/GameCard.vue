<script setup lang="ts">
import { computed } from "vue";
import { Eye, Settings2 } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { GameDefinition } from "@/contracts/gamification";

const props = defineProps<{
  game: GameDefinition;
  enabled: boolean;
  canManage: boolean;
  busy: boolean;
}>();

const emit = defineEmits<{
  toggle: [enabled: boolean];
  preview: [];
  configure: [];
}>();

const enabledClass = computed(() =>
  props.enabled
    ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-400"
    : "border-border bg-muted text-muted-foreground",
);

function onToggle() {
  if (!props.canManage || props.busy) return;
  emit("toggle", !props.enabled);
}
</script>

<template>
  <Card class="flex flex-col">
    <CardHeader class="flex-row items-start gap-4 space-y-0">
      <img
        :src="game.icon"
        :alt="game.name"
        class="h-14 w-14 shrink-0 rounded-lg border border-border object-cover"
        loading="lazy"
      />
      <div class="min-w-0 flex-1 space-y-1">
        <div class="flex items-start justify-between gap-2">
          <h3 class="font-semibold leading-tight">{{ game.name }}</h3>
          <Badge variant="outline" :class="cn('shrink-0', enabledClass)">
            {{ enabled ? "Ativo" : "Inativo" }}
          </Badge>
        </div>
        <p class="line-clamp-2 text-sm text-muted-foreground">{{ game.description }}</p>
      </div>
    </CardHeader>

    <CardContent class="flex-1" />

    <CardFooter class="flex items-center justify-between gap-2 border-t border-border pt-4">
      <div class="flex items-center gap-2">
        <button
          type="button"
          role="switch"
          :aria-checked="enabled"
          :disabled="!canManage || busy"
          :data-test="`toggle-${game.code}`"
          :class="
            cn(
              'relative inline-flex h-5 w-9 items-center rounded-full border-2 border-transparent transition-colors disabled:cursor-not-allowed disabled:opacity-60',
              enabled ? 'bg-primary' : 'bg-input',
            )
          "
          @click="onToggle"
        >
          <span
            :class="
              cn(
                'pointer-events-none block h-4 w-4 rounded-full bg-background shadow transition-transform',
                enabled ? 'translate-x-4' : 'translate-x-0',
              )
            "
          />
        </button>
        <span class="text-sm">Habilitado</span>
      </div>

      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          :data-test="`preview-${game.code}`"
          @click="emit('preview')"
        >
          <Eye class="mr-1.5 h-3.5 w-3.5" />
          Preview
        </Button>
        <Button
          variant="outline"
          size="sm"
          :data-test="`configure-${game.code}`"
          @click="emit('configure')"
        >
          <Settings2 class="mr-1.5 h-3.5 w-3.5" />
          Configurar
        </Button>
      </div>
    </CardFooter>
  </Card>
</template>
