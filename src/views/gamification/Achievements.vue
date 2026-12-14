<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Plus } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import AchievementCard from "@/components/gamification/achievements/AchievementCard.vue";
import AchievementFormDialog from "@/components/gamification/achievements/AchievementFormDialog.vue";
import {
  achievements as achievementsService,
  type Achievement,
  type AchievementsResponse,
  type SystemAchievementDefinition,
} from "@/services/gamification/achievements";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const state = ref<AchievementsResponse>({ badges: [], systemBadgeDefinitionsByCode: {} });

const formOpen = ref(false);
const editing = ref<Achievement | null>(null);
const detailOpen = ref(false);
const detail = ref<Achievement | null>(null);

const hasWorkspace = computed(() => Boolean(filterId.value));
const sorted = computed(() =>
  [...state.value.badges].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
);
const detailDefinition = computed<SystemAchievementDefinition | null>(() => {
  const code = detail.value?.systemCode;
  if (!code) return null;
  return state.value.systemBadgeDefinitionsByCode[code] ?? null;
});

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    state.value = await achievementsService.index(filterId.value as string);
  } catch {
    error.value = "Não foi possível carregar as conquistas.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  formOpen.value = true;
}

function openEdit(achievement: Achievement) {
  editing.value = achievement;
  formOpen.value = true;
}

function openDetail(achievement: Achievement) {
  detail.value = achievement;
  detailOpen.value = true;
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  formOpen.value = false;
  detailOpen.value = false;
  editing.value = null;
  detail.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Conquistas">
      <template #actions>
        <Button data-test="new-achievement" :disabled="!canManage" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" /> Nova Conquista
        </Button>
      </template>
    </PageHeader>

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
      v-else-if="!sorted.length"
      class="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-10 text-center"
    >
      <p class="text-sm text-muted-foreground">Nenhuma conquista criada.</p>
      <Button v-if="canManage" @click="openCreate">
        <Plus class="mr-2 h-4 w-4" /> Criar primeira conquista
      </Button>
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <AchievementCard
        v-for="achievement in sorted"
        :key="achievement.id"
        :achievement="achievement"
        :can-manage="canManage"
        @edit="openEdit(achievement)"
        @open="openDetail(achievement)"
      />
    </div>

    <AchievementFormDialog
      v-model:open="formOpen"
      :project-id="filterId as string"
      :achievement="editing"
      @saved="load"
    />

    <Dialog v-model:open="detailOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ detail?.icon }} {{ detail?.name }}</DialogTitle>
          <DialogDescription>{{ detail?.description || "Detalhe da conquista." }}</DialogDescription>
        </DialogHeader>

        <div class="space-y-2 text-sm">
          <p v-if="detailDefinition" class="text-muted-foreground">
            Conquistada quando {{ detailDefinition.grantDescription }}.
          </p>
          <p class="text-muted-foreground">{{ detail?.leadCount }} leads conquistaram.</p>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
