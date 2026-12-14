<script setup lang="ts">
import { computed, ref } from "vue";
import type { GamePrize } from "@/contracts/gamification";

const props = defineProps<{ prizes?: GamePrize[] }>();

const fallback: GamePrize[] = [
  { name: "R$5,00", value: 5, probability: 0.6 },
  { name: "R$25,00", value: 25, probability: 0.4 },
];

const list = computed(() => (props.prizes?.length ? props.prizes : fallback));
const numbers = ref<number[]>([]);
const revealed = ref(false);
const result = ref("");

const total = computed(() => numbers.value.reduce((sum, value) => sum + value, 0));

function play() {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const drawn: number[] = [];
  while (drawn.length < 9) {
    const index = Math.floor(Math.random() * pool.length);
    drawn.push(pool.splice(index, 1)[0]);
  }

  numbers.value = drawn;
  revealed.value = false;
  result.value = "";
}

function reveal() {
  revealed.value = true;
  const winning = [12, 16, 21].includes(total.value);
  const prize = list.value[Math.floor(Math.random() * list.value.length)];
  result.value = winning
    ? `Você somou ${total.value} e ganhou ${prize.name}!`
    : `Soma ${total.value}: não foi dessa vez.`;
}
</script>

<template>
  <div class="flex flex-col items-center gap-4 p-4" data-test="preview-multi21">
    <div class="grid grid-cols-3 gap-2">
      <div
        v-for="(number, index) in numbers.length ? numbers : Array.from({ length: 9 }, (_, i) => i + 1)"
        :key="index"
        class="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-xl font-bold"
      >
        {{ revealed || !numbers.length ? number : "?" }}
      </div>
    </div>

    <p class="text-xs text-slate-400">Alvos: 12 · 16 · 21</p>

    <div class="flex gap-2">
      <button
        type="button"
        data-test="play-multi21"
        class="rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
        @click="play"
      >
        Sortear números
      </button>
      <button
        type="button"
        data-test="reveal-multi21"
        class="rounded-full border border-border px-5 py-2 text-sm font-semibold disabled:opacity-50"
        :disabled="!numbers.length || revealed"
        @click="reveal"
      >
        Revelar
      </button>
    </div>

    <p v-if="result" class="text-center text-sm font-medium text-amber-300" data-test="result">
      {{ result }}
    </p>
  </div>
</template>
