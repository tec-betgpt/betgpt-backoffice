<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { AlertTriangle, Loader2 } from "lucide-vue-next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import JsonIoButtons from "@/components/gamification/shared/JsonIoButtons.vue";
import PrizesConfigEditor from "./config/PrizesConfigEditor.vue";
import SpinConfigEditor from "./config/SpinConfigEditor.vue";
import WheelConfigEditor from "./config/WheelConfigEditor.vue";
import { games, validateGameConfig } from "@/services/gamification/games";
import type {
  AnyGameConfig,
  GameDefinition,
  PrizeConfig,
  SpinConfig,
  WheelConfig,
} from "@/contracts/gamification";

const props = defineProps<{
  open: boolean;
  game: GameDefinition;
  projectId: string;
  config?: AnyGameConfig;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  saved: [config: AnyGameConfig];
}>();

const loading = ref(false);
const saving = ref(false);
const errors = ref<string[]>([]);
const form = ref<AnyGameConfig | null>(props.config ?? null);

const description = computed(() => {
  switch (props.game.code) {
    case "spin":
      return "Configure prêmios, símbolos e parâmetros do slot machine.";
    case "wheel":
      return "Configure a roleta principal que aparece na página de games.";
    default:
      return "Configure os prêmios e suas probabilidades para este jogo.";
  }
});

function defaults(): PrizeConfig {
  return {
    type: "prizes",
    prizes: [{ name: "", value: 0, probability: 1 }],
    flowOnlyMode: false,
    autoCouponMode: false,
    autoBonusMode: true,
    autoRealBalanceMode: false,
    freespinMode: false,
  };
}

function spinDefaults(base: PrizeConfig): SpinConfig {
  return { ...base, type: "spin", logoUrl: "", allpictures: [], logomultiplier: 3 };
}

function wheelDefaults(): WheelConfig {
  return {
    type: "wheel",
    main: {
      prizes: [
        { name: "R$5", value: 5, probability: 0.5, color: "#FF6B6B" },
        { name: "Sem prêmio", value: 0, probability: 0.5, color: "#4ECDC4" },
      ],
      frameType: "full",
      frameImage: "",
      arrowPosition: -35,
      segmentRotation: 0,
    },
    additional: [],
  };
}

async function load() {
  if (props.config) {
    form.value = props.config;
    return;
  }

  loading.value = true;
  try {
    form.value = await games.show(props.game.code, props.projectId);
  } catch {
    form.value = null;
  } finally {
    loading.value = false;
  }
}

watch(
  () => [props.open, props.game.code],
  ([open]) => {
    if (!open) return;
    errors.value = [];
    form.value = props.config ?? null;
    void load();
  },
  { immediate: true },
);

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

async function importConfig(file: File) {
  try {
    const parsed = JSON.parse(await readFile(file)) as AnyGameConfig;
    const validation = validateGameConfig(props.game.code, parsed);
    if (validation.length) {
      errors.value = validation.map((error) => `Configuração inválida: ${error}`);
      toast.error("JSON inválido");
      return;
    }
    errors.value = [];
    form.value = parsed;
    toast.success("Configuração importada");
  } catch {
    errors.value = ["Não foi possível ler o arquivo JSON."];
    toast.error("JSON inválido");
  }
}

function exportConfig() {
  if (!form.value) return;
  const blob = new Blob([JSON.stringify(form.value, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${props.game.code}-config.json`;
  link.click();
  URL.revokeObjectURL(url);
}

async function save() {
  if (!form.value) return;

  errors.value = validateGameConfig(props.game.code, form.value);
  if (errors.value.length) return;

  saving.value = true;
  try {
    await games.updateConfig(props.game.code, props.projectId, form.value);
    toast.success("Configuração salva");
    emit("saved", form.value);
    emit("update:open", false);
  } catch {
    toast.error("Não foi possível salvar a configuração.");
  } finally {
    saving.value = false;
  }
}

const prizeModel = computed({
  get: () => (form.value ?? defaults()) as PrizeConfig,
  set: (value: PrizeConfig) => {
    if (props.game.code === "spin") {
      const current = form.value as SpinConfig | null;
      form.value = {
        ...value,
        type: "spin",
        logoUrl: current?.logoUrl ?? "",
        allpictures: current?.allpictures ?? [],
        logomultiplier: current?.logomultiplier ?? 3,
      };
    } else {
      form.value = value;
    }
  },
});

const spinModel = computed({
  get: () => (form.value ?? spinDefaults(defaults())) as SpinConfig,
  set: (value: SpinConfig) => (form.value = value),
});

const wheelModel = computed({
  get: () => (form.value ?? wheelDefaults()) as WheelConfig,
  set: (value: WheelConfig) => (form.value = value),
});
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>Configurar {{ game.name }}</DialogTitle>
        <DialogDescription>{{ description }}</DialogDescription>
      </DialogHeader>

      <div v-if="loading" class="flex items-center justify-center py-12">
        <Loader2 class="h-6 w-6 animate-spin text-muted-foreground" />
      </div>

      <div v-else class="space-y-4 py-2">
        <div
          v-if="errors.length"
          class="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <div class="flex items-center gap-2 font-medium">
            <AlertTriangle class="h-4 w-4" />
            Revise a configuração
          </div>
          <ul class="mt-1 list-inside list-disc">
            <li v-for="error in errors" :key="error">{{ error }}</li>
          </ul>
        </div>

        <PrizesConfigEditor
          v-if="game.code !== 'spin' && game.code !== 'wheel'"
          v-model="prizeModel"
        />
        <SpinConfigEditor v-else-if="game.code === 'spin'" v-model="spinModel" />
        <WheelConfigEditor v-else v-model="wheelModel" />
      </div>

      <div v-if="form" class="flex items-center justify-between border-t border-border pt-3">
        <JsonIoButtons :disabled="saving" @import="importConfig" @export="exportConfig" />
        <span class="text-xs text-muted-foreground">Formato JSON da configuração de {{ game.name }}</span>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button data-test="save-config" :disabled="loading || saving || !form" @click="save">
          <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
          Salvar Configuração
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
