<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { CalendarCheck, Clock, Pause, Play, Plus, RotateCcw, Trash2, Upload, Users } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ConfirmAction from "@/components/gamification/shared/ConfirmAction.vue";
import ColorField from "@/components/gamification/shared/ColorField.vue";
import LevelScopeSelect from "@/components/gamification/shared/LevelScopeSelect.vue";
import TagScopeSelect from "@/components/gamification/shared/TagScopeSelect.vue";
import StatusBadge from "@/components/gamification/shared/StatusBadge.vue";
import CheckinPreview from "@/components/gamification/checkin/CheckinPreview.vue";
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CHECKIN_THEMES,
  DAY_ICONS,
  checkin as checkinService,
  emptyCheckin,
  type Checkin,
  type CheckinDay,
  type CheckinResponse,
} from "@/services/gamification/checkin";
import { fromLocalInput, toLocalInput } from "@/lib/localDateTime";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const state = ref<CheckinResponse>({
  checkins: [],
  stats: {},
  levels: [],
  availableTags: [],
  widgetColors: { primary: "#f5c842", accent: "#fde68a" },
  schedule: {},
});

const formOpen = ref(false);
const editing = ref<Checkin | null>(null);
const form = ref<Partial<Checkin>>(emptyCheckin());
const formError = ref("");
const saving = ref(false);
const tab = ref("geral");

const removeTarget = ref<Checkin | null>(null);
const removing = ref(false);

const claimsOpen = ref(false);
const claimsTarget = ref<Checkin | null>(null);
const claims = ref<Array<{ leadId: number; leadName: string; day: number; claimedAt: string; rewards: string }>>([]);

const hasWorkspace = computed(() => Boolean(filterId.value));
const extraThemes = computed(() => Object.entries(CHECKIN_THEMES));

function statFor(id: number) {
  return state.value.stats[id] ?? { participants: 0, claimsToday: 0, totalClaims: 0 };
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    state.value = await checkinService.index(filterId.value as string);
  } catch {
    error.value = "Não foi possível carregar os check-ins.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  formError.value = "";
  form.value = emptyCheckin();
  tab.value = "geral";
  formOpen.value = true;
}

function openEdit(record: Checkin) {
  editing.value = record;
  formError.value = "";
  form.value = JSON.parse(JSON.stringify(record));
  tab.value = "geral";
  formOpen.value = true;
}

function addDay() {
  form.value.days = [
    ...(form.value.days ?? []),
    { label: "", icon: "coins", iconType: "svg" as const, image: "", highlight: false, rewards: { xp: 0, points: 10 } },
  ];
}

function removeDay(index: number) {
  if ((form.value.days ?? []).length <= 1) return;
  form.value.days = (form.value.days ?? []).filter((_, position) => position !== index);
}

function updateDay(index: number, patch: Partial<CheckinDay>) {
  form.value.days = (form.value.days ?? []).map((day, position) =>
    position === index ? { ...day, ...patch, rewards: { ...day.rewards, ...(patch.rewards ?? {}) } } : day,
  );
}

function applyTheme(name: string) {
  const theme = CHECKIN_THEMES[name];
  if (theme) form.value.theme = { ...theme };
}

function patchTheme(patch: Record<string, string | boolean>) {
  if (!form.value.theme) return;
  form.value.theme = { ...form.value.theme, ...patch };
}

async function save() {
  if (!form.value.name?.trim()) {
    formError.value = "Informe o nome interno do check-in.";
    tab.value = "geral";
    return;
  }
  if (!(form.value.days ?? []).length) {
    formError.value = "Adicione ao menos um dia.";
    tab.value = "dias";
    return;
  }

  if (!filterId.value) return;
  saving.value = true;
  try {
    if (editing.value) {
      await checkinService.update(filterId.value as string, editing.value.id, form.value);
      toast.success("Check-in atualizado");
    } else {
      await checkinService.store(filterId.value as string, form.value);
      toast.success("Check-in criado");
    }
    formOpen.value = false;
    await load();
  } catch {
    toast.error("Não foi possível salvar o check-in.");
  } finally {
    saving.value = false;
  }
}

async function toggleStatus(record: Checkin) {
  if (!filterId.value) return;
  const next = record.status === "active" ? "paused" : "active";
  try {
    await checkinService.setStatus(record.id, filterId.value as string, next);
    await load();
  } catch {
    toast.error("Não foi possível alterar o status.");
  }
}

async function duplicate(record: Checkin) {
  if (!filterId.value) return;
  await checkinService.duplicate(record.id, filterId.value as string);
  toast.success("Check-in duplicado");
  await load();
}

async function archive(record: Checkin) {
  if (!filterId.value) return;
  await checkinService.setStatus(record.id, filterId.value as string, "archived");
  toast.success("Check-in arquivado");
  await load();
}

async function remove() {
  if (!removeTarget.value || !filterId.value) return;
  removing.value = true;
  try {
    await checkinService.destroy(removeTarget.value.id, filterId.value as string);
    toast.success("Check-in excluído");
    removeTarget.value = null;
    await load();
  } catch {
    toast.error("Não foi possível excluir o check-in.");
  } finally {
    removing.value = false;
  }
}

async function openClaims(record: Checkin) {
  claimsTarget.value = record;
  claimsOpen.value = true;
  if (!filterId.value) return;
  try {
    const response = await checkinService.claims(record.id, filterId.value as string, { page: 1 });
    claims.value = response.data;
  } catch {
    claims.value = [];
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  formOpen.value = false;
  claimsOpen.value = false;
  editing.value = null;
  claimsTarget.value = null;
  removeTarget.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Check-in diário">
      <template #actions>
        <Button variant="outline" disabled>
          <Upload class="mr-2 h-4 w-4" /> Importar
        </Button>
        <Button variant="outline" disabled>
          <RotateCcw class="mr-2 h-4 w-4" /> Exportar
        </Button>
        <Button :disabled="!canManage" data-test="new-checkin" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" /> Novo check-in
        </Button>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="2" height="h-32" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div v-else-if="!state.checkins.length" class="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
      Nenhum check-in criado.
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="record in state.checkins"
        :key="record.id"
        class="rounded-xl border border-border bg-card p-4"
        :class="record.status === 'archived' && 'opacity-60'"
      >
        <div class="flex flex-wrap items-start gap-4">
          <span class="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
            <CalendarCheck class="h-6 w-6" />
          </span>

          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="font-semibold">{{ record.name }}</h3>
              <StatusBadge :status="record.status" />
              <span v-if="record.autoOpen" class="rounded border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                Abre sozinho
              </span>
            </div>
            <p class="text-xs text-muted-foreground">{{ record.description || "Sem descrição" }}</p>

            <div class="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span class="flex items-center gap-1"><CalendarCheck class="h-3.5 w-3.5" /> {{ record.days.length }} dias</span>
              <span class="flex items-center gap-1"><Users class="h-3.5 w-3.5" /> {{ formatNumber(statFor(record.id).participants) }} participantes</span>
              <span class="flex items-center gap-1">
                <Clock class="h-3.5 w-3.5" /> {{ formatNumber(statFor(record.id).claimsToday) }} resgates hoje ·
                {{ formatNumber(statFor(record.id).totalClaims) }} no total
              </span>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" data-test="pause-checkin" :disabled="!canManage" @click="toggleStatus(record)">
              <component :is="record.status === 'active' ? Pause : Play" class="mr-1 h-3.5 w-3.5" />
              {{ record.status === "active" ? "Pausar" : "Retomar" }}
            </Button>
            <Button variant="outline" size="sm" @click="openClaims(record)">Resgates</Button>
            <Button variant="outline" size="sm" :disabled="!canManage" @click="openEdit(record)">Editar</Button>
            <Button variant="outline" size="sm" :disabled="!canManage" @click="duplicate(record)">Duplicar</Button>
            <Button variant="outline" size="sm" :disabled="!canManage" @click="archive(record)">Arquivar</Button>
            <Button variant="outline" size="sm" class="text-destructive" :disabled="!canManage" @click="removeTarget = record">
              <Trash2 class="mr-1 h-3.5 w-3.5" /> Excluir
            </Button>
          </div>
        </div>
      </div>
    </div>

    <Dialog v-model:open="formOpen">
      <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>{{ editing ? "Editar check-in" : "Novo check-in" }}</DialogTitle>
          <DialogDescription>Só check-ins ativos aparecem para os jogadores.</DialogDescription>
        </DialogHeader>

        <div class="grid gap-4 lg:grid-cols-[1fr_320px]">
          <div class="space-y-3">
            <p v-if="formError" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
              {{ formError }}
            </p>

            <Tabs v-model="tab">
              <TabsList class="grid w-full grid-cols-5">
                <TabsTrigger value="geral">Geral</TabsTrigger>
                <TabsTrigger value="dias">Dias</TabsTrigger>
                <TabsTrigger value="publico">Público</TabsTrigger>
                <TabsTrigger value="exibicao">Exibição</TabsTrigger>
                <TabsTrigger value="aparencia">Aparência</TabsTrigger>
              </TabsList>

              <TabsContent value="geral" class="space-y-3 pt-3">
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label>Nome interno</Label>
                    <Input v-model="form.name" data-test="checkin-name" placeholder="Check-in diário" />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Status</Label>
                    <select v-model="form.status" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                      <option value="draft">Rascunho</option>
                      <option value="active">Ativo</option>
                      <option value="paused">Pausado</option>
                      <option value="archived">Arquivado</option>
                    </select>
                  </div>
                </div>

                <div class="space-y-1.5">
                  <Label>Título para o jogador</Label>
                  <Input v-model="form.title" placeholder="Check-in diário" />
                </div>

                <div class="space-y-1.5">
                  <Label>Descrição</Label>
                  <Textarea v-model="form.description" rows="2" />
                </div>

                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label>Se o jogador faltar um dia</Label>
                    <select v-model="form.missRule" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                      <option value="mark">Marca o dia perdido com X e segue</option>
                      <option value="reset">Reinicia o ciclo</option>
                    </select>
                  </div>
                  <div class="space-y-1.5">
                    <Label>Ao completar o último dia</Label>
                    <select v-model="form.onComplete" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                      <option value="restart">Recomeça no dia 1</option>
                      <option value="end">Encerra</option>
                    </select>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="dias" class="space-y-3 pt-3">
                <div class="flex items-center justify-between">
                  <p class="text-xs text-muted-foreground">
                    Cada item é um dia. Um dia em destaque ocupa dois espaços na grade.
                  </p>
                  <Button variant="outline" size="sm" data-test="add-day" @click="addDay">
                    <Plus class="mr-1 h-3.5 w-3.5" /> Adicionar dia
                  </Button>
                </div>

                <div
                  v-for="(day, index) in form.days"
                  :key="index"
                  class="space-y-2 rounded-lg border border-border p-3"
                >
                  <div class="flex items-center justify-between">
                    <p class="text-sm font-medium">Dia {{ index + 1 }}</p>
                    <div class="flex items-center gap-3">
                      <label class="flex items-center gap-1.5 text-xs">
                        Destaque
                        <Switch
                          :checked="day.highlight"
                          @update:checked="(value) => updateDay(index, { highlight: value })"
                        />
                      </label>
                      <Button
                        variant="ghost"
                        size="icon"
                        class="h-7 w-7 text-destructive"
                        :disabled="(form.days ?? []).length <= 1"
                        @click="removeDay(index)"
                      >
                        <Trash2 class="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div class="grid gap-3 sm:grid-cols-4">
                    <div class="space-y-1.5 sm:col-span-2">
                      <Label class="text-xs">Texto do item (opcional)</Label>
                      <Input
                        :model-value="day.label"
                        placeholder="Vazio mostra os prêmios do dia"
                        @update:model-value="(value) => updateDay(index, { label: String(value) })"
                      />
                    </div>
                    <div class="space-y-1.5">
                      <Label class="text-xs">Pontos</Label>
                      <Input
                        type="number"
                        min="0"
                        :model-value="day.rewards.points"
                        @update:model-value="(value) => updateDay(index, { rewards: { ...day.rewards, points: Number(value) || 0 } })"
                      />
                    </div>
                    <div class="space-y-1.5">
                      <Label class="text-xs">XP</Label>
                      <Input
                        type="number"
                        min="0"
                        :model-value="day.rewards.xp"
                        @update:model-value="(value) => updateDay(index, { rewards: { ...day.rewards, xp: Number(value) || 0 } })"
                      />
                    </div>
                  </div>

                  <div class="flex flex-wrap gap-1">
                    <button
                      v-for="icon in DAY_ICONS"
                      :key="icon"
                      type="button"
                      class="rounded border px-2 py-1 text-[11px]"
                      :class="day.icon === icon ? 'border-primary bg-primary/10' : 'border-border'"
                      @click="updateDay(index, { icon, iconType: 'svg' })"
                    >
                      {{ icon }}
                    </button>
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="publico" class="space-y-3 pt-3">
                <p class="text-xs text-muted-foreground">
                  Sem filtros, o check-in aparece para todos. Com várias tags, basta o jogador ter uma delas.
                </p>
                <div class="space-y-1.5">
                  <Label>Mostrar para os níveis</Label>
                  <LevelScopeSelect
                    :model-value="form.visibilityLevels ?? []"
                    :levels="state.levels as never"
                    @update:model-value="(value) => (form.visibilityLevels = value)"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Mostrar só para quem tem as tags</Label>
                  <TagScopeSelect
                    :model-value="form.visibilityTagIds ?? []"
                    :project-id="filterId as string"
                    :tags="state.availableTags"
                    placeholder="Sem filtro de tag"
                    @update:model-value="(value) => (form.visibilityTagIds = value)"
                  />
                </div>
                <div class="space-y-1.5">
                  <Label>Esconder de quem tem as tags</Label>
                  <TagScopeSelect
                    :model-value="form.excludedTagIds ?? []"
                    :project-id="filterId as string"
                    :tags="state.availableTags"
                    placeholder="Ninguém escondido"
                    @update:model-value="(value) => (form.excludedTagIds = value)"
                  />
                </div>
                <div class="grid gap-3 sm:grid-cols-3">
                  <div class="space-y-1.5">
                    <Label>Início</Label>
                    <Input
                      type="datetime-local"
                      :model-value="toLocalInput(form.startsAt)"
                      @update:model-value="(value) => (form.startsAt = fromLocalInput(String(value)))"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Término</Label>
                    <Input
                      type="datetime-local"
                      :model-value="toLocalInput(form.endsAt)"
                      @update:model-value="(value) => (form.endsAt = fromLocalInput(String(value)))"
                    />
                  </div>
                  <div class="space-y-1.5">
                    <Label>Prioridade</Label>
                    <Input v-model.number="form.priority" type="number" />
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="exibicao" class="space-y-3 pt-3">
                <div class="flex items-center justify-between rounded-md border border-border p-3">
                  <div>
                    <p class="text-sm font-medium">Abrir o modal sozinho</p>
                    <p class="text-xs text-muted-foreground">Quando o jogador entra no site e ainda não resgatou o dia.</p>
                  </div>
                  <Switch v-model:checked="form.autoOpen" />
                </div>
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="space-y-1.5">
                    <Label>Frequência</Label>
                    <select
                      v-model="form.autoOpenFrequency"
                      class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                    >
                      <option value="session">Uma vez por visita</option>
                      <option value="daily">Uma vez por dia</option>
                      <option value="always">A cada visita</option>
                    </select>
                  </div>
                  <div class="space-y-1.5">
                    <Label>Atraso (segundos)</Label>
                    <Input v-model.number="form.autoOpenDelay" type="number" min="0" max="60" />
                  </div>
                </div>
                <p class="text-xs text-muted-foreground">
                  O check-in também aparece como um botão no topo da Central de Recompensas, ao lado dos pontos.
                </p>
              </TabsContent>

              <TabsContent value="aparencia" class="space-y-3 pt-3">
                <div class="space-y-1.5">
                  <Label>Temas prontos</Label>
                  <div class="flex flex-wrap gap-2">
                    <Button
                      v-for="[name] in extraThemes"
                      :key="name"
                      variant="outline"
                      size="sm"
                      @click="applyTheme(name)"
                    >
                      {{ name }}
                    </Button>
                  </div>
                </div>

                <div class="grid gap-3 sm:grid-cols-2">
                  <div v-for="field in [
                    { key: 'cabinetColor', label: 'Fundo da moldura' },
                    { key: 'overlayColor', label: 'Fundo da tela' },
                    { key: 'cellColor', label: 'Fundo dos dias' },
                    { key: 'accentColor', label: 'Destaque e bordas' },
                    { key: 'todayColor', label: 'Dia de hoje' },
                    { key: 'claimedColor', label: 'Dia resgatado' },
                    { key: 'missedColor', label: 'Dia perdido' },
                    { key: 'titleColor', label: 'Título' },
                    { key: 'textColor', label: 'Textos' },
                    { key: 'buttonColorStart', label: 'Botão (início)' },
                    { key: 'buttonColorEnd', label: 'Botão (fim)' },
                    { key: 'buttonTextColor', label: 'Texto do botão' },
                  ]" :key="field.key" class="space-y-1">
                    <Label class="text-xs text-muted-foreground">{{ field.label }}</Label>
                    <ColorField
                      :model-value="(form.theme as any)?.[field.key]"
                      @update:model-value="(value) => patchTheme({ [field.key]: value })"
                    />
                  </div>
                </div>

                <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
                  Confete ao resgatar
                  <Switch
                    :checked="Boolean(form.theme?.confetti)"
                    @update:checked="(value) => patchTheme({ confetti: value })"
                  />
                </label>
              </TabsContent>
            </Tabs>
          </div>

          <div class="space-y-2">
            <Label class="text-xs text-muted-foreground">Pré-visualização</Label>
            <CheckinPreview :checkin="form" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="formOpen = false">Cancelar</Button>
          <Button data-test="save-checkin" :disabled="saving" @click="save">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="claimsOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Resgates — {{ claimsTarget?.name }}</DialogTitle>
          <DialogDescription>Histórico de resgates deste check-in.</DialogDescription>
        </DialogHeader>

        <div v-if="!claims.length" class="py-6 text-center text-sm text-muted-foreground">
          Nenhum resgate registrado.
        </div>
        <div v-for="claim in claims" :key="`${claim.leadId}-${claim.day}`" class="flex items-center justify-between rounded-md border border-border p-2 text-sm">
          <div>
            <p class="font-medium">{{ claim.leadName }}</p>
            <p class="text-xs text-muted-foreground">{{ claim.rewards }}</p>
          </div>
          <span class="text-xs text-muted-foreground">Dia {{ claim.day }} · {{ new Date(claim.claimedAt).toLocaleString("pt-BR") }}</span>
        </div>
      </DialogContent>
    </Dialog>

    <ConfirmAction
      :open="Boolean(removeTarget)"
      title="Excluir check-in"
      description="O histórico de resgates será mantido, mas o ciclo sai do ar."
      confirm-label="Excluir"
      variant="destructive"
      :busy="removing"
      @update:open="(value) => !value && (removeTarget = null)"
      @confirm="remove"
    />
  </div>
</template>
