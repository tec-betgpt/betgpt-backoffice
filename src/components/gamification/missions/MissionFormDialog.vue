<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { fromLocalInput, toLocalInput } from "@/lib/localDateTime";
import { toast } from "vue-sonner";
import { AlertTriangle, Loader2, Plus, Trash2 } from "lucide-vue-next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmojiPicker from "@/components/gamification/shared/EmojiPicker.vue";
import ImageUploadField from "@/components/gamification/shared/ImageUploadField.vue";
import LevelScopeSelect from "@/components/gamification/shared/LevelScopeSelect.vue";
import TagScopeSelect from "@/components/gamification/shared/TagScopeSelect.vue";
import GameFilterPicker from "@/components/gamification/shared/GameFilterPicker.vue";
import RewardFields from "@/components/gamification/shared/RewardFields.vue";
import {
  emptyMission,
  missions as missionsService,
  type Mission,
  type MissionObjective,
} from "@/services/gamification/missions";
import { catalog } from "@/services/gamification/catalog";
import type { GameRef, RewardPayload } from "@/contracts/gamification";

const props = defineProps<{
  open: boolean;
  mission?: Mission | null;
  projectId: string;
  levels: Array<{ level: number; name: string; color: string }>;
  tags: Array<{ id: number; name: string }>;
  badges: Array<{ id: number; name: string }>;
  missions: Mission[];
}>();

const emit = defineEmits<{ "update:open": [value: boolean]; saved: [] }>();

const ICONS = ["🎯", "💰", "🎰", "🃏", "⚽", "🏀", "🎲", "🔥", "💎", "🚀", "🏆", "⭐", "💪", "✨", "🎁", "📈"];
const TRIGGERS = [
  { value: "bet", label: "🎰 Aposta realizada" },
  { value: "deposit", label: "💰 Depósito realizado" },
  { value: "first_deposit", label: "🎁 Primeiro depósito" },
  { value: "withdrawal", label: "🏦 Saque realizado" },
  { value: "coupon", label: "🎟️ Cupom resgatado" },
  { value: "freespin", label: "🎡 Giros recebidos" },
  { value: "minigame_win", label: "🏆 Mini-game vencido" },
  { value: "minigame_play", label: "🎮 Mini-game jogado" },
  { value: "login", label: "🔑 Login efetuado" },
] as const;

const form = ref<Partial<Mission>>(emptyMission());
const errors = ref<Record<string, string>>({});
const saving = ref(false);
const tab = ref("geral");
const freespinGames = ref<GameRef[]>([]);

const isEdit = computed(() => Boolean(props.mission?.id));

const rewards = computed<RewardPayload>({
  get: () => ({
    xp: form.value.rewardXp ?? 0,
    points: form.value.rewardPoints ?? 0,
    ...(form.value.rewardCustom ?? {}),
  }),
  set: (value) => {
    form.value.rewardXp = value.xp;
    form.value.rewardPoints = value.points;
    form.value.rewardCustom = {
      ...(value.freespin ? { freespin: value.freespin } : {}),
      ...(value.outplayBonus ? { outplayBonus: value.outplayBonus } : {}),
      ...(value.realBalance ? { realBalance: value.realBalance } : {}),
      ...(value.coupon ? { coupon: value.coupon } : {}),
    };
  },
});

const goalSummary = computed(() => {
  const target = form.value.targetValue ?? 0;
  const event = TRIGGERS.find((trigger) => trigger.value === form.value.triggerEvent)?.label ?? "";
  const noun = form.value.progressType === "sum" ? "acumule" : "realize";
  return `Quando o usuário ${noun} ${target} em ${event.replace(/^[^ ]+ /, "").toLowerCase()}, a missão completa.`;
});

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    errors.value = {};
    tab.value = "geral";
    form.value = props.mission
      ? JSON.parse(JSON.stringify(props.mission))
      : emptyMission();
    void catalog
      .games(String(props.projectId))
      .then((loaded) => (freespinGames.value = loaded.games))
      .catch(() => (freespinGames.value = []));
  },
  { immediate: true },
);

function validate(): boolean {
  const next: Record<string, string> = {};

  if (!form.value.name?.trim()) next.name = "Informe o nome da missão.";
  if (!form.value.targetValue || form.value.targetValue < 1) {
    next.targetValue = "A meta precisa ser maior que zero.";
  }
  if (form.value.validFrom && form.value.validUntil && form.value.validUntil <= form.value.validFrom) {
    next.validUntil = "A data de término deve ser depois do início.";
  }
  if (form.value.requiresOptIn && !form.value.ctaLabel?.trim()) {
    next.ctaLabel = "Informe o texto do botão de participação.";
  }
  if (form.value.rewardCustom?.outplayBonus && !(form.value.rewardCustom.outplayBonus as { amount: number }).amount) {
    next.reward = "Informe o valor do bônus.";
  }

  errors.value = next;
  return Object.keys(next).length === 0;
}

async function save() {
  if (!validate()) {
    tab.value = errors.value.reward ? "recompensas" : "geral";
    return;
  }

  saving.value = true;
  try {
    if (isEdit.value) {
      await missionsService.update(props.projectId, props.mission!.id, form.value);
      toast.success("Missão atualizada");
    } else {
      await missionsService.store(props.projectId, form.value);
      toast.success("Missão criada");
    }
    emit("saved");
    emit("update:open", false);
  } catch {
    toast.error("Não foi possível salvar a missão.");
  } finally {
    saving.value = false;
  }
}

function onDate(field: "validFrom" | "validUntil", value: string) {
  form.value[field] = fromLocalInput(value);
}

function dateValue(value: string | null | undefined) {
  return toLocalInput(value);
}

function addObjective() {
  const objective: MissionObjective = {
    label: "",
    triggerEvent: form.value.triggerEvent ?? "bet",
    progressType: "count",
    targetValue: 1,
    minValue: 0,
    gameFilters: [],
  };
  form.value.objectives = [...(form.value.objectives ?? []), objective];
}

function updateObjective(index: number, objective: MissionObjective) {
  form.value.objectives = (form.value.objectives ?? []).map((item, position) =>
    position === index ? objective : item,
  );
}

function removeObjective(index: number) {
  form.value.objectives = (form.value.objectives ?? []).filter((_, position) => position !== index);
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>{{ isEdit ? "Editar Missão" : "Nova Missão" }}</DialogTitle>
        <DialogDescription>
          Missões diárias, semanais e mensais voltam a aparecer no próximo ciclo.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-2">
        <div
          v-if="Object.keys(errors).length"
          class="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
        >
          <div class="flex items-center gap-2 font-medium">
            <AlertTriangle class="h-4 w-4" /> Revise a missão
          </div>
          <ul class="mt-1 list-inside list-disc">
            <li v-for="(message, field) in errors" :key="field">{{ message }}</li>
          </ul>
        </div>

        <Tabs v-model="tab">
          <TabsList class="grid w-full grid-cols-5">
            <TabsTrigger value="geral">Geral</TabsTrigger>
            <TabsTrigger value="objetivos" data-test="tab-objetivos">Objetivos</TabsTrigger>
            <TabsTrigger value="recompensas">Recompensas</TabsTrigger>
            <TabsTrigger value="publico">Público</TabsTrigger>
            <TabsTrigger value="periodo">Período</TabsTrigger>
          </TabsList>

          <TabsContent value="geral" class="space-y-4 pt-4">
            <div class="space-y-1.5">
              <Label for="mission-name">Nome</Label>
              <Input
                id="mission-name"
                v-model="form.name"
                data-test="mission-name"
                maxlength="128"
                placeholder="Primeiro Depósito"
              />
              <p class="text-right text-[11px] text-muted-foreground">{{ (form.name ?? "").length }}/128</p>
            </div>

            <div class="space-y-1.5">
              <Label for="mission-description">Descrição</Label>
              <Textarea id="mission-description" v-model="form.description" rows="2" maxlength="5000" />
            </div>

            <div class="space-y-1.5">
              <Label>Ícone</Label>
              <EmojiPicker v-model="form.icon" :presets="ICONS" />
            </div>

            <div class="space-y-1.5">
              <Label>Imagem</Label>
              <ImageUploadField
                :model-value="form.image ?? null"
                hint="📐 Recomendado: 800x240px (proporção 10:3)"
                @update:model-value="(value) => (form.image = value)"
              />
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
              <div class="space-y-1.5">
                <Label for="mission-type">Tipo</Label>
                <select
                  id="mission-type"
                  v-model="form.type"
                  class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                >
                  <option value="one_time">Única vez</option>
                  <option value="recurring_daily">Diária</option>
                  <option value="recurring_weekly">Semanal</option>
                  <option value="recurring_monthly">Mensal</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <Label for="mission-order">Ordem</Label>
                <Input id="mission-order" v-model.number="form.sortOrder" type="number" />
              </div>
            </div>

            <div class="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <p class="text-sm font-medium">Ativa</p>
                <p class="text-xs text-muted-foreground">Missões inativas não aparecem no widget.</p>
              </div>
              <Switch v-model:checked="form.active" />
            </div>

            <div class="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <p class="text-sm font-medium">Destaque</p>
                <p class="text-xs text-muted-foreground">Aparece primeiro na lista de missões.</p>
              </div>
              <Switch v-model:checked="form.featured" />
            </div>
          </TabsContent>

          <TabsContent value="objetivos" class="space-y-4 pt-4">
            <div class="rounded-lg border border-border p-3">
              <p class="text-sm font-semibold">Objetivo principal</p>
              <p class="mb-3 text-xs text-muted-foreground">
                A missão só é concluída quando TODOS os objetivos forem cumpridos.
              </p>

              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label>Rótulo (opcional)</Label>
                  <Input disabled placeholder="Ex: Aposte 10x" />
                </div>
                <div class="space-y-1.5">
                  <Label>Evento Gatilho</Label>
                  <select
                    v-model="form.triggerEvent"
                    class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option v-for="trigger in TRIGGERS" :key="trigger.value" :value="trigger.value">
                      {{ trigger.label }}
                    </option>
                  </select>
                </div>
              </div>

              <div class="mt-3 space-y-1.5">
                <Label>Filtro de jogos/provedor</Label>
                <p class="text-xs text-muted-foreground">
                  Só contam apostas nesses jogos/provedores. Deixe vazio para todos.
                </p>
                <GameFilterPicker
                  :model-value="form.gameFilters ?? []"
                  :project-id="projectId"
                  @update:model-value="(value) => (form.gameFilters = value)"
                />
              </div>

              <div class="mt-3 grid gap-3 sm:grid-cols-3">
                <div class="space-y-1.5">
                  <Label>Tipo</Label>
                  <select
                    v-model="form.progressType"
                    class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                  >
                    <option value="count">Contar quantidade</option>
                    <option value="sum">Somar valor</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label>Valor Mínimo (R$)</Label>
                  <Input v-model.number="form.minValue" type="number" min="0" step="0.01" />
                </div>
                <div class="space-y-1.5">
                  <Label>Quantidade</Label>
                  <Input
                    v-model.number="form.targetValue"
                    data-test="mission-target"
                    type="number"
                    min="1"
                  />
                </div>
              </div>

              <p class="mt-2 text-xs text-muted-foreground">{{ goalSummary }}</p>
            </div>

            <div
              v-for="(objective, index) in form.objectives"
              :key="index"
              class="rounded-lg border border-border p-3"
            >
              <div class="flex items-center justify-between">
                <p class="text-sm font-semibold">Objetivo extra {{ index + 2 }}</p>
                <Button variant="ghost" size="sm" class="text-destructive" @click="removeObjective(index)">
                  <Trash2 class="mr-1 h-3.5 w-3.5" /> Remover
                </Button>
              </div>
              <div class="mt-2 grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label>Rótulo</Label>
                  <Input
                    :model-value="objective.label"
                    @input="updateObjective(index, { ...objective, label: ($event.target as HTMLInputElement).value })"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Evento</Label>
                  <select
                    :value="objective.triggerEvent"
                    class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    @change="updateObjective(index, { ...objective, triggerEvent: ($event.target as HTMLSelectElement).value as MissionObjective['triggerEvent'] })"
                  >
                    <option v-for="trigger in TRIGGERS" :key="trigger.value" :value="trigger.value">
                      {{ trigger.label }}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            <Button variant="outline" size="sm" @click="addObjective">
              <Plus class="mr-1 h-3.5 w-3.5" /> Adicionar objetivo
            </Button>
          </TabsContent>

          <TabsContent value="recompensas" class="space-y-4 pt-4">
            <RewardFields
              v-model="rewards"
              provider="itech"
              :supports="{ freespin: true, bonus: true, realBalance: true, coupon: true }"
              :freespin-games="freespinGames"
            />

            <div v-if="badges.length" class="space-y-1.5">
              <Label>Conquista</Label>
              <select
                v-model="form.rewardBadgeId"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option :value="null">Nenhuma</option>
                <option v-for="badge in badges" :key="badge.id" :value="badge.id">{{ badge.name }}</option>
              </select>
            </div>
          </TabsContent>

          <TabsContent value="publico" class="space-y-4 pt-4">
            <div class="space-y-1.5">
              <Label>Visível para os níveis</Label>
              <p class="text-xs text-muted-foreground">
                Quem VÊ a missão no widget. Deixe vazio para mostrar em qualquer nível.
              </p>
              <LevelScopeSelect
                :model-value="form.visibilityLevels ?? []"
                :levels="levels as never"
                @update:model-value="(value) => (form.visibilityLevels = value)"
              />
            </div>

            <div class="space-y-1.5">
              <Label>Pode participar (níveis)</Label>
              <p class="text-xs text-muted-foreground">
                Quem CONSEGUE participar/progredir. Quem vê mas não tem o nível verá a missão bloqueada.
              </p>
              <LevelScopeSelect
                :model-value="form.participationLevels ?? []"
                :levels="levels as never"
                @update:model-value="(value) => (form.participationLevels = value)"
              />
            </div>

            <div class="space-y-1.5">
              <Label>Visível para as tags</Label>
              <TagScopeSelect
                :model-value="form.visibilityTagIds ?? []"
                :project-id="projectId"
                :tags="tags"
                @update:model-value="(value) => (form.visibilityTagIds = value)"
              />
            </div>

            <div class="space-y-1.5">
              <Label>Pode participar (tags)</Label>
              <TagScopeSelect
                :model-value="form.participationTagIds ?? []"
                :project-id="projectId"
                :tags="tags"
                @update:model-value="(value) => (form.participationTagIds = value)"
              />
            </div>

            <div class="space-y-1.5">
              <Label>Missões pré-requisito</Label>
              <select
                multiple
                :value="form.requiredMissionIds"
                class="min-h-24 w-full rounded-md border border-input bg-background px-2 py-1 text-sm"
                @change="form.requiredMissionIds = Array.from(($event.target as HTMLSelectElement).selectedOptions).map((option) => Number(option.value))"
              >
                <option
                  v-for="candidate in missions.filter((item) => item.id !== form.id)"
                  :key="candidate.id"
                  :value="candidate.id"
                >
                  {{ candidate.name }}
                </option>
              </select>
              <p class="text-xs text-muted-foreground">
                O lead só progride nesta missão depois de concluir as missões selecionadas.
              </p>
            </div>

            <div class="space-y-1.5">
              <Label>Modo dos pré-requisitos</Label>
              <select
                v-model="form.requiredMissionsMode"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="all">Todas</option>
                <option value="any">Qualquer uma</option>
              </select>
            </div>

            <div class="flex items-center justify-between rounded-md border border-border p-3">
              <div>
                <p class="text-sm font-medium">Participação obrigatória</p>
                <p class="text-xs text-muted-foreground">
                  Progresso só conta após o lead entrar na missão pelo botão de CTA.
                </p>
              </div>
              <Switch v-model:checked="form.requiresOptIn" />
            </div>

            <div v-if="form.requiresOptIn" class="space-y-1.5">
              <Label>Texto do botão (CTA)</Label>
              <Input
                :model-value="form.ctaLabel ?? ''"
                maxlength="128"
                placeholder="Participar"
                @update:model-value="(value) => (form.ctaLabel = String(value))"
              />
            </div>
          </TabsContent>

          <TabsContent value="periodo" class="space-y-4 pt-4">
            <p class="rounded-md border border-amber-500/30 bg-amber-500/10 p-2 text-xs text-amber-400">
              ⚠️ A missão só aparece no widget dentro deste período: entra no ar na data de início e some
              após a data de término. Deixe vazio para exibir sempre.
            </p>
            <div class="grid gap-3 sm:grid-cols-2">
              <div class="space-y-1.5">
                <Label>Início</Label>
                <Input
                  type="datetime-local"
                  :model-value="dateValue(form.validFrom)"
                  @input="onDate('validFrom', ($event.target as HTMLInputElement).value)"
                />
              </div>
              <div class="space-y-1.5">
                <Label>Término</Label>
                <Input
                  type="datetime-local"
                  :model-value="dateValue(form.validUntil)"
                  @input="onDate('validUntil', ($event.target as HTMLInputElement).value)"
                />
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button data-test="save-mission" :disabled="saving" @click="save">
          <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
