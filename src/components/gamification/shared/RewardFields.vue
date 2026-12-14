<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Coins, Gift, Ticket, Wallet, Zap } from "lucide-vue-next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type { BonusConfig, FreespinConfig, RewardPayload } from "@/contracts/gamification";

const props = defineProps<{
  modelValue: RewardPayload;
  provider?: string;
  supports: { freespin: boolean; bonus: boolean; realBalance: boolean; coupon: boolean };
  freespinGames?: Array<{ code: string; name: string }>;
}>();

const emit = defineEmits<{ "update:modelValue": [value: RewardPayload] }>();

const form = ref<RewardPayload>(clone(props.modelValue));
let syncing = false;

function clone(value: RewardPayload): RewardPayload {
  return JSON.parse(JSON.stringify(value ?? { xp: 0, points: 0 })) as RewardPayload;
}

function defaultBonus(): BonusConfig {
  return {
    amount: 0,
    currency: "BRL",
    programId: "",
    expiryDays: 15,
    promotionId: "",
    promotionName: "",
    maxBetPerRound: 0,
    wageringMultiplier: 100,
    contributionPercent: 100,
    replaceActiveBonuses: false,
  };
}

function defaultFreespin(): FreespinConfig {
  return {
    gameCode: "",
    gameName: "",
    quantity: 10,
    betLevel: 1,
    rtp: 97,
    expirationDays: 7,
    promotionId: "",
    promotionName: "",
    wageringMultiplier: 100,
    expiryDays: 15,
    contributionPercent: 100,
    maxBetPerRound: 0,
    replaceActiveBonuses: false,
    cupomCode: "",
    depositAmount: 0,
    rollover: 1,
    extraFields: {},
  };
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

const bonus = computed(() => form.value.outplayBonus ?? defaultBonus());
const freespin = computed(() => form.value.freespin ?? defaultFreespin());

function toggleBonus(on: boolean) {
  form.value.outplayBonus = on ? defaultBonus() : null;
}

function toggleFreespin(on: boolean) {
  form.value.freespin = on ? defaultFreespin() : null;
}

function toggleRealBalance(on: boolean) {
  form.value.realBalance = on ? { amount: 0 } : null;
}

function toggleCoupon(on: boolean) {
  form.value.coupon = on ? { code: "" } : null;
}
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-2 gap-3">
      <div class="space-y-1.5">
        <Label for="reward-xp" class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Zap class="h-3.5 w-3.5" /> XP
        </Label>
        <Input id="reward-xp" v-model.number="form.xp" data-test="xp" type="number" min="0" />
      </div>
      <div class="space-y-1.5">
        <Label for="reward-points" class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Coins class="h-3.5 w-3.5" /> Pontos
        </Label>
        <Input
          id="reward-points"
          v-model.number="form.points"
          data-test="points"
          type="number"
          min="0"
        />
      </div>
    </div>

    <div v-if="supports.freespin" class="rounded-lg border border-border p-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Label class="text-sm">Giros Grátis</Label>
          <Badge v-if="provider" variant="outline" class="text-[10px] uppercase">
            {{ provider }}
          </Badge>
        </div>
        <Switch
          data-test="freespin-toggle"
          :checked="Boolean(form.freespin)"
          @update:checked="toggleFreespin"
        />
      </div>

      <div v-if="form.freespin" class="mt-3 grid grid-cols-2 gap-3">
        <div class="space-y-1.5">
          <Label for="fs-game" class="text-xs text-muted-foreground">Jogo</Label>
          <select
            id="fs-game"
            v-model="form.freespin.gameCode"
            class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
            @change="form.freespin.gameName = freespinGames?.find((g) => g.code === form.freespin?.gameCode)?.name ?? ''"
          >
            <option value="">Selecione...</option>
            <option v-for="game in freespinGames ?? []" :key="game.code" :value="game.code">
              {{ game.name }}
            </option>
          </select>
        </div>
        <div class="space-y-1.5">
          <Label for="fs-qty" class="text-xs text-muted-foreground">Quantidade</Label>
          <Input id="fs-qty" v-model.number="form.freespin.quantity" type="number" min="1" />
        </div>
        <div class="space-y-1.5">
          <Label for="fs-rtp" class="text-xs text-muted-foreground">RTP</Label>
          <Input id="fs-rtp" v-model.number="form.freespin.rtp" type="number" min="0" max="100" />
        </div>
        <div class="space-y-1.5">
          <Label for="fs-exp" class="text-xs text-muted-foreground">Expiração (dias)</Label>
          <Input id="fs-exp" v-model.number="form.freespin.expirationDays" type="number" min="1" />
        </div>
        <div class="col-span-2 space-y-1.5">
          <Label for="fs-roll" class="text-xs text-muted-foreground">Rollover (x)</Label>
          <Input id="fs-roll" v-model.number="form.freespin.wageringMultiplier" type="number" min="0" />
        </div>
      </div>
    </div>

    <div v-if="supports.bonus" class="rounded-lg border border-border p-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Gift class="h-4 w-4 text-muted-foreground" />
          <Label class="text-sm">Bônus</Label>
          <Badge v-if="provider" variant="outline" class="text-[10px] uppercase">
            {{ provider }}
          </Badge>
        </div>
        <Switch
          data-test="bonus-toggle"
          :checked="Boolean(form.outplayBonus)"
          @update:checked="toggleBonus"
        />
      </div>

      <div v-if="form.outplayBonus" class="mt-3 space-y-3">
        <p class="text-xs text-muted-foreground">
          Valor do bônus: use o campo abaixo. O rollover define quantas vezes o valor precisa ser
          apostado antes do saque.
        </p>
        <div class="grid grid-cols-2 gap-3">
          <div class="space-y-1.5">
            <Label for="bonus-amount" class="text-xs text-muted-foreground">Valor (R$)</Label>
            <Input
              id="bonus-amount"
              v-model.number="form.outplayBonus.amount"
              data-test="bonus-amount"
              type="number"
              min="0"
              step="0.01"
            />
          </div>
          <div class="space-y-1.5">
            <Label for="bonus-rollover" class="text-xs text-muted-foreground">Rollover (x)</Label>
            <Input
              id="bonus-rollover"
              v-model.number="form.outplayBonus.wageringMultiplier"
              type="number"
              min="0"
            />
          </div>
        </div>
      </div>
    </div>

    <div v-if="supports.realBalance" class="rounded-lg border border-border p-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Wallet class="h-4 w-4 text-muted-foreground" />
          <Label class="text-sm">Saldo real</Label>
          <Badge v-if="provider" variant="outline" class="text-[10px] uppercase">
            {{ provider }}
          </Badge>
        </div>
        <Switch
          data-test="real-balance-toggle"
          :checked="Boolean(form.realBalance)"
          @update:checked="toggleRealBalance"
        />
      </div>
      <div v-if="form.realBalance" class="mt-3 space-y-1.5">
        <Label for="real-amount" class="text-xs text-muted-foreground">Valor (R$)</Label>
        <Input
          id="real-amount"
          v-model.number="form.realBalance.amount"
          type="number"
          min="0"
          step="0.01"
        />
      </div>
    </div>

    <div v-if="supports.coupon" class="rounded-lg border border-border p-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <Ticket class="h-4 w-4 text-muted-foreground" />
          <Label class="text-sm">Cupom</Label>
          <Badge v-if="provider" variant="outline" class="text-[10px] uppercase">
            {{ provider }}
          </Badge>
        </div>
        <Switch
          data-test="coupon-toggle"
          :checked="Boolean(form.coupon)"
          @update:checked="toggleCoupon"
        />
      </div>
      <div v-if="form.coupon" class="mt-3 space-y-1.5">
        <Label for="coupon-code" class="text-xs text-muted-foreground">Código</Label>
        <Input id="coupon-code" v-model="form.coupon.code" placeholder="Opcional" />
      </div>
    </div>
  </div>
</template>
