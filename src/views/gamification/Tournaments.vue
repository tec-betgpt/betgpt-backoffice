<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Copy, Plus, Sigma, Trash2, Trophy, Users } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ConfirmAction from "@/components/gamification/shared/ConfirmAction.vue";
import EmojiPicker from "@/components/gamification/shared/EmojiPicker.vue";
import ImageUploadField from "@/components/gamification/shared/ImageUploadField.vue";
import LevelScopeSelect from "@/components/gamification/shared/LevelScopeSelect.vue";
import TagScopeSelect from "@/components/gamification/shared/TagScopeSelect.vue";
import StatusBadge from "@/components/gamification/shared/StatusBadge.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  describeScore,
  emptyTournament,
  tournaments as tournamentsService,
  type RankingRow,
  type Tournament,
  type TournamentResponse,
} from "@/services/gamification/tournaments";
import { fromLocalInput, toLocalInput } from "@/lib/localDateTime";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const ICONS = ["🏆", "🥇", "🥈", "🎰", "⚽", "🎯", "💰", "🔥", "⚡", "🎮", "👑", "💎"];
const PRESETS = [
  { value: "per_wager", label: "Por valor apostado" },
  { value: "per_win", label: "Por valor ganho" },
  { value: "per_deposit", label: "Por valor depositado" },
  { value: "count_bets", label: "Por quantidade de apostas" },
  { value: "count_wins", label: "Por quantidade de vitórias" },
  { value: "count_deposits", label: "Por quantidade de depósitos" },
];

const loading = ref(true);
const error = ref("");
const state = ref<TournamentResponse>({
  tournaments: [],
  playerCounts: {},
  levels: [],
  availableTags: [],
  badges: [],
  provider: "",
  gameCatalog: false,
});

const formOpen = ref(false);
const editing = ref<Tournament | null>(null);
const form = ref<Partial<Tournament>>(emptyTournament());
const formError = ref("");
const saving = ref(false);
const tab = ref("geral");

const removeTarget = ref<Tournament | null>(null);
const removing = ref(false);
const closeTarget = ref<Tournament | null>(null);
const closing = ref(false);
const botConfirmOpen = ref(false);

const rankingOpen = ref(false);
const rankingTarget = ref<Tournament | null>(null);
const ranking = ref<RankingRow[]>([]);
const rankingLoading = ref(false);

const hasWorkspace = computed(() => Boolean(filterId.value));

const ruleSummary = computed(() => {
  const perPoint = form.value.scoreFormulaPreset?.params?.perPoint ?? 10;
  return describeScore(
    form.value.scoreFormulaPreset?.presetId ?? "per_wager",
    perPoint,
    form.value.scoreAggregation ?? "sum",
  );
});

const prizeSummary = computed(() =>
  (form.value.prizePlaces ?? [])
    .map((place) => `${place.from === place.to ? `${place.from}º` : `${place.from}º-${place.to}º`}: ${place.points} pts`)
    .join(" · "),
);

function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function playerCount(id: number) {
  return state.value.playerCounts[id]?.total ?? 0;
}

function cardPrize(record: Tournament) {
  return record.prizePlaces
    .slice(0, 4)
    .map((place) => `${place.from === place.to ? `${place.from}º` : `${place.from}º-${place.to}º`}: ${place.points} pts`)
    .join(" · ");
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    state.value = await tournamentsService.index(filterId.value as string);
  } catch {
    error.value = "Não foi possível carregar os torneios.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  formError.value = "";
  form.value = emptyTournament();
  tab.value = "geral";
  formOpen.value = true;
}

function openEdit(record: Tournament) {
  editing.value = record;
  formError.value = "";
  form.value = JSON.parse(JSON.stringify(record));
  tab.value = "geral";
  formOpen.value = true;
}

function onDate(field: "startsAt" | "endsAt", value: string) {
  form.value[field] = fromLocalInput(value) ?? "";
}

function dateValue(value?: string | null) {
  return toLocalInput(value);
}

function addPrize() {
  const last = (form.value.prizePlaces ?? []).at(-1);
  form.value.prizePlaces = [
    ...(form.value.prizePlaces ?? []),
    { from: (last?.to ?? 0) + 1, to: (last?.to ?? 0) + 1, xp: 0, points: 10, badgeId: null },
  ];
}

function removePrize(index: number) {
  form.value.prizePlaces = (form.value.prizePlaces ?? []).filter((_, position) => position !== index);
}

function updatePrize(index: number, patch: Record<string, unknown>) {
  form.value.prizePlaces = (form.value.prizePlaces ?? []).map((place, position) =>
    position === index ? { ...place, ...patch } : place,
  );
}

async function save() {
  if (!form.value.name?.trim()) {
    formError.value = "Informe o nome interno do torneio.";
    tab.value = "geral";
    return;
  }
  if (!form.value.startsAt || !form.value.endsAt) {
    formError.value = "Informe o início e o término do torneio.";
    tab.value = "cronograma";
    return;
  }
  if (new Date(form.value.endsAt) <= new Date(form.value.startsAt)) {
    formError.value = "O término precisa ser depois do início.";
    tab.value = "cronograma";
    return;
  }
  const max = Number(form.value.maxPlayers ?? 0);
  const min = Number(form.value.minPlayers ?? 0);
  if (max > 0 && max < min) {
    formError.value = "O máximo de jogadores não pode ser menor que o mínimo.";
    tab.value = "cronograma";
    return;
  }

  const ranges = [...(form.value.prizePlaces ?? [])].sort((a, b) => a.from - b.from);
  for (let index = 0; index < ranges.length; index += 1) {
    const place = ranges[index];
    if (place.from < 1 || place.to < place.from) {
      formError.value = "Cada faixa de prêmio precisa ter De ≤ Até.";
      tab.value = "pontuacao";
      return;
    }
    if (index > 0 && place.from <= ranges[index - 1].to) {
      formError.value = "As faixas de prêmio não podem se sobrepor.";
      tab.value = "pontuacao";
      return;
    }
  }

  if (form.value.rankingType === "clans" && !(form.value.clanPrizePlaces ?? []).length) {
    formError.value = "Torneios de clãs precisam de prêmios por clã.";
    tab.value = "pontuacao";
    return;
  }

  if (!filterId.value) return;
  saving.value = true;
  try {
    if (editing.value) {
      await tournamentsService.update(filterId.value as string, editing.value.id, form.value);
      toast.success("Torneio atualizado");
    } else {
      await tournamentsService.store(filterId.value as string, form.value);
      toast.success("Torneio criado");
    }
    formOpen.value = false;
    await load();
  } catch {
    toast.error("Não foi possível salvar o torneio.");
  } finally {
    saving.value = false;
  }
}

async function duplicate(record: Tournament) {
  if (!filterId.value) return;
  await tournamentsService.duplicate(record.id, filterId.value as string);
  toast.success("Torneio duplicado");
  await load();
}

async function remove() {
  if (!removeTarget.value || !filterId.value) return;
  removing.value = true;
  try {
    await tournamentsService.destroy(removeTarget.value.id, filterId.value as string);
    toast.success("Torneio excluído");
    removeTarget.value = null;
    await load();
  } catch {
    toast.error("Não foi possível excluir o torneio.");
  } finally {
    removing.value = false;
  }
}

async function close() {
  if (!closeTarget.value || !filterId.value) return;
  closing.value = true;
  try {
    await tournamentsService.close(closeTarget.value.id, filterId.value as string);
    toast.success("Torneio encerrado");
    closeTarget.value = null;
    await load();
  } catch {
    toast.error("Não foi possível encerrar o torneio.");
  } finally {
    closing.value = false;
  }
}

function requestBot(value: boolean) {
  if (!value) {
    form.value.botEnabled = false;
    return;
  }
  botConfirmOpen.value = true;
}

async function openRanking(record: Tournament) {
  rankingTarget.value = record;
  rankingOpen.value = true;
  ranking.value = [];
  if (!filterId.value) return;
  rankingLoading.value = true;
  try {
    const response = await tournamentsService.ranking(record.id, filterId.value as string, {
      page: 1,
      search: "",
    });
    ranking.value = response.data;
  } finally {
    rankingLoading.value = false;
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  formOpen.value = false;
  rankingOpen.value = false;
  editing.value = null;
  rankingTarget.value = null;
  closeTarget.value = null;
  removeTarget.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Torneios">
      <template #actions>
        <Button variant="outline" disabled>Torneios</Button>
        <Button :disabled="!canManage" data-test="new-tournament" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" /> Novo Torneio
        </Button>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="3" height="h-32" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div v-else-if="!state.tournaments.length" class="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
      Nenhum torneio criado.
    </div>

    <div v-else class="space-y-3">
      <div v-for="record in state.tournaments" :key="record.id" class="rounded-xl border border-border bg-card p-4">
        <div class="flex flex-wrap items-start gap-4">
          <span class="flex h-16 w-16 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted text-2xl">
            <img v-if="record.image" :src="record.image" alt="" class="h-full w-full object-cover" />
            <template v-else>{{ record.icon }}</template>
          </span>

          <div class="min-w-0 flex-1 space-y-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="truncate font-semibold">{{ record.name }}</h3>
              <StatusBadge :status="record.status" />
              <span class="rounded border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                {{ record.registrationType === "auto" ? "Inscrição automática" : "Inscrição manual" }}
              </span>
            </div>
            <p v-if="record.publicName" class="text-xs text-muted-foreground">
              Nome público: {{ record.publicName }}
            </p>
            <div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span>{{ formatDate(record.startsAt) }} → {{ formatDate(record.endsAt) }}</span>
              <span class="flex items-center gap-1"><Sigma class="h-3.5 w-3.5" /> {{ cardPrize(record) }}</span>
              <span class="flex items-center gap-1"><Users class="h-3.5 w-3.5" /> {{ playerCount(record.id) }} jogadores</span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" data-test="ranking-tournament" @click="openRanking(record)">
              Ranking
            </Button>
            <Button
              v-if="record.status === 'active'"
              variant="outline"
              size="sm"
              :disabled="!canManage"
              @click="closeTarget = record"
            >
              Encerrar
            </Button>
            <Button variant="outline" size="sm" :disabled="!canManage" @click="openEdit(record)">Editar</Button>
            <Button variant="outline" size="sm" :disabled="!canManage || record.status === 'active'" @click="duplicate(record)">
              <Copy class="mr-1 h-3.5 w-3.5" /> Duplicar
            </Button>
            <Button variant="outline" size="sm" class="text-destructive" :disabled="!canManage" @click="removeTarget = record">
              <Trash2 class="mr-1 h-3.5 w-3.5" /> Excluir
            </Button>
          </div>
        </div>
      </div>
    </div>

    <Dialog v-model:open="formOpen">
      <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{{ editing ? "Editar Torneio" : "Novo Torneio" }}</DialogTitle>
          <DialogDescription>Rascunhos não aparecem para os jogadores e não pontuam.</DialogDescription>
        </DialogHeader>

        <div class="space-y-3">
          <p v-if="formError" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
            {{ formError }}
          </p>

          <Tabs v-model="tab">
            <TabsList class="grid w-full grid-cols-5">
              <TabsTrigger value="geral">Geral</TabsTrigger>
              <TabsTrigger value="cronograma">Cronograma</TabsTrigger>
              <TabsTrigger value="pontuacao">Pontuação</TabsTrigger>
              <TabsTrigger value="segmentacao">Segmentação</TabsTrigger>
              <TabsTrigger value="status">Status</TabsTrigger>
            </TabsList>

            <TabsContent value="geral" class="space-y-3 pt-3">
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label>Nome interno</Label>
                  <Input v-model="form.name" data-test="tournament-name" placeholder="Ex: Torneio de Apostas Semanal" />
                </div>
                <div class="space-y-1.5">
                  <Label>Nome público</Label>
                  <Input
                    :model-value="form.publicName ?? ''"
                    placeholder="Nome exibido aos jogadores"
                    @update:model-value="(value) => (form.publicName = String(value))"
                  />
                </div>
              </div>
              <div class="space-y-1.5">
                <Label>Descrição</Label>
                <Textarea v-model="form.description" rows="2" />
              </div>
              <div class="space-y-1.5">
                <Label>Ícone</Label>
                <EmojiPicker :model-value="form.icon ?? '🏆'" :presets="ICONS" @update:model-value="(value) => (form.icon = value)" />
              </div>
              <div class="space-y-1.5">
                <Label>Imagem</Label>
                <ImageUploadField :model-value="form.image ?? null" hint="Banner do torneio exibido no widget." @update:model-value="(value) => (form.image = value)" />
              </div>
            </TabsContent>

            <TabsContent value="cronograma" class="space-y-3 pt-3">
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label>Início</Label>
                  <Input type="datetime-local" :model-value="dateValue(form.startsAt)" @update:model-value="(value) => onDate('startsAt', String(value))" />
                </div>
                <div class="space-y-1.5">
                  <Label>Término</Label>
                  <Input type="datetime-local" :model-value="dateValue(form.endsAt)" @update:model-value="(value) => onDate('endsAt', String(value))" />
                </div>
                <div class="space-y-1.5">
                  <Label>Mín. de jogadores</Label>
                  <Input v-model.number="form.minPlayers" type="number" min="0" />
                </div>
                <div class="space-y-1.5">
                  <Label>Máx. de jogadores</Label>
                  <Input v-model.number="form.maxPlayers" type="number" min="0" />
                </div>
                <div class="space-y-1.5">
                  <Label>Tipo de inscrição</Label>
                  <select v-model="form.registrationType" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                    <option value="auto">Automática</option>
                    <option value="manual">Manual</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label>Tipo de ranking</Label>
                  <select v-model="form.rankingType" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                    <option value="players">Jogadores individuais</option>
                    <option value="clans">Clãs</option>
                  </select>
                </div>
              </div>
              <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
                Permitir inscrição tardia
                <Switch v-model:checked="form.allowLateRegistration" />
              </label>
              <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
                Adicionar bot no ranking
                <Switch :checked="form.botEnabled" @update:checked="requestBot" />
              </label>
            </TabsContent>

            <TabsContent value="pontuacao" class="space-y-3 pt-3">
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-1.5">
                  <Label>Evento de pontuação</Label>
                  <select v-model="form.scoreEvent" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                    <option value="bet">Aposta</option>
                    <option value="deposit">Depósito</option>
                    <option value="win">Ganho</option>
                    <option value="login">Login</option>
                    <option value="minigame_play">Mini-game</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label>Modelo de pontuação</Label>
                  <select
                    :value="form.scoreFormulaPreset?.presetId"
                    class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    @change="form.scoreFormulaPreset = { ...(form.scoreFormulaPreset ?? { modifiers: { capMax: null, round: false }, showRules: true }), presetId: ($event.target as HTMLSelectElement).value }"
                  >
                    <option v-for="preset in PRESETS" :key="preset.value" :value="preset.value">{{ preset.label }}</option>
                  </select>
                </div>
                <div class="space-y-1.5">
                  <Label>1 ponto a cada R$</Label>
                  <Input
                    type="number"
                    min="1"
                    :model-value="form.scoreFormulaPreset?.params?.perPoint ?? 10"
                    @update:model-value="(value) => {
                      if (!form.scoreFormulaPreset) return;
                      form.scoreFormulaPreset = { ...form.scoreFormulaPreset, params: { ...form.scoreFormulaPreset.params, perPoint: Number(value) || 1 } };
                    }"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Acumular</Label>
                  <select v-model="form.scoreAggregation" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                    <option value="sum">Somar</option>
                    <option value="last">Último</option>
                    <option value="max">Maior</option>
                  </select>
                </div>
              </div>

              <div class="rounded-md border border-border bg-muted/20 p-2 text-xs text-muted-foreground">
                {{ ruleSummary }}
              </div>

              <div class="space-y-1.5">
                <Label>Regras mostradas ao jogador</Label>
                <Textarea
                  :model-value="form.scoreRulesText ?? ''"
                  rows="2"
                  :placeholder="ruleSummary"
                  @update:model-value="(value) => (form.scoreRulesText = String(value))"
                />
              </div>

              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <Label>Prêmios por posição</Label>
                  <Button variant="outline" size="sm" @click="addPrize">
                    <Plus class="mr-1 h-3.5 w-3.5" /> Faixa
                  </Button>
                </div>
                <div class="rounded-md border border-border bg-muted/10 p-2 text-xs text-muted-foreground">
                  {{ prizeSummary || "Nenhuma faixa configurada." }}
                </div>
                <div v-for="(place, index) in form.prizePlaces" :key="index" class="flex items-end gap-2">
                  <div class="space-y-1">
                    <Label class="text-xs">De</Label>
                    <Input
                      type="number"
                      min="1"
                      class="h-8 w-20"
                      :model-value="place.from"
                      @update:model-value="(value) => updatePrize(index, { from: Number(value) || 1 })"
                    />
                  </div>
                  <div class="space-y-1">
                    <Label class="text-xs">Até</Label>
                    <Input
                      type="number"
                      min="1"
                      class="h-8 w-20"
                      :model-value="place.to"
                      @update:model-value="(value) => updatePrize(index, { to: Number(value) || 1 })"
                    />
                  </div>
                  <div class="space-y-1">
                    <Label class="text-xs">Pontos</Label>
                    <Input
                      type="number"
                      min="0"
                      class="h-8 w-24"
                      :model-value="place.points"
                      @update:model-value="(value) => updatePrize(index, { points: Number(value) || 0 })"
                    />
                  </div>
                  <div class="space-y-1">
                    <Label class="text-xs">XP</Label>
                    <Input
                      type="number"
                      min="0"
                      class="h-8 w-20"
                      :model-value="place.xp"
                      @update:model-value="(value) => updatePrize(index, { xp: Number(value) || 0 })"
                    />
                  </div>
                  <Button variant="ghost" size="icon" class="text-destructive" @click="removePrize(index)">
                    <Trash2 class="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="segmentacao" class="space-y-3 pt-3">
              <div class="space-y-1.5">
                <Label>Níveis que podem ver</Label>
                <LevelScopeSelect
                  :model-value="form.visibilityLevels ?? []"
                  :levels="state.levels as never"
                  @update:model-value="(value) => (form.visibilityLevels = value)"
                />
              </div>
              <div class="space-y-1.5">
                <Label>Níveis que podem participar</Label>
                <LevelScopeSelect
                  :model-value="form.participationLevels ?? []"
                  :levels="state.levels as never"
                  @update:model-value="(value) => (form.participationLevels = value)"
                />
              </div>
              <div class="space-y-1.5">
                <Label>Tags (visibilidade)</Label>
                <TagScopeSelect
                  :model-value="form.visibilityTagIds ?? []"
                  :project-id="filterId as string"
                  :tags="state.availableTags"
                  @update:model-value="(value) => (form.visibilityTagIds = value)"
                />
              </div>
              <div class="space-y-1.5">
                <Label>Tags (participação)</Label>
                <TagScopeSelect
                  :model-value="form.participationTagIds ?? []"
                  :project-id="filterId as string"
                  :tags="state.availableTags"
                  @update:model-value="(value) => (form.participationTagIds = value)"
                />
              </div>
            </TabsContent>

            <TabsContent value="status" class="space-y-3 pt-3">
              <div class="space-y-1.5">
                <Label>Status</Label>
                <select v-model="form.status" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                  <option value="draft">Salvar como rascunho</option>
                  <option value="scheduled">Agendado</option>
                  <option value="active">Ativo</option>
                </select>
              </div>
              <p class="text-xs text-muted-foreground">Rascunhos não aparecem para os jogadores e não pontuam.</p>
            </TabsContent>
          </Tabs>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="formOpen = false">Cancelar</Button>
          <Button data-test="save-tournament" :disabled="saving" @click="save">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="rankingOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Ranking — {{ rankingTarget?.name }}</DialogTitle>
          <DialogDescription>Posição, pontos, eventos e prêmio.</DialogDescription>
        </DialogHeader>

        <div v-if="rankingLoading" class="py-6 text-center text-sm text-muted-foreground">Carregando...</div>
        <div v-else-if="!ranking.length" class="py-6 text-center text-sm text-muted-foreground">
          Nenhum jogador pontuou ainda.
        </div>
        <div v-else class="overflow-x-auto rounded-md border border-border">
          <table class="w-full text-sm">
            <thead class="bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th class="px-3 py-2 text-left">Pos.</th>
                <th class="px-3 py-2 text-left">Jogador</th>
                <th class="px-3 py-2 text-right">Pontos</th>
                <th class="px-3 py-2 text-right">Eventos</th>
                <th class="px-3 py-2 text-left">Prêmio</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in ranking" :key="row.leadId" class="border-t border-border">
                <td class="px-3 py-2">{{ row.position }}º</td>
                <td class="px-3 py-2">
                  <p class="font-medium">{{ row.name }}</p>
                  <p class="text-xs text-muted-foreground">{{ row.email }}</p>
                </td>
                <td class="px-3 py-2 text-right">{{ new Intl.NumberFormat("pt-BR").format(row.points) }}</td>
                <td class="px-3 py-2 text-right">{{ row.events }}</td>
                <td class="px-3 py-2 text-xs text-amber-400">{{ row.prize || "—" }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>

    <ConfirmAction
      :open="botConfirmOpen"
      title="Adicionar bot ao ranking"
      description="Isso adiciona um jogador fictício ao ranking e ele pode terminar em primeiro."
      confirm-label="Adicionar bot"
      @update:open="(value) => !value && (botConfirmOpen = false)"
      @confirm="() => { form.botEnabled = true; botConfirmOpen = false; }"
    />

    <ConfirmAction
      :open="Boolean(closeTarget)"
      title="Encerrar torneio"
      description="O ranking será congelado e os prêmios distribuídos. Não pode ser desfeito."
      confirm-label="Encerrar"
      :busy="closing"
      @update:open="(value) => !value && (closeTarget = null)"
      @confirm="close"
    />

    <ConfirmAction
      :open="Boolean(removeTarget)"
      title="Excluir torneio"
      description="O ranking e os prêmios deste torneio serão perdidos."
      confirm-label="Excluir"
      variant="destructive"
      :busy="removing"
      @update:open="(value) => !value && (removeTarget = null)"
      @confirm="remove"
    />
  </div>
</template>
