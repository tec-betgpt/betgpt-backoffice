<script setup lang="ts">
import { computed, ref } from "vue";
import type { GamePrize } from "@/contracts/gamification";

const props = defineProps<{ prizes?: GamePrize[] }>();

const fallback: GamePrize[] = [
  { name: "R$5,00", value: 5, probability: 0.5 },
  { name: "R$25,00", value: 25, probability: 0.3 },
  { name: "Sem Prêmio", value: 0, probability: 0.2 },
];

const list = computed(() => (props.prizes?.length ? props.prizes : fallback));
const prize = computed(() => list.value[0]);
const revealed = ref(false);
const result = ref("");

function scratchAll() {
  revealed.value = true;
  const picked = list.value[Math.floor(Math.random() * list.value.length)];
  result.value = picked.value > 0 ? `Você ganhou ${picked.name}!` : "Não foi dessa vez...";
}

function reset() {
  revealed.value = false;
  result.value = "";
}
</script>

<template>
  <div class="flex flex-col items-center gap-4 p-4" data-test="preview-raspadinha">
    <div class="grid grid-cols-3 gap-2">
      <button
        v-for="index in 9"
        :key="index"
        type="button"
        class="relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-lg border border-slate-600 bg-slate-800 text-3xl"
        @click="scratchAll"
      >
        <span>{{ revealed ? "💎" : "❔" }}</span>
        <span
          v-if="!revealed"
          class="absolute inset-0 bg-gradient-to-br from-slate-500 to-slate-700 opacity-90"
        />
      </button>
    </div>

    <p class="text-xs text-slate-400">Prêmio da rodada: {{ prize.name }}</p>

    <button
      type="button"
      data-test="scratch-all"
      class="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground"
      @click="revealed ? reset() : scratchAll()"
    >
      {{ revealed ? "Jogar novamente" : "Raspar tudo" }}
    </button>

    <p v-if="result" class="text-center text-sm font-medium text-amber-300" data-test="result">
      {{ result }}
    </p>
  </div>
</template>
