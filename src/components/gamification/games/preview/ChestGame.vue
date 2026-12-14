<script setup lang="ts">
import { computed, ref } from "vue";
import type { GamePrize } from "@/contracts/gamification";

const props = defineProps<{ prizes?: GamePrize[] }>();

const fallback: GamePrize[] = [
  { name: "R$5,00", value: 5, probability: 0.35 },
  { name: "R$10,00", value: 10, probability: 0.25 },
  { name: "R$25,00", value: 25, probability: 0.15 },
  { name: "R$50,00", value: 50, probability: 0.1 },
  { name: "R$100,00", value: 100, probability: 0.1 },
  { name: "Sem Prêmio", value: 0, probability: 0.05 },
];

const list = computed(() => (props.prizes?.length ? props.prizes : fallback));
const opened = ref<number | null>(null);
const result = ref("");

function openChest(index: number) {
  if (opened.value !== null) return;
  opened.value = index;
  const prize = list.value[index % list.value.length];
  result.value = prize.value > 0 ? `Você ganhou ${prize.name}!` : "Não foi dessa vez...";
}

function reset() {
  opened.value = null;
  result.value = "";
}
</script>

<template>
  <div class="flex flex-col items-center gap-4 p-4" data-test="preview-baudasorte">
    <div class="grid grid-cols-3 gap-3">
      <button
        v-for="index in 9"
        :key="index"
        type="button"
        :data-test="`chest-${index - 1}`"
        :disabled="opened !== null"
        class="flex h-20 w-20 items-center justify-center rounded-xl border-2 border-amber-600/70 bg-amber-900/40 text-3xl transition hover:scale-105 disabled:opacity-60"
        @click="openChest(index - 1)"
      >
        {{ opened === index - 1 ? "🎉" : "🧰" }}
      </button>
    </div>

    <p v-if="result" class="text-center text-sm font-medium text-amber-300" data-test="result">
      {{ result }}
    </p>

    <button v-if="opened !== null" type="button" class="text-xs underline" @click="reset">
      Jogar novamente
    </button>
  </div>
</template>
