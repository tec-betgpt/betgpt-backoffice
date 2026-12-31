<script setup lang="ts">
import { computed } from "vue";
import { Copy, Pencil, Star, Trash2, Users } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Mission } from "@/services/gamification/missions";

const props = defineProps<{
  mission: Mission;
  levels: Array<{ level: number; name: string; color: string }>;
  counts: { completed: number; inProgress: number };
  canManage: boolean;
}>();

const emit = defineEmits<{
  edit: [];
  duplicate: [];
  toggle: [];
  remove: [];
  leads: [];
}>();

const TYPE_LABEL: Record<Mission["type"], string> = {
  one_time: "Única vez",
  recurring_daily: "Diária",
  recurring_weekly: "Semanal",
  recurring_monthly: "Mensal",
};

const TRIGGER_LABEL: Record<string, string> = {
  bet: "🎰 Aposta realizada",
  deposit: "💰 Depósito realizado",
  first_deposit: "🎁 Primeiro depósito",
  withdrawal: "🏦 Saque realizado",
  coupon: "🎟️ Cupom resgatado",
  freespin: "🎡 Giros recebidos",
  minigame_win: "🏆 Mini-game vencido",
  minigame_play: "🎮 Mini-game jogado",
  login: "🔑 Login efetuado",
};

const levelNames = computed(() => {
  if (!props.mission.visibilityLevels?.length) return "Todos os níveis";
  return props.levels
    .filter((level) => props.mission.visibilityLevels.includes(level.level))
    .map((level) => level.name)
    .join(", ");
});

const participationNames = computed(() => {
  if (!props.mission.participationLevels?.length) return "Todos os níveis";
  return props.levels
    .filter((level) => props.mission.participationLevels.includes(level.level))
    .map((level) => level.name)
    .join(", ");
});

const period = computed(() => {
  const from = props.mission.validFrom ? new Date(props.mission.validFrom).toLocaleDateString("pt-BR") : "Início imediato";
  const to = props.mission.validUntil ? new Date(props.mission.validUntil).toLocaleDateString("pt-BR") : "Sem expiração";
  return `${from} → ${to}`;
});

const expired = computed(
  () => Boolean(props.mission.validUntil) && new Date(props.mission.validUntil as string) < new Date(),
);

const goal = computed(() => {
  const unit = props.mission.progressType === "sum" ? "R$" : "x";
  return props.mission.progressType === "sum"
    ? `R$ ${props.mission.targetValue}`
    : `${props.mission.targetValue}x`;
});
</script>

<template>
  <Card :class="cn('flex h-full flex-col p-4', (!mission.active || expired) && 'opacity-60')">
    <div class="flex items-start gap-2">
      <span class="text-xl">{{ mission.icon || "🎯" }}</span>
      <div class="min-w-0 flex-1">
        <div class="flex items-start justify-between gap-1">
          <h3 class="truncate text-sm font-semibold">{{ mission.name }}</h3>
          <div class="flex shrink-0 items-center gap-0.5">
            <Star
              v-if="mission.featured"
              class="h-3.5 w-3.5 fill-amber-400 text-amber-400"
            />
            <Badge v-if="expired" variant="outline" class="border-red-500/40 text-red-400">Expirada</Badge>
            <Badge v-else-if="mission.active" class="bg-emerald-500/15 text-emerald-400" variant="outline">
              Ativa
            </Badge>
            <Badge v-else variant="outline">Inativa</Badge>
          </div>
        </div>
        <p class="mt-1 line-clamp-2 text-xs text-muted-foreground">
          {{ mission.description || "Sem descrição" }}
        </p>
      </div>
    </div>

    <div class="mt-2 flex items-center gap-2">
      <Badge variant="outline" class="text-[10px]">{{ TYPE_LABEL[mission.type] }}</Badge>
      <div v-if="canManage" class="ml-auto flex items-center gap-0.5">
        <Button variant="ghost" size="icon" class="h-7 w-7" data-test="edit-mission" @click="emit('edit')">
          <Pencil class="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" class="h-7 w-7" data-test="duplicate-mission" @click="emit('duplicate')">
          <Copy class="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" class="h-7 w-7" data-test="toggle-mission" @click="emit('toggle')">
          <Star class="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" class="h-7 w-7 text-destructive" data-test="remove-mission" @click="emit('remove')">
          <Trash2 class="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>

    <dl class="mt-3 space-y-1 text-xs">
      <div class="flex gap-1">
        <dt class="text-muted-foreground">Gatilho:</dt>
        <dd>{{ TRIGGER_LABEL[mission.triggerEvent] ?? mission.triggerEvent }}</dd>
      </div>
      <div class="flex gap-1">
        <dt class="text-muted-foreground">Meta:</dt>
        <dd class="font-medium">{{ goal }}</dd>
      </div>
      <div class="flex gap-1">
        <dt class="text-muted-foreground">Visível nos níveis:</dt>
        <dd class="truncate">{{ levelNames }}</dd>
      </div>
      <div class="flex gap-1">
        <dt class="text-muted-foreground">Participa nos níveis:</dt>
        <dd class="truncate">{{ participationNames }}</dd>
      </div>
    </dl>

    <div class="mt-2 flex flex-wrap items-center gap-2 text-xs">
      <span class="text-muted-foreground">Recompensas:</span>
      <span v-if="mission.rewardXp" class="text-sky-400">⚡ {{ mission.rewardXp }} XP</span>
      <span v-if="mission.rewardPoints" class="text-amber-400">🪙 {{ mission.rewardPoints }}</span>
      <span v-if="mission.rewardCustom" class="text-emerald-400">🎁 Bônus</span>
    </div>

    <div class="mt-auto space-y-1 pt-3 text-xs">
      <div class="flex items-center gap-1">
        <Users class="h-3.5 w-3.5 text-muted-foreground" />
        <span class="text-muted-foreground">Leads:</span>
        <span class="text-emerald-400">{{ counts.completed }} completaram</span>
        <span class="text-amber-400">{{ counts.inProgress }} em andamento</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="text-muted-foreground">Período: {{ period }}</span>
        <Button variant="outline" size="sm" class="h-7 text-[11px]" data-test="leads-mission" @click="emit('leads')">
          Ver leads
        </Button>
      </div>
    </div>
  </Card>
</template>
