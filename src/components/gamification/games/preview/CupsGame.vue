<script setup lang="ts">
import { computed, ref } from "vue";
import type { GamePrize } from "@/contracts/gamification";

const props = defineProps<{ prizes?: GamePrize[] }>();

const fallback: GamePrize[] = [
  { name: "R$5,00", value: 5, probability: 0.5 },
  { name: "R$10,00", value: 10, probability: 0.3 },
  { name: "Sem Prêmio", value: 0, probability: 0.2 },
];

const list = computed(() => (props.prizes?.length ? props.prizes : fallback));
const ballIndex = ref(1);
const chosen = ref<number | null>(null);
const shuffling = ref(false);
const result = ref("");

function shuffle() {
  if (shuffling.value) return;
  shuffling.value = true;
  result.value = "";
  chosen.value = null;

  let ticks = 0;
  const timer = setInterval(() => {
    ballIndex.value = Math.floor(Math.random() * 3);
    ticks += 1;
    if (ticks < 8) return;

    clearInterval(timer);
    shuffling.value = false;
  }, 120);
}

function choose(index: number) {
  if (shuffling.value || chosen.value !== null) return;
  chosen.value = index;

  const prize = list.value[index % list.value.length];
  const won = index === ballIndex.value;
  result.value = won && prize.value > 0 ? `Você ganhou ${prize.name}!` : "Não foi dessa vez...";
}

function reset() {
  chosen.value = null;
  result.value = "";
  ballIndex.value = 1;
}
</script>

<template>
  <div class="flex flex-col items-center gap-4 p-4" data-test="preview-copinho">
    <div class="flex gap-4">
      <button
        v-for="index in 3"
        :key="index"
        type="button"
        :data-test="`cup-${index - 1}`"
        class="flex h-24 w-20 flex-col items-center justify-center rounded-b-2xl rounded-t-lg border-2 border-amber-600/60 bg-amber-900/30 text-4xl transition hover:scale-105"
        :class="{ 'translate-y-1': shuffling }"
        @click="choose(index - 1)"
      >
        <span v-if="chosen === index - 1 && index - 1 === ballIndex">⚽</span>
        <span v-else>🥤</span>
      </button>
    </div>

    <button
      type="button"
      data-test="shuffle-cups"
      class="rounded-full bg-primary px-6 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-60"
      :disabled="shuffling"
      @click="shuffle"
    >
      Embaralhar
    </button>
    <button v-if="chosen !== null" type="button" class="text-xs underline" @click="reset">
      Jogar novamente
    </button>

    <p v-if="result" class="text-center text-sm font-medium text-amber-300" data-test="result">
      {{ result }}
    </p>
  </div>
</template>
