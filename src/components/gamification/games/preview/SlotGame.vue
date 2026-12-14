<script setup lang="ts">
import { computed, ref } from "vue";
import type { GamePrize } from "@/contracts/gamification";

const props = defineProps<{ prizes?: GamePrize[] }>();

const fallback: GamePrize[] = [
  { name: "R$5,00", value: 5, probability: 0.4 },
  { name: "R$10,00", value: 10, probability: 0.35 },
  { name: "R$25,00", value: 25, probability: 0.25 },
];

const symbols = ["🍒", "🍋", "🔔", "⭐", "💎"];
const list = computed(() => (props.prizes?.length ? props.prizes : fallback));
const reels = ref([symbols[0], symbols[1], symbols[2]]);
const spinning = ref(false);
const result = ref("");

function spin() {
  if (spinning.value) return;
  spinning.value = true;
  result.value = "";

  let ticks = 0;
  const timer = setInterval(() => {
    reels.value = reels.value.map(() => symbols[Math.floor(Math.random() * symbols.length)]);
    ticks += 1;
    if (ticks < 12) return;

    clearInterval(timer);
    const prize = list.value[Math.floor(Math.random() * list.value.length)];
    const symbol = symbols[Math.floor(Math.random() * symbols.length)];
    reels.value = [symbol, symbol, symbol];
    result.value = prize.value > 0 ? `Você ganhou ${prize.name}!` : "Sem prêmio desta vez.";
    spinning.value = false;
  }, 90);
}
</script>

<template>
  <div class="flex flex-col items-center gap-4 p-4" data-test="preview-spin">
    <div class="flex gap-3 rounded-2xl border-4 border-amber-500/70 bg-slate-900 p-4">
      <div
        v-for="(symbol, index) in reels"
        :key="index"
        class="flex h-24 w-20 items-center justify-center rounded-lg border border-amber-500/40 bg-slate-800 text-4xl"
      >
        {{ symbol }}
      </div>
    </div>

    <button
      type="button"
      data-test="spin"
      class="rounded-full bg-amber-500 px-6 py-2 text-sm font-semibold text-slate-900 disabled:opacity-60"
      :disabled="spinning"
      @click="spin"
    >
      {{ spinning ? "Girando..." : "Girar" }}
    </button>

    <p v-if="result" class="text-center text-sm font-medium text-amber-300" data-test="result">
      {{ result }}
    </p>
  </div>
</template>
