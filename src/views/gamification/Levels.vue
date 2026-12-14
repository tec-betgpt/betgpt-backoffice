<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Check, Plus, RotateCcw } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ConfirmAction from "@/components/gamification/shared/ConfirmAction.vue";
import LevelCard from "@/components/gamification/levels/LevelCard.vue";
import { levels as levelsService } from "@/services/gamification/levels";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";
import type { GamificationLevel } from "@/contracts/gamification";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const saving = ref(false);
const resetting = ref(false);
const error = ref("");
const maxLevels = ref(20);
const levels = ref<GamificationLevel[]>([]);
const snapshot = ref("");
const newLevels = ref<Set<number>>(new Set());

const resetOpen = ref(false);
const removeTarget = ref<GamificationLevel | null>(null);

const hasWorkspace = computed(() => Boolean(filterId.value));
const dirty = computed(() => JSON.stringify(levels.value) !== snapshot.value);
const validation = computed(() => {
  const errors: Record<number, string> = {};

  levels.value.forEach((level, index) => {
    if (!level.name.trim()) errors[level.level] = "Informe o nome do nível.";
    if (index > 0 && level.xpRequired <= (levels.value[index - 1]?.xpRequired ?? 0)) {
      errors[level.level] = "O XP precisa ser maior que o nível anterior.";
    }
    if (level.pointsMultiplier < 0.1 || level.xpMultiplier < 0.1) {
      errors[level.level] = "Os multiplicadores devem ser maiores que zero.";
    }
  });

  return errors;
});
const hasErrors = computed(() => Object.keys(validation.value).length > 0);

function reindex(list: GamificationLevel[]): GamificationLevel[] {
  return list.map((level, index) => ({ ...level, level: index + 1 }));
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    const payload = await levelsService.index(filterId.value as string);
    levels.value = payload.levels;
    maxLevels.value = payload.maxLevels;
    snapshot.value = JSON.stringify(payload.levels);
    newLevels.value = new Set();
  } catch {
    error.value = "Não foi possível carregar os níveis.";
  } finally {
    loading.value = false;
  }
}

function update(index: number, level: GamificationLevel) {
  levels.value = levels.value.map((item, position) => (position === index ? level : item));
}

function addLevel() {
  if (levels.value.length >= maxLevels.value) return;
  const last = levels.value.at(-1);
  const next: GamificationLevel = {
    level: levels.value.length + 1,
    name: `Nível ${levels.value.length + 1}`,
    icon: "⭐",
    iconImage: null,
    color: "#8b5cf6",
    xpRequired: (last?.xpRequired ?? 0) + 1000,
    dailySpins: last?.dailySpins ?? 20,
    pointsMultiplier: last?.pointsMultiplier ?? 2.5,
    xpMultiplier: last?.xpMultiplier ?? 2.5,
  };

  levels.value = [...levels.value, next];
  newLevels.value = new Set([...newLevels.value, next.level]);
}

function askRemove(level: GamificationLevel) {
  removeTarget.value = level;
}

function removeLevel() {
  const target = removeTarget.value;
  if (!target) return;

  levels.value = reindex(levels.value.filter((level) => level.level !== target.level));
  newLevels.value = new Set();
  removeTarget.value = null;
}

async function save() {
  if (!filterId.value || hasErrors.value) return;

  saving.value = true;
  try {
    const payload = reindex(levels.value);
    await levelsService.save(filterId.value as string, payload);
    levels.value = payload;
    snapshot.value = JSON.stringify(payload);
    newLevels.value = new Set();
    toast.success("Níveis salvos");
  } catch {
    toast.error("Não foi possível salvar os níveis.");
  } finally {
    saving.value = false;
  }
}

async function reset() {
  if (!filterId.value) return;

  resetting.value = true;
  try {
    await levelsService.reset(filterId.value as string);
    resetOpen.value = false;
    toast.success("Níveis restaurados para o padrão");
    await load();
  } catch {
    toast.error("Não foi possível resetar os níveis.");
  } finally {
    resetting.value = false;
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  resetOpen.value = false;
  removeTarget.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Níveis" description="Sistema de progressão dos jogadores">
      <template #actions>
        <Button variant="outline" data-test="reset-levels" :disabled="!canManage" @click="resetOpen = true">
          <RotateCcw class="mr-2 h-4 w-4" />
          Resetar para padrão
        </Button>
        <Button :disabled="!canManage || !dirty || saving || hasErrors" @click="save">
          <Check class="mr-2 h-4 w-4" />
          Salvar
        </Button>
      </template>
    </PageHeader>

    <p class="text-sm text-muted-foreground">
      Os multiplicadores valem para o XP e os pontos ganhos com depósitos, apostas, prêmios de apostas
      e login. Recompensas fixas (missões, check-in, torneios e formulário de perfil) não são
      multiplicadas.
    </p>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="6" height="h-64" />

    <div
      v-else-if="error"
      class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
    >
      {{ error }}
      <button class="ml-2 underline" type="button" @click="load">Tentar novamente</button>
    </div>

    <div v-else class="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
      <div v-for="(level, index) in levels" :key="level.level" class="space-y-1">
        <LevelCard
          :level="level"
          :index="index"
          :is-first="index === 0"
          :is-last="index === levels.length - 1"
          :is-new="newLevels.has(level.level)"
          :can-manage="canManage"
          @update="(value) => update(index, value)"
          @remove="askRemove(level)"
        />
        <p v-if="validation[level.level]" class="px-1 text-xs text-destructive">
          {{ validation[level.level] }}
        </p>
      </div>

      <button
        v-if="levels.length < maxLevels"
        type="button"
        data-test="add-level"
        class="flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border p-6 text-center transition-colors hover:border-primary/60"
        :disabled="!canManage"
        @click="addLevel"
      >
        <Plus class="h-8 w-8 text-muted-foreground" />
        <span class="text-sm font-medium">Adicionar nível</span>
        <span class="text-xs text-muted-foreground">
          Missões, itens da loja, rifas, torneios, clãs e check-ins liberados para o nível mais alto
          também passam a valer para os novos níveis.
        </span>
      </button>
    </div>

    <ConfirmAction
      v-model:open="resetOpen"
      title="Resetar para padrão"
      description="Os 5 níveis padrão voltam aos valores originais e níveis extras serão removidos."
      confirm-label="Resetar"
      variant="destructive"
      :busy="resetting"
      @confirm="reset"
    />

    <ConfirmAction
      :open="Boolean(removeTarget)"
      title="Remover nível"
      description="Os jogadores deste nível passam para o nível anterior."
      confirm-label="Remover"
      variant="destructive"
      @update:open="(value) => !value && (removeTarget = null)"
      @confirm="removeLevel"
    />
  </div>
</template>
