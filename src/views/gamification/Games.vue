<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Gamepad2 } from "lucide-vue-next";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import GameCard from "@/components/gamification/games/GameCard.vue";
import GameConfigDialog from "@/components/gamification/games/GameConfigDialog.vue";
import GamePreviewDialog from "@/components/gamification/games/GamePreviewDialog.vue";
import { games } from "@/services/gamification/games";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";
import type { AnyGameConfig, GameCode, GameDefinition, GamesResponse } from "@/contracts/gamification";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const busy = ref<GameCode | null>(null);
const state = ref<GamesResponse>({ games: [], enabled: [], configs: {} });

const configTarget = ref<GameDefinition | null>(null);
const previewTarget = ref<GameDefinition | null>(null);
const configOpen = ref(false);
const previewOpen = ref(false);

const enabledSet = computed(() => new Set(state.value.enabled));
const hasWorkspace = computed(() => Boolean(filterId.value));

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    state.value = await games.index(filterId.value as string);
  } catch {
    error.value = "Não foi possível carregar os jogos.";
  } finally {
    loading.value = false;
  }
}

async function toggle(game: GameDefinition, enabled: boolean) {
  if (!filterId.value) return;

  busy.value = game.code;
  try {
    await games.setEnabled(game.code, filterId.value as string, enabled);
    const next = new Set(state.value.enabled);
    if (enabled) next.add(game.code);
    else next.delete(game.code);
    state.value = { ...state.value, enabled: [...next] };
    toast.success(enabled ? "Jogo habilitado" : "Jogo desabilitado");
  } catch {
    toast.error("Não foi possível alterar o jogo.");
  } finally {
    busy.value = null;
  }
}

function openConfig(game: GameDefinition) {
  configTarget.value = game;
  configOpen.value = true;
}

function openPreview(game: GameDefinition) {
  previewTarget.value = game;
  previewOpen.value = true;
}

function onConfigSaved(code: GameCode, config: AnyGameConfig) {
  state.value = { ...state.value, configs: { ...state.value.configs, [code]: config } };
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  configOpen.value = false;
  previewOpen.value = false;
  configTarget.value = null;
  previewTarget.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Gamificação" description="Configure quais jogos estarão disponíveis para seus usuários">
      <template #actions>
        <span class="hidden text-xs text-muted-foreground sm:inline">
          {{ state.enabled.length }} de {{ state.games.length }} habilitados
        </span>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="6" height="h-44" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
      <button class="ml-2 underline" type="button" @click="load">Tentar novamente</button>
    </div>

    <div
      v-else-if="!state.games.length"
      class="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border p-10 text-center"
    >
      <Gamepad2 class="h-8 w-8 text-muted-foreground" />
      <p class="text-sm text-muted-foreground">Nenhum jogo disponível para este projeto.</p>
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-1 lg:grid-cols-2">
      <GameCard
        v-for="game in state.games"
        :key="game.code"
        :game="game"
        :enabled="enabledSet.has(game.code)"
        :can-manage="canManage"
        :busy="busy === game.code"
        @toggle="(value) => toggle(game, value)"
        @preview="openPreview(game)"
        @configure="canManage && openConfig(game)"
      />
    </div>

    <GameConfigDialog
      v-if="configTarget"
      v-model:open="configOpen"
      :game="configTarget"
      :project-id="filterId as string"
      :config="state.configs[configTarget.code]"
      @saved="(config) => onConfigSaved(configTarget!.code, config)"
    />

    <GamePreviewDialog
      v-if="previewTarget"
      v-model:open="previewOpen"
      :game="previewTarget"
      :config="state.configs[previewTarget.code]"
    />
  </div>
</template>
