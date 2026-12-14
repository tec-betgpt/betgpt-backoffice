<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Trash2, Upload } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import ColorField from "@/components/gamification/shared/ColorField.vue";
import { uploadGamificationMedia } from "@/services/gamification/media";
import { toast } from "vue-sonner";
import { cn } from "@/lib/utils";
import type { GamificationLevel } from "@/contracts/gamification";

const props = defineProps<{
  level: GamificationLevel;
  index: number;
  isFirst: boolean;
  isLast: boolean;
  isNew: boolean;
  canManage: boolean;
}>();

const emit = defineEmits<{ update: [level: GamificationLevel]; remove: [] }>();

const form = ref<GamificationLevel>({ ...props.level });
const uploading = ref(false);

watch(
  () => props.level,
  (value) => (form.value = { ...value }),
  { deep: true },
);

function patch(partial: Partial<GamificationLevel>) {
  form.value = { ...form.value, ...partial };
  emit("update", { ...form.value });
}

function onNumber(field: "dailySpins" | "pointsMultiplier" | "xpMultiplier" | "xpRequired", value: string) {
  patch({ [field]: Number(value) || 0 } as Partial<GamificationLevel>);
}

async function onFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file) return;

  uploading.value = true;
  try {
    const { url } = await uploadGamificationMedia(file);
    patch({ iconImage: url });
  } catch {
    toast.error("Não foi possível enviar a imagem.");
  } finally {
    uploading.value = false;
  }
}

const initial = computed(() => form.value.xpRequired === 0);
</script>

<template>
  <Card class="relative overflow-hidden" :data-test="`level-${level.level}`">
    <div class="h-1 w-full" :style="{ backgroundColor: form.color }" />

    <div class="space-y-4 p-4">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <img
            v-if="form.iconImage"
            :src="form.iconImage"
            alt=""
            class="h-12 w-12 rounded-full border border-border object-contain"
          />
          <span v-else class="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted text-2xl">
            {{ form.icon || "⭐" }}
          </span>
          <Input
            :model-value="form.name"
            maxlength="32"
            class="h-8 w-36 font-semibold"
            :disabled="!canManage"
            @input="patch({ name: ($event.target as HTMLInputElement).value })"
          />
        </div>
        <Badge v-if="isNew" variant="outline" class="text-[10px]">Não salvo</Badge>
        <Badge v-else-if="isLast" variant="outline" class="text-[10px] text-amber-400">
          ⭐ Nível Máximo
        </Badge>
      </div>

      <div v-if="isFirst" class="text-sm text-muted-foreground">Nível inicial — 0 XP</div>
      <div v-else class="flex items-center gap-2">
        <Input
          :model-value="form.xpRequired"
          type="number"
          min="1"
          class="h-8 w-24"
          :disabled="!canManage"
          @input="onNumber('xpRequired', ($event.target as HTMLInputElement).value)"
        />
        <span class="text-xs text-muted-foreground">XP para atingir</span>
      </div>

      <div class="space-y-2">
        <div class="flex items-center justify-between rounded-md border border-border px-3 py-1.5">
          <Label class="text-sm">Jogadas/Dia</Label>
          <Input
            :model-value="form.dailySpins"
            type="number"
            min="0"
            class="h-7 w-20 text-right"
            :disabled="!canManage"
            @input="onNumber('dailySpins', ($event.target as HTMLInputElement).value)"
          />
        </div>
        <div class="flex items-center justify-between rounded-md border border-border px-3 py-1.5">
          <Label class="text-sm">Mult. Pontos</Label>
          <Input
            :model-value="form.pointsMultiplier"
            type="number"
            min="0.1"
            step="0.1"
            class="h-7 w-20 text-right"
            :disabled="!canManage"
            @input="onNumber('pointsMultiplier', ($event.target as HTMLInputElement).value)"
          />
        </div>
        <div class="flex items-center justify-between rounded-md border border-border px-3 py-1.5">
          <Label class="text-sm">Mult. XP</Label>
          <Input
            :model-value="form.xpMultiplier"
            type="number"
            min="0.1"
            step="0.1"
            class="h-7 w-20 text-right"
            :disabled="!canManage"
            @input="onNumber('xpMultiplier', ($event.target as HTMLInputElement).value)"
          />
        </div>
      </div>

      <div class="space-y-2 border-t border-border pt-3">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Personalizar
          </span>
          <ColorField
            :model-value="form.color"
            class="scale-90"
            @update:model-value="(value) => patch({ color: value })"
          />
        </div>

        <Label class="text-sm">Ícone do Nível</Label>
        <div class="flex items-center gap-2">
          <span class="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted text-3xl">
            <img v-if="form.iconImage" :src="form.iconImage" alt="" class="h-full w-full rounded-full object-contain" />
            <template v-else>{{ form.icon || "⭐" }}</template>
          </span>
          <div class="flex flex-col gap-1">
            <Button
              variant="outline"
              size="sm"
              :disabled="!canManage || uploading"
              @click="($refs.file as HTMLInputElement)?.click()"
            >
              <Upload class="mr-1 h-3.5 w-3.5" />
              Trocar imagem
            </Button>
            <Button
              v-if="form.iconImage"
              variant="ghost"
              size="sm"
              class="justify-start text-destructive"
              :disabled="!canManage"
              @click="patch({ iconImage: null })"
            >
              <Trash2 class="mr-1 h-3.5 w-3.5" />
              Remover
            </Button>
          </div>
          <input ref="file" type="file" accept="image/*" class="hidden" @change="onFile" />
        </div>
        <p class="text-[11px] text-muted-foreground">Substitui o emoji padrão</p>
        <p class="text-[11px] text-amber-500">📐 Recomendado: 128×128px (PNG com fundo transparente)</p>
      </div>

      <div v-if="canManage && !isFirst" class="flex justify-end">
        <Button
          variant="ghost"
          size="sm"
          class="text-destructive"
          :data-test="`remove-level-${level.level}`"
          @click="emit('remove')"
        >
          <Trash2 class="mr-1 h-3.5 w-3.5" />
          Remover nível
        </Button>
      </div>
    </div>
  </Card>
</template>
