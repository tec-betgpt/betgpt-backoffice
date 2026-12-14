<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Trash2 } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { GamePrize } from "@/contracts/gamification";

const props = defineProps<{
  prize: GamePrize;
  index: number;
  showSymbol?: boolean;
  showCupom?: boolean;
  showColor?: boolean;
  removable?: boolean;
}>();

const emit = defineEmits<{ update: [prize: GamePrize]; remove: [] }>();

const form = ref<GamePrize>({ ...props.prize });

watch(
  () => props.prize,
  (value) => (form.value = { ...value }),
  { deep: true },
);

const rollover = computed({
  get: () => form.value.bonusConfig?.wageringMultiplier ?? 100,
  set: (value: number) => {
    form.value = { ...form.value, bonusConfig: { wageringMultiplier: Number(value) || 0 } };
  },
});

function commit() {
  emit("update", { ...form.value });
}

function onText(field: "name" | "cupom" | "picture", value: string) {
  form.value = { ...form.value, [field]: value };
  commit();
}

function onNumber(field: "value" | "probability", value: string) {
  form.value = { ...form.value, [field]: Number(value) || 0 };
  commit();
}
</script>

<template>
  <div class="rounded-lg border border-border p-3" :data-test="`prize-${index}`">
    <div class="grid gap-2 sm:grid-cols-6">
      <div class="space-y-1 sm:col-span-3">
        <Label class="text-xs text-muted-foreground">Nome do Prêmio</Label>
        <Input
          :model-value="form.name"
          placeholder="Ex: 10 Giros Grátis"
          @input="onText('name', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="space-y-1">
        <Label class="text-xs text-muted-foreground">Valor (R$)</Label>
        <Input
          type="number"
          min="0"
          step="0.01"
          :model-value="form.value"
          @input="onNumber('value', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div class="space-y-1">
        <Label class="text-xs text-muted-foreground">Probabilidade</Label>
        <Input
          type="number"
          min="0"
          max="1"
          step="0.01"
          :model-value="form.probability"
          @input="onNumber('probability', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div v-if="showSymbol" class="space-y-1">
        <Label class="text-xs text-muted-foreground">Símbolo Vencedor</Label>
        <Input
          :model-value="form.picture ?? ''"
          placeholder="URL da imagem"
          @input="onText('picture', ($event.target as HTMLInputElement).value)"
        />
      </div>

      <div v-if="showCupom" class="space-y-1">
        <Label class="text-xs text-muted-foreground">Cupom</Label>
        <Input
          :model-value="form.cupom ?? ''"
          placeholder="Opcional"
          @input="onText('cupom', ($event.target as HTMLInputElement).value)"
        />
      </div>
    </div>

    <div v-if="form.value > 0" class="mt-3 rounded-md border border-border bg-muted/20 p-2">
      <p class="text-xs text-muted-foreground">
        Configuração do Bônus — Valor do bônus: R$ {{ form.value }} (use o campo "Valor (R$)" acima)
      </p>
      <div class="mt-2 flex items-end gap-2">
        <div class="space-y-1">
          <Label class="text-xs text-muted-foreground">Rollover (x)</Label>
          <Input v-model.number="rollover" type="number" min="0" class="h-8 w-24" />
        </div>
        <p class="pb-1 text-[11px] text-muted-foreground">
          Crédito direto na carteira de bônus. O rollover define quantas vezes o valor precisa ser
          apostado antes do saque.
        </p>
      </div>
    </div>

    <div v-if="removable !== false" class="mt-2 flex justify-end">
      <Button variant="ghost" size="sm" class="text-destructive" @click="emit('remove')">
        <Trash2 class="mr-1 h-3.5 w-3.5" />
        Remover
      </Button>
    </div>
  </div>
</template>
