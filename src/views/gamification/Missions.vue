<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Download, Plus, RefreshCw, Upload } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ConfirmAction from "@/components/gamification/shared/ConfirmAction.vue";
import MissionCard from "@/components/gamification/missions/MissionCard.vue";
import MissionFormDialog from "@/components/gamification/missions/MissionFormDialog.vue";
import MissionLeadsDialog from "@/components/gamification/missions/MissionLeadsDialog.vue";
import {
  missions as missionsService,
  type Mission,
  type MissionsResponse,
} from "@/services/gamification/missions";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const state = ref<MissionsResponse>({
  missions: [],
  badges: [],
  levels: [],
  availableTags: [],
  missionLeadCounts: {},
  hideClaimedMissions: false,
});
const hideClaimed = ref(false);

const formOpen = ref(false);
const editing = ref<Mission | null>(null);
const leadsOpen = ref(false);
const leadsMission = ref<Mission | null>(null);
const removeTarget = ref<Mission | null>(null);
const removing = ref(false);
const importing = ref(false);
const syncing = ref(false);

const hasWorkspace = computed(() => Boolean(filterId.value));

const removeDescription = computed(() => {
  const target = removeTarget.value;
  if (!target) return "O progresso dos leads nesta missão será perdido.";
  const dependents = state.value.missions.filter((mission) =>
    (mission.requiredMissionIds ?? []).includes(target.id),
  );
  if (!dependents.length) return "O progresso dos leads nesta missão será perdido.";
  return `O progresso dos leads nesta missão será perdido. As missões ${dependents
    .map((mission) => mission.name)
    .join(", ")} dependem dela.`;
});

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    state.value = await missionsService.index(filterId.value as string, hideClaimed.value);
  } catch {
    error.value = "Não foi possível carregar as missões.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  formOpen.value = true;
}

function openEdit(mission: Mission) {
  editing.value = mission;
  formOpen.value = true;
}

async function toggleFeatured(mission: Mission) {
  if (!filterId.value) return;
  try {
    await missionsService.update(filterId.value as string, mission.id, {
      featured: !mission.featured,
    });
    await load();
  } catch {
    toast.error("Não foi possível atualizar a missão.");
  }
}

async function duplicate(mission: Mission) {
  if (!filterId.value) return;
  try {
    await missionsService.duplicate(mission.id, filterId.value as string);
    toast.success("Missão duplicada");
    await load();
  } catch {
    toast.error("Não foi possível duplicar a missão.");
  }
}

async function remove() {
  if (!removeTarget.value || !filterId.value) return;

  removing.value = true;
  try {
    await missionsService.destroy(removeTarget.value.id, filterId.value as string);
    toast.success("Missão excluída");
    removeTarget.value = null;
    await load();
  } catch {
    toast.error("Não foi possível excluir a missão.");
  } finally {
    removing.value = false;
  }
}

async function reconcileMissions() {
  if (!filterId.value) return;
  syncing.value = true;
  try {
    const result = await missionsService.reconcile(filterId.value as string, { days: 31 });
    toast.success(`Sincronizado: ${result.created} evento(s) criado(s), ${result.skipped} já existiam.`);
    if (result.errors?.length) {
      toast.info(`${result.errors.length} fonte(s) com erro: ${result.errors[0]}`);
    }
    await load();
  } catch {
    toast.error("Não foi possível sincronizar com a plataforma. Verifique a API configurada.");
  } finally {
    syncing.value = false;
  }
}

function openLeads(mission: Mission) {
  leadsMission.value = mission;
  leadsOpen.value = true;
}

async function exportMissions() {
  if (!filterId.value) return;
  try {
    await missionsService.exportJson(filterId.value as string);
  } catch {
    toast.error("Não foi possível exportar as missões.");
  }
}

async function importMissions(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (!file || !filterId.value) return;

  importing.value = true;
  try {
    const summary = await missionsService.importJson(filterId.value as string, file);
    toast.success(`${summary.imported} missões importadas, ${summary.ignored} ignoradas`);
    await load();
  } catch {
    toast.error("Arquivo inválido.");
  } finally {
    importing.value = false;
    (event.target as HTMLInputElement).value = "";
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

function toggleHideClaimed() {
  hideClaimed.value = !hideClaimed.value;
  void load();
}

onMounted(load);
watch(filterId, () => {
  formOpen.value = false;
  leadsOpen.value = false;
  removeTarget.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Missões">
      <template #actions>
        <Button variant="outline" :disabled="!canManage || syncing" data-test="sync-missions" @click="reconcileMissions">
          <RefreshCw class="mr-2 h-4 w-4" :class="syncing && 'animate-spin'" /> Sincronizar com a plataforma
        </Button>
        <Button variant="outline" :disabled="!canManage" @click="($refs.import as HTMLInputElement)?.click()">
          <Upload class="mr-2 h-4 w-4" /> Importar missões
        </Button>
        <Button variant="outline" :disabled="!canManage" @click="exportMissions">
          <Download class="mr-2 h-4 w-4" /> Exportar missões
        </Button>
        <Button :disabled="!canManage" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" /> Nova Missão
        </Button>
        <input ref="import" type="file" accept="application/json,.json" class="hidden" @change="importMissions" />
      </template>
    </PageHeader>

    <div class="flex items-center justify-between rounded-lg border border-border p-3">
      <div>
        <p class="text-sm font-medium">Ocultar missões resgatadas</p>
        <p class="text-xs text-muted-foreground">
          Missões diárias, semanais e mensais voltam a aparecer no próximo ciclo. Missões únicas
          resgatadas não voltam.
        </p>
      </div>
      <button
        type="button"
        role="switch"
        data-test="hide-claimed"
        :aria-checked="hideClaimed"
        class="relative inline-flex h-5 w-9 items-center rounded-full border-2 border-transparent transition-colors"
        :class="hideClaimed ? 'bg-primary' : 'bg-input'"
        @click="toggleHideClaimed"
      >
        <span
          class="block h-4 w-4 rounded-full bg-background shadow transition-transform"
          :class="hideClaimed ? 'translate-x-4' : 'translate-x-0'"
        />
      </button>
    </div>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="8" height="h-64" />

    <div
      v-else-if="error"
      class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
    >
      {{ error }}
      <button class="ml-2 underline" type="button" @click="load">Tentar novamente</button>
    </div>

    <div
      v-else-if="!state.missions.length"
      class="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-10 text-center"
    >
      <p class="text-sm text-muted-foreground">Nenhuma missão criada.</p>
      <Button v-if="canManage" @click="openCreate">
        <Plus class="mr-2 h-4 w-4" /> Criar primeira missão
      </Button>
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <MissionCard
        v-for="mission in state.missions"
        :key="mission.id"
        :mission="mission"
        :levels="state.levels"
        :counts="state.missionLeadCounts[mission.id] ?? { completed: 0, inProgress: 0 }"
        :can-manage="canManage"
        @edit="openEdit(mission)"
        @duplicate="duplicate(mission)"
        @toggle="toggleFeatured(mission)"
        @remove="removeTarget = mission"
        @leads="openLeads(mission)"
      />
    </div>

    <MissionFormDialog
      v-model:open="formOpen"
      :mission="editing"
      :project-id="filterId as string"
      :levels="state.levels"
      :tags="state.availableTags"
      :badges="state.badges"
      :missions="state.missions"
      @saved="load"
    />

    <MissionLeadsDialog
      v-if="leadsMission"
      v-model:open="leadsOpen"
      :project-id="filterId as string"
      :mission="leadsMission"
    />

    <ConfirmAction
      :open="Boolean(removeTarget)"
      title="Excluir missão"
      :description="removeDescription"
      confirm-label="Excluir"
      variant="destructive"
      :busy="removing"
      @update:open="(value) => !value && (removeTarget = null)"
      @confirm="remove"
    />
  </div>
</template>
