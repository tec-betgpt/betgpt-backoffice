<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Plus, Trash2 } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import ImageUploadField from "@/components/gamification/shared/ImageUploadField.vue";
import PrizeRow from "./PrizeRow.vue";
import type { GamePrize, WheelConfig, WheelSettings } from "@/contracts/gamification";

const PALETTE = [
  "#FF6B6B",
  "#4ECDC4",
  "#FFD93D",
  "#6C5CE7",
  "#00B894",
  "#FDCB6E",
  "#E17055",
  "#0984E3",
  "#A29BFE",
  "#55EFC4",
];

const props = defineProps<{ modelValue: WheelConfig }>();
const emit = defineEmits<{ "update:modelValue": [value: WheelConfig] }>();

const form = ref<WheelConfig>(clone(props.modelValue));
let syncing = false;

function clone(value: WheelConfig): WheelConfig {
  return JSON.parse(JSON.stringify(value));
}

watch(
  () => props.modelValue,
  (value) => {
    syncing = true;
    form.value = clone(value);
    queueMicrotask(() => (syncing = false));
  },
  { deep: true },
);

watch(
  form,
  (value) => {
    if (syncing) return;
    emit("update:modelValue", clone(value));
  },
  { deep: true },
);

const main = computed(() => form.value.main);
const segmentCount = computed(() => main.value.prizes.length);
const countError = computed(
  () => segmentCount.value < 2 || segmentCount.value > 24 ? "A roleta precisa ter entre 2 e 24 segmentos." : "",
);

const gradient = computed(() => {
  const count = segmentCount.value || 1;
  const step = 100 / count;
  const stops = main.value.prizes.map((prize, index) => {
    const color = prize.color || PALETTE[index % PALETTE.length];
    return `${color} ${index * step}% ${(index + 1) * step}%`;
  });
  return `conic-gradient(${stops.join(", ")})`;
});

function addSegment() {
  const prize: GamePrize = {
    name: "",
    value: 0,
    probability: 0,
    color: PALETTE[segmentCount.value % PALETTE.length],
  };
  main.value.prizes = [...main.value.prizes, prize];
}

function updateSegment(index: number, prize: GamePrize) {
  main.value.prizes = main.value.prizes.map((item, position) =>
    position === index ? prize : item,
  );
}

function removeSegment(index: number) {
  if (segmentCount.value <= 2) return;
  main.value.prizes = main.value.prizes.filter((_, position) => position !== index);
}

function patch(settings: Partial<WheelSettings>) {
  form.value.main = { ...form.value.main, ...settings };
}

function addWheel() {
  form.value.additional = [...form.value.additional, clone(form.value.main)];
}

function removeWheel(index: number) {
  form.value.additional = form.value.additional.filter((_, position) => position !== index);
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid gap-4 lg:grid-cols-[1fr_260px]">
      <div class="space-y-4">
        <div class="space-y-2">
          <Label>Aparência</Label>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1">
              <Label class="text-xs text-muted-foreground">Tipo da Moldura</Label>
              <select
                v-model="main.frameType"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="full">Moldura Completa</option>
                <option value="segments">Segmentos</option>
              </select>
            </div>
            <div class="space-y-1">
              <Label class="text-xs text-muted-foreground">Cor do Botão</Label>
              <select
                v-model="main.buttonColor"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="#3b82f6">Azul</option>
                <option value="#8b5cf6">Roxo</option>
                <option value="#10b981">Verde</option>
                <option value="#ef4444">Vermelho</option>
                <option value="#f59e0b">Dourado</option>
              </select>
            </div>
          </div>
        </div>

        <div class="space-y-2">
          <Label>Imagem Completa da Roleta</Label>
          <ImageUploadField
            :model-value="main.frameImage || null"
            hint="💡 Faça upload da imagem completa da roleta e ajuste a rotação dos segmentos para alinhar."
            @update:model-value="(value) => patch({ frameImage: value ?? '' })"
          />
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-1">
            <Label class="text-xs text-muted-foreground">Posição da Seta ({{ main.arrowPosition }}°)</Label>
            <input
              type="range"
              min="-180"
              max="180"
              :value="main.arrowPosition"
              class="w-full"
              @input="patch({ arrowPosition: Number(($event.target as HTMLInputElement).value) })"
            />
          </div>
          <div class="space-y-1">
            <Label class="text-xs text-muted-foreground">Rotação dos Segmentos ({{ main.segmentRotation }}°)</Label>
            <input
              type="range"
              min="0"
              max="360"
              data-test="segment-rotation"
              :value="main.segmentRotation"
              class="w-full"
              @input="patch({ segmentRotation: Number(($event.target as HTMLInputElement).value) })"
            />
          </div>
        </div>

        <div class="space-y-2">
          <label class="flex items-center justify-between text-sm">
            Mostrar overlay de segmentos
            <Switch
              :checked="Boolean(main.showSegmentOverlay)"
              @update:checked="(value) => patch({ showSegmentOverlay: value })"
            />
          </label>
          <label class="flex items-center justify-between text-sm">
            Background da página
            <Switch
              :checked="Boolean(main.showPageBackground)"
              @update:checked="(value) => patch({ showPageBackground: value })"
            />
          </label>
          <label class="flex items-center justify-between text-sm">
            Ocultar título da roleta
            <Switch
              :checked="Boolean(main.hideTitle)"
              @update:checked="(value) => patch({ hideTitle: value })"
            />
          </label>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-1">
            <Label class="text-xs text-muted-foreground">Background desktop 1920x1080</Label>
            <ImageUploadField
              :model-value="main.backgroundDesktop || null"
              @update:model-value="(value) => patch({ backgroundDesktop: value ?? '' })"
            />
          </div>
          <div class="space-y-1">
            <Label class="text-xs text-muted-foreground">Background mobile 1080x1920</Label>
            <ImageUploadField
              :model-value="main.backgroundMobile || null"
              @update:model-value="(value) => patch({ backgroundMobile: value ?? '' })"
            />
          </div>
        </div>
      </div>

      <div class="space-y-2">
        <Label class="text-xs text-muted-foreground">Pré-visualização</Label>
        <div class="relative flex aspect-square items-center justify-center rounded-full border-4 border-border">
          <div
            data-test="wheel-preview"
            class="h-full w-full rounded-full"
            :style="{ background: gradient, transform: `rotate(${main.segmentRotation ?? 0}deg)` }"
          />
          <div
            class="absolute -top-2 h-0 w-0 border-x-8 border-t-[16px] border-x-transparent border-t-primary"
            :style="{ transform: `rotate(${main.arrowPosition ?? 0}deg)` }"
          />
        </div>
        <p v-if="countError" class="text-xs text-destructive">{{ countError }}</p>
      </div>
    </div>

    <div class="space-y-2">
      <div class="flex items-center justify-between">
        <Label>Segmentos</Label>
        <Button variant="outline" size="sm" data-test="add-segment" @click="addSegment">
          <Plus class="mr-1 h-3.5 w-3.5" />
          Adicionar
        </Button>
      </div>

      <div class="space-y-2">
        <div v-for="(prize, index) in main.prizes" :key="index" class="space-y-1">
          <div class="flex items-center gap-2">
            <input
              type="color"
              :value="prize.color || PALETTE[index % PALETTE.length]"
              class="h-7 w-8 cursor-pointer rounded border border-border bg-transparent"
              :aria-label="`Cor do segmento ${index + 1}`"
              @input="updateSegment(index, { ...prize, color: ($event.target as HTMLInputElement).value })"
            />
            <span class="text-xs text-muted-foreground">Segmento {{ index + 1 }}</span>
            <Button
              variant="ghost"
              size="icon"
              class="ml-auto h-7 w-7 text-destructive"
              :data-test="`remove-segment-${index}`"
              :disabled="main.prizes.length <= 2"
              @click="removeSegment(index)"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </Button>
          </div>
          <PrizeRow
            :prize="prize"
            :index="index"
            show-cupom
            :removable="false"
            @update="(value) => updateSegment(index, value)"
          />
        </div>
      </div>
      <p class="text-xs text-muted-foreground">
        Use os controles globais do texto no preview para ajustar a aparência do texto de todos os
        segmentos de uma vez.
      </p>
    </div>

    <div v-if="form.additional.length" class="space-y-2 rounded-lg border border-border p-3">
      <Label>Roletas extras</Label>
      <div
        v-for="(_, index) in form.additional"
        :key="index"
        class="flex items-center justify-between text-sm"
      >
        Roleta {{ index + 2 }}
        <Button variant="ghost" size="sm" class="text-destructive" @click="removeWheel(index)">
          Remover
        </Button>
      </div>
    </div>

    <Button variant="outline" size="sm" @click="addWheel">Gerenciar Roletas — adicionar</Button>
  </div>
</template>
