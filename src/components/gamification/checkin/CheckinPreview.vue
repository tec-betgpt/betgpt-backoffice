<script setup lang="ts">
import { computed, ref, watch } from "vue";
import type { Checkin, CheckinDay } from "@/services/gamification/checkin";

const props = defineProps<{ checkin: Partial<Checkin> }>();

const ICON_EMOJI: Record<string, string> = {
  coins: "🪙",
  star: "⭐",
  zap: "⚡",
  gem: "💎",
  trophy: "🏆",
  gift: "🎁",
  crown: "👑",
  fire: "🔥",
  sparkles: "✨",
  clover: "🍀",
  dice: "🎲",
  heart: "❤️",
  rocket: "🚀",
  medal: "🏅",
  target: "🎯",
  calendar: "📅",
  candy: "🍬",
  "coin-stack": "🪙",
  ticket: "🎟️",
  balloon: "🎈",
};

const current = ref(0);

watch(
  () => props.checkin.id,
  () => (current.value = 0),
);

const days = computed(() => props.checkin.days ?? []);
const theme = computed(() => props.checkin.theme);

function stateFor(index: number): "claimed" | "today" | "idle" {
  if (index < current.value) return "claimed";
  if (index === current.value) return "today";
  return "idle";
}

function rewardText(day: CheckinDay): string {
  const rewards = day.rewards ?? { xp: 0, points: 0 };
  const parts: string[] = [];
  if (rewards.points) parts.push(`${rewards.points} pts`);
  if (rewards.xp) parts.push(`${rewards.xp} XP`);
  if (rewards.outplayBonus?.amount) parts.push(`R$ ${rewards.outplayBonus.amount}`);
  return parts.join(" · ") || "Prêmio";
}

function claim() {
  const total = days.value.length;
  if (!total) return;
  current.value = current.value + 1 >= total && props.checkin.onComplete === "restart" ? 0 : current.value + 1;
}
</script>

<template>
  <div
    class="rounded-2xl border-2 p-4"
    :style="{ backgroundColor: theme?.cabinetColor, borderColor: theme?.accentColor }"
  >
    <p class="text-center text-sm font-semibold" :style="{ color: theme?.titleColor }">
      {{ checkin.title || "Check-in diário" }}
    </p>
    <p class="mt-0.5 text-center text-[11px]" :style="{ color: theme?.textColor }">
      {{ checkin.description || "Resgate sua recompensa diária." }}
    </p>

    <div class="mt-3 grid grid-cols-4 gap-2">
      <div
        v-for="(day, index) in days"
        :key="index"
        :data-test="`day-${index}`"
        :data-state="stateFor(index)"
        class="flex flex-col items-center justify-center rounded-lg border p-2 text-center"
        :class="day.highlight ? 'col-span-2' : ''"
        :style="{
          backgroundColor: stateFor(index) === 'today' ? theme?.todayColor : theme?.cellColor,
          borderColor: stateFor(index) === 'claimed' ? theme?.claimedColor : theme?.accentColor,
          color: stateFor(index) === 'today' ? '#1a1300' : theme?.textColor,
          gridRow: day.highlight ? 'span 2' : undefined,
        }"
      >
        <span class="text-lg">
          {{ day.iconType === "image" && day.image ? "🖼️" : ICON_EMOJI[day.icon] ?? "🎁" }}
        </span>
        <span class="text-[10px] font-semibold">Dia {{ index + 1 }}</span>
        <span class="text-[10px]">{{ day.label || rewardText(day) }}</span>
        <span v-if="stateFor(index) === 'claimed'" class="text-[10px]">✓</span>
      </div>
    </div>

    <button
      type="button"
      data-test="claim"
      class="mt-3 w-full rounded-full px-4 py-2 text-sm font-bold"
      :style="{
        background: `linear-gradient(90deg, ${theme?.buttonColorStart}, ${theme?.buttonColorEnd})`,
        color: theme?.buttonTextColor,
      }"
      @click="claim"
    >
      Resgatar
      <span v-if="days[current]?.rewards?.points">· {{ days[current]?.rewards?.points }} pontos</span>
    </button>

    <p class="mt-2 text-center text-[10px]" :style="{ color: theme?.textColor }">
      Clique em Resgatar para percorrer o ciclo como o jogador. Nada é gravado nem enviado.
    </p>
  </div>
</template>
