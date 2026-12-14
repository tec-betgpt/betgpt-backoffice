<script setup lang="ts">
import { computed, ref } from "vue";
import type { GamePrize } from "@/contracts/gamification";

const props = defineProps<{ prizes?: GamePrize[] }>();

const fallback: GamePrize[] = [
  { name: "R$5,00", value: 5, probability: 0.4, color: "#FF6B6B" },
  { name: "R$10,00", value: 10, probability: 0.3, color: "#4ECDC4" },
  { name: "R$25,00", value: 25, probability: 0.2, color: "#FFD93D" },
  { name: "Sem Prêmio", value: 0, probability: 0.1, color: "#6C5CE7" },
];

const list = computed(() => (props.prizes?.length ? props.prizes : fallback));
const rotation = ref(0);
const spinning = ref(false);
const result = ref("");

const gradient = computed(() => {
  const step = 100 / list.value.length;
  return `conic-gradient(${list.value
    .map((prize, index) => `${prize.color || "#6C5CE7"} ${index * step}% ${(index + 1) * step}%`)
    .join(", ")})`;
});

function spin() {
  if (spinning.value) return;
  spinning.value = true;
  result.value = "";

  const index = Math.floor(Math.random() * list.value.length);
  const step = 360 / list.value.length;
  const target = 360 * 6 + index * step + step / 2;
  rotation.value += target;

  setTimeout(() => {
    const prize = list.value[index];
    result.value = prize.value > 0 ? `Você ganhou ${prize.name}!` : "Não foi dessa vez...";
    spinning.value = false;
  }, 2800);
}
</script>

<template>
  <div class="flex flex-col items-center gap-4 p-4" data-test="preview-wheel">
    <div class="relative h-64 w-64">
      <div
        class="h-full w-full rounded-full border-8 border-amber-500 shadow-lg transition-transform duration-[2800ms] ease-out"
        :style="{ background: gradient, transform: `rotate(${rotation}deg)` }"
      />
      <div
        class="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-amber-500 bg-slate-900 text-xs font-bold text-amber-300"
      >
        GIRAR
      </div>
      <div class="absolute -top-1 left-1/2 h-0 w-0 -translate-x-1/2 border-x-8 border-t-[16px] border-x-transparent border-t-amber-500" />
    </div>

    <button
      type="button"
      data-test="spin-wheel"
      class="rounded-full bg-amber-500 px-6 py-2 text-sm font-semibold text-slate-900 disabled:opacity-60"
      :disabled="spinning"
      @click="spin"
    >
      Girar a roleta
    </button>

    <p v-if="result" class="text-center text-sm font-medium text-amber-300" data-test="result">
      {{ result }}
    </p>
  </div>
</template>
