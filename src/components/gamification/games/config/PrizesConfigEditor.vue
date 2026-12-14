<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Plus } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import PrizeRow from "./PrizeRow.vue";
import type { GamePrize, PrizeConfig } from "@/contracts/gamification";

const props = defineProps<{
  modelValue: PrizeConfig;
  showSymbol?: boolean;
  showCupom?: boolean;
  showDelivery?: boolean;
}>();

const emit = defineEmits<{ "update:modelValue": [value: PrizeConfig] }>();

const form = ref<PrizeConfig>(clone(props.modelValue));
let syncing = false;

function clone(value: PrizeConfig): PrizeConfig {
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

const total = computed(() =>
  form.value.prizes.reduce((sum, prize) => sum + (Number(prize.probability) || 0), 0),
);

const totalOk = computed(() => Math.abs(total.value - 1) <= 0.0001);

function addPrize() {
  form.value.prizes = [
    ...form.value.prizes,
    { name: "", value: 0, probability: 0 } as GamePrize,
  ];
}

function updatePrize(index: number, prize: GamePrize) {
  form.value.prizes = form.value.prizes.map((item, position) =>
    position === index ? prize : item,
  );
}

function removePrize(index: number) {
  if (form.value.prizes.length <= 1) return;
  form.value.prizes = form.value.prizes.filter((_, position) => position !== index);
}
</script>

<template>
  <div class="space-y-3">
    <PrizeRow
      v-for="(prize, index) in form.prizes"
      :key="index"
      :prize="prize"
      :index="index"
      :show-symbol="showSymbol"
      :show-cupom="showCupom"
      @update="(value) => updatePrize(index, value)"
      @remove="removePrize(index)"
    />

    <div class="flex items-center justify-between">
      <Button variant="outline" size="sm" data-test="add-prize" @click="addPrize">
        <Plus class="mr-1 h-3.5 w-3.5" />
        Adicionar Prêmio
      </Button>

      <div class="flex items-center gap-2 text-sm">
        <span class="text-muted-foreground">Total de Probabilidades</span>
        <span
          data-test="probability-total"
          :class="cn('font-mono font-semibold', totalOk ? 'text-emerald-400' : 'text-destructive')"
        >
          {{ (total * 100).toFixed(1) }}%
        </span>
      </div>
    </div>

    <div v-if="showDelivery !== false" class="space-y-3 rounded-lg border border-border p-3">
      <div class="flex items-center justify-between gap-4">
        <div>
          <Label class="text-sm">Ofertar apenas via fluxo</Label>
          <p class="text-xs text-muted-foreground">O prêmio só é concedido por fluxos de campanha.</p>
        </div>
        <Switch v-model:checked="form.flowOnlyMode" />
      </div>

      <div class="flex items-center justify-between gap-4">
        <div>
          <Label class="text-sm">Aplicar cupom automaticamente via API</Label>
          <p class="text-xs text-muted-foreground">Usa o código do prêmio.</p>
        </div>
        <Switch v-model:checked="form.autoCouponMode" />
      </div>

      <div class="flex items-center justify-between gap-4">
        <div>
          <Label class="text-sm">Conceder bônus automaticamente via API</Label>
          <p class="text-xs text-muted-foreground">
            ✓ Bônus será concedido automaticamente via API (valor do prêmio = R$)
          </p>
        </div>
        <Switch v-model:checked="form.autoBonusMode" />
      </div>

      <div class="flex items-center justify-between gap-4">
        <div>
          <Label class="text-sm">Creditar saldo real automaticamente</Label>
          <p class="text-xs text-muted-foreground">
            O valor do prêmio é creditado no saldo real do jogador.
          </p>
        </div>
        <Switch v-model:checked="form.autoRealBalanceMode" />
      </div>

      <div class="flex items-center justify-between gap-4">
        <div>
          <Label class="text-sm">Dar prêmio via Freespin (Giros Grátis)</Label>
          <p class="text-xs text-muted-foreground">
            Em vez de cupom, o prêmio será dado como giros grátis diretamente.
          </p>
        </div>
        <Switch v-model:checked="form.freespinMode" />
      </div>
    </div>
  </div>
</template>
