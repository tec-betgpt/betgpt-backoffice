<script setup lang="ts">
import { computed } from "vue";
import { Eye, Pencil, Users } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABEL,
  RARITY_META,
  type Achievement,
} from "@/services/gamification/achievements";

const props = defineProps<{ achievement: Achievement; canManage: boolean }>();
const emit = defineEmits<{ edit: []; open: [] }>();

const rarity = computed(() => RARITY_META[props.achievement.rarity] ?? RARITY_META.common);
</script>

<template>
  <Card :class="cn('flex h-full flex-col items-center gap-2 p-4 text-center', rarity.cardClass)">
    <div class="flex w-full items-start justify-between">
      <Badge v-if="achievement.systemCode" variant="outline" class="text-[10px]">Sistema</Badge>
      <div v-if="canManage" class="ml-auto flex items-center gap-0.5">
        <Button variant="ghost" size="icon" class="h-7 w-7" data-test="edit-achievement" @click="emit('edit')">
          <Pencil class="h-3.5 w-3.5" />
        </Button>
        <Button variant="ghost" size="icon" class="h-7 w-7" @click="emit('open')">
          <Eye class="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>

    <span class="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white/10 bg-black/20 text-3xl">
      <img v-if="achievement.image" :src="achievement.image" alt="" class="h-full w-full rounded-full object-contain" />
      <template v-else>{{ achievement.icon || "🏅" }}</template>
    </span>

    <h3 class="text-sm font-semibold">{{ achievement.name }}</h3>

    <div class="flex items-center gap-1.5">
      <Badge variant="outline" :class="rarity.badgeClass">{{ rarity.label }}</Badge>
      <span class="text-xs text-muted-foreground">{{ CATEGORY_LABEL[achievement.category] }}</span>
    </div>

    <p class="line-clamp-3 text-xs text-muted-foreground">{{ achievement.description }}</p>

    <div class="mt-auto w-full border-t border-white/10 pt-2">
      <Button variant="ghost" size="sm" class="w-full text-xs text-muted-foreground">
        <Users class="mr-1.5 h-3.5 w-3.5" />
        {{ achievement.leadCount }} leads
      </Button>
    </div>
  </Card>
</template>
