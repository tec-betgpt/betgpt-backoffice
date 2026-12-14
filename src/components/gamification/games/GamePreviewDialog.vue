<script setup lang="ts">
import { computed } from "vue";
import { X } from "lucide-vue-next";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import ChestGame from "./preview/ChestGame.vue";
import SlotGame from "./preview/SlotGame.vue";
import ScratchGame from "./preview/ScratchGame.vue";
import WheelGame from "./preview/WheelGame.vue";
import CupsGame from "./preview/CupsGame.vue";
import Multi21Game from "./preview/Multi21Game.vue";
import type { AnyGameConfig, GameDefinition, GamePrize } from "@/contracts/gamification";

const props = defineProps<{
  open: boolean;
  game: GameDefinition;
  config?: AnyGameConfig;
}>();

const emit = defineEmits<{ "update:open": [value: boolean] }>();

const COMPONENTS: Record<string, unknown> = {
  baudasorte: ChestGame,
  spin: SlotGame,
  raspadinha: ScratchGame,
  wheel: WheelGame,
  copinho: CupsGame,
  multi21: Multi21Game,
};

const gameComponent = computed(() => COMPONENTS[props.game.code] ?? ChestGame);

const prizes = computed<GamePrize[] | undefined>(() => {
  if (!props.config) return undefined;
  if (props.config.type === "wheel") return props.config.main?.prizes;
  return props.config.prizes;
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-w-[560px] overflow-hidden border-amber-500/40 bg-slate-950 p-2">
      <DialogTitle class="sr-only">Preview {{ game.name }}</DialogTitle>
      <DialogDescription class="sr-only">Demonstração jogável, sem conceder prêmios.</DialogDescription>

      <button
        type="button"
        class="absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-red-500 text-white shadow hover:bg-red-600"
        aria-label="Fechar preview"
        @click="emit('update:open', false)"
      >
        <X class="h-4 w-4" />
      </button>

      <div class="rounded-xl border-2 border-amber-500/60 bg-gradient-to-br from-amber-950 to-slate-900">
        <component :is="gameComponent" :prizes="prizes" />
      </div>
    </DialogContent>
  </Dialog>
</template>
