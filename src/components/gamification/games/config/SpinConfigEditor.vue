<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { ImagePlus, X } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import ImageUploadField from "@/components/gamification/shared/ImageUploadField.vue";
import PrizesConfigEditor from "./PrizesConfigEditor.vue";
import type { PrizeConfig, SpinConfig } from "@/contracts/gamification";

const props = defineProps<{ modelValue: SpinConfig }>();
const emit = defineEmits<{ "update:modelValue": [value: SpinConfig] }>();

const form = ref<SpinConfig>(clone(props.modelValue));
const multiplierError = ref("");
const syncing = ref(false);

function clone(value: SpinConfig): SpinConfig {
  return JSON.parse(JSON.stringify(value));
}

watch(
  () => props.modelValue,
  (value) => {
    syncing.value = true;
    form.value = clone(value);
    queueMicrotask(() => (syncing.value = false));
  },
  { deep: true },
);

watch(
  form,
  (value) => {
    if (syncing.value) return;
    emit("update:modelValue", clone(value));
  },
  { deep: true },
);

function onMultiplier(value: string) {
  const parsed = Number(value);
  const clamped = Math.min(5, Math.max(3, Number.isFinite(parsed) ? parsed : 3));
  multiplierError.value = clamped !== parsed ? "Multiplicador de vitória deve ficar entre 3 e 5." : "";
  form.value.logomultiplier = clamped;
}

function addSymbol() {
  form.value.allpictures = [...(form.value.allpictures ?? []), ""];
}

function updateSymbol(index: number, value: string) {
  form.value.allpictures = form.value.allpictures.map((item, position) =>
    position === index ? value : item,
  );
}

function removeSymbol(index: number) {
  form.value.allpictures = form.value.allpictures.filter((_, position) => position !== index);
}

const prizes = computed({
  get: () => form.value as unknown as PrizeConfig,
  set: (value: PrizeConfig) => {
    form.value = { ...value, type: "spin", logoUrl: form.value.logoUrl, allpictures: form.value.allpictures, logomultiplier: form.value.logomultiplier };
  },
});
</script>

<template>
  <div class="space-y-4">
    <div class="space-y-2">
      <Label>URL do Logo <span class="text-destructive">*</span></Label>
      <ImageUploadField
        :model-value="form.logoUrl || null"
        hint="Logo que aparecerá no jogo."
        @update:model-value="(value) => (form.logoUrl = value ?? '')"
      />
    </div>

    <div class="space-y-1.5">
      <Label for="spin-multiplier">Multiplicador de Vitória <span class="text-destructive">*</span></Label>
      <Input
        id="spin-multiplier"
        data-test="logomultiplier"
        type="number"
        min="3"
        max="5"
        :model-value="form.logomultiplier"
        @input="onMultiplier(($event.target as HTMLInputElement).value)"
        @blur="onMultiplier(String(form.logomultiplier))"
      />
      <p v-if="multiplierError" class="text-xs text-destructive" data-test="multiplier-error">
        {{ multiplierError }}
      </p>
      <p v-else class="text-xs text-muted-foreground">
        Quantos símbolos iguais são necessários para ganhar (3-5).
      </p>
    </div>

    <div class="space-y-2">
      <Label>Símbolos Customizados (URLs de Imagens)</Label>
      <div v-for="(symbol, index) in form.allpictures" :key="index" class="flex items-center gap-2">
        <img
          v-if="symbol"
          :src="symbol"
          alt=""
          class="h-8 w-8 rounded border border-border object-contain"
        />
        <ImagePlus v-else class="h-8 w-8 rounded border border-dashed border-border p-1 text-muted-foreground" />
        <Input
          :model-value="symbol"
          placeholder="https://..."
          @input="updateSymbol(index, ($event.target as HTMLInputElement).value)"
        />
        <Button
          variant="ghost"
          size="icon"
          class="text-destructive"
          :data-test="`remove-symbol-${index}`"
          @click="removeSymbol(index)"
        >
          <X class="h-4 w-4" />
        </Button>
      </div>
      <Button variant="outline" size="sm" data-test="add-symbol" @click="addSymbol">
        Adicionar Símbolo
      </Button>
      <p class="text-xs text-muted-foreground">
        Se não adicionar símbolos customizados, emojis padrão serão usados.
      </p>
    </div>

    <PrizesConfigEditor v-model="prizes" show-symbol />
  </div>
</template>
