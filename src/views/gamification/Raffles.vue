<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Copy, Dices, Eye, Pencil, Play, Plus, Ticket, Trash2, Trophy, Users } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ConfirmAction from "@/components/gamification/shared/ConfirmAction.vue";
import ImageUploadField from "@/components/gamification/shared/ImageUploadField.vue";
import LevelScopeSelect from "@/components/gamification/shared/LevelScopeSelect.vue";
import TagScopeSelect from "@/components/gamification/shared/TagScopeSelect.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  emptyRaffle,
  RAFFLE_METHOD,
  RAFFLE_STATUS,
  raffles as rafflesService,
  type Raffle,
  type RafflesResponse,
} from "@/services/gamification/raffles";
import { fromLocalInput, toLocalInput } from "@/lib/localDateTime";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const ICONS = ["🎟️", "🎁", "📱", "💰", "🏆", "🚗", "✈️", "💎"];

const loading = ref(true);
const error = ref("");
const state = ref<RafflesResponse>({ raffles: [], levels: [], availableTags: [] });

const formOpen = ref(false);
const editing = ref<Raffle | null>(null);
const form = ref<Partial<Raffle>>(emptyRaffle());
const formError = ref("");
const saving = ref(false);

const drawTarget = ref<Raffle | null>(null);
const drawing = ref(false);
const removeTarget = ref<Raffle | null>(null);
const removing = ref(false);
const cancelTarget = ref<Raffle | null>(null);
const cancelReason = ref("");
const cancelling = ref(false);
const viewTarget = ref<Raffle | null>(null);

const hasWorkspace = computed(() => Boolean(filterId.value));

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("pt-BR");
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function progress(record: Raffle) {
  if (!record.totalTickets) return 0;
  return Math.min(100, Math.round((record.ticketsSold / record.totalTickets) * 100));
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    state.value = await rafflesService.index(filterId.value as string);
  } catch {
    error.value = "Não foi possível carregar as rifas.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  formError.value = "";
  form.value = emptyRaffle();
  formOpen.value = true;
}

function openEdit(record: Raffle) {
  editing.value = record;
  formError.value = "";
  form.value = JSON.parse(JSON.stringify(record));
  formOpen.value = true;
}

function onDate(field: "endsAt" | "drawAt", value: string) {
  form.value[field] = fromLocalInput(value) ?? "";
}

function dateValue(value?: string | null) {
  return toLocalInput(value);
}

async function save() {
  if (!form.value.name?.trim()) {
    formError.value = "Informe o nome da rifa.";
    return;
  }
  if (!form.value.prizeName?.trim()) {
    formError.value = "Informe o nome do prêmio.";
    return;
  }
  if (editing.value && editing.value.ticketsSold > 0) {
    if (form.value.ticketPrice !== editing.value.ticketPrice) {
      formError.value = "Já existem bilhetes vendidos: o preço não pode ser alterado.";
      return;
    }
    if (form.value.totalTickets !== editing.value.totalTickets) {
      formError.value = "Já existem bilhetes vendidos: o total de bilhetes não pode ser alterado.";
      return;
    }
  }
  if ((form.value.maxTicketsPerUser ?? 0) > (form.value.totalTickets ?? 0)) {
    formError.value = "O máximo por usuário não pode passar do total de bilhetes.";
    return;
  }
  if (form.value.drawAt && form.value.endsAt && new Date(form.value.drawAt) < new Date(form.value.endsAt)) {
    formError.value = "O sorteio precisa acontecer depois do encerramento.";
    return;
  }

  if (!filterId.value) return;
  saving.value = true;
  try {
    if (editing.value) {
      await rafflesService.update(filterId.value as string, editing.value.id, form.value);
      toast.success("Rifa atualizada");
    } else {
      await rafflesService.store(filterId.value as string, form.value);
      toast.success("Rifa criada");
    }
    formOpen.value = false;
    await load();
  } catch {
    toast.error("Não foi possível salvar a rifa.");
  } finally {
    saving.value = false;
  }
}

async function draw() {
  if (!drawTarget.value || !filterId.value) return;
  drawing.value = true;
  try {
    await rafflesService.draw(drawTarget.value.id, filterId.value as string);
    toast.success("Rifa sorteada");
    drawTarget.value = null;
    await load();
  } catch {
    toast.error("Não foi possível sortear a rifa.");
  } finally {
    drawing.value = false;
  }
}

async function pause(record: Raffle) {
  if (!filterId.value) return;
  await rafflesService.setStatus(record.id, filterId.value as string, record.status === "active" ? "paused" : "active");
  await load();
}

function openCancel(record: Raffle) {
  cancelTarget.value = record;
  cancelReason.value = "";
}

async function cancel() {
  if (!cancelTarget.value || !filterId.value) return;
  if (cancelReason.value.trim().length < 3) {
    toast.error("Informe o motivo do cancelamento.");
    return;
  }
  cancelling.value = true;
  try {
    await rafflesService.setStatus(cancelTarget.value.id, filterId.value as string, "cancelled", cancelReason.value);
    toast.success("Rifa cancelada e pontos devolvidos");
    cancelTarget.value = null;
    await load();
  } catch {
    toast.error("Não foi possível cancelar a rifa.");
  } finally {
    cancelling.value = false;
  }
}

async function duplicate(record: Raffle) {
  if (!filterId.value) return;
  await rafflesService.duplicate(record.id, filterId.value as string);
  toast.success("Rifa duplicada");
  await load();
}

async function remove() {
  if (!removeTarget.value || !filterId.value) return;
  removing.value = true;
  try {
    await rafflesService.destroy(removeTarget.value.id, filterId.value as string);
    toast.success("Rifa excluída");
    removeTarget.value = null;
    await load();
  } catch {
    toast.error("Só é possível excluir rifas em rascunho.");
  } finally {
    removing.value = false;
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  formOpen.value = false;
  editing.value = null;
  viewTarget.value = null;
  cancelTarget.value = null;
  removeTarget.value = null;
  drawTarget.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Rifas">
      <template #actions>
        <Button :disabled="!canManage" data-test="new-raffle" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" /> Nova Rifa
        </Button>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="4" height="h-60" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div v-else-if="!state.raffles.length" class="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
      Nenhuma rifa criada.
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <div v-for="record in state.raffles" :key="record.id" class="flex flex-col overflow-hidden rounded-xl border border-border bg-card">
        <div v-if="record.image" class="h-24 w-full bg-muted">
          <img :src="record.image" alt="" class="h-full w-full object-cover" />
        </div>

        <div class="flex flex-1 flex-col gap-2 p-4">
          <div class="flex items-start gap-2">
            <span class="text-xl">{{ record.icon }}</span>
            <div class="min-w-0 flex-1">
              <h3 class="truncate text-sm font-semibold">{{ record.name }}</h3>
              <span class="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                {{ RAFFLE_STATUS[record.status] }}
              </span>
            </div>
          </div>

          <p class="line-clamp-2 text-xs text-muted-foreground">{{ record.description }}</p>

          <div class="space-y-1 text-xs">
            <p class="flex items-center gap-1"><Trophy class="h-3.5 w-3.5 text-amber-400" /> Prêmio: {{ record.prizeName }}</p>
            <p class="flex items-center gap-1"><Ticket class="h-3.5 w-3.5" /> Preço: {{ formatNumber(record.ticketPrice) }} pts</p>
            <p class="flex items-center gap-1"><Users class="h-3.5 w-3.5" /> Vendidos: {{ record.ticketsSold }}/{{ record.totalTickets }}</p>
          </div>

          <div class="h-1.5 w-full rounded-full bg-muted">
            <div class="h-full rounded-full bg-fuchsia-500" :style="{ width: `${progress(record)}%` }" />
          </div>

          <p class="text-[11px] text-muted-foreground">Encerra: {{ formatDate(record.endsAt) }}</p>
          <p class="flex items-center gap-1 text-[11px] text-muted-foreground">
            <Dices class="h-3.5 w-3.5" /> {{ RAFFLE_METHOD[record.drawMethod] }}
          </p>

          <div class="mt-auto flex flex-wrap items-center gap-1 border-t border-border pt-2">
            <Button variant="ghost" size="icon" class="h-8 w-8" @click="viewTarget = record">
              <Eye class="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" class="h-8 w-8" :disabled="!canManage" @click="duplicate(record)">
              <Copy class="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" class="h-8 w-8" data-test="edit-raffle" :disabled="!canManage" @click="openEdit(record)">
              <Pencil class="h-4 w-4" />
            </Button>
            <Button
              v-if="record.status === 'active' && record.ticketsSold > 0"
              variant="outline"
              size="sm"
              class="ml-auto"
              data-test="draw-raffle"
              :disabled="!canManage"
              @click="drawTarget = record"
            >
              <Play class="mr-1 h-3.5 w-3.5" /> Sortear
            </Button>
          </div>

          <div class="flex flex-wrap gap-1">
            <Button variant="outline" size="sm" class="h-7 text-[11px]" :disabled="!canManage" @click="pause(record)">
              {{ record.status === "active" ? "Pausar" : "Retomar" }}
            </Button>
            <Button
              v-if="['draft', 'active', 'paused'].includes(record.status)"
              variant="outline"
              size="sm"
              class="h-7 text-[11px] text-destructive"
              :disabled="!canManage"
              @click="openCancel(record)"
            >
              Cancelar
            </Button>
            <Button variant="ghost" size="sm" class="h-7 text-[11px] text-destructive" :disabled="!canManage" @click="removeTarget = record">
              <Trash2 class="mr-1 h-3.5 w-3.5" /> Excluir
            </Button>
          </div>
        </div>
      </div>
    </div>

    <Dialog v-model:open="formOpen">
      <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{{ editing ? "Editar Rifa" : "Nova Rifa" }}</DialogTitle>
          <DialogDescription>Rifas são pagas com os pontos do jogador.</DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-2">
          <p v-if="formError" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
            {{ formError }}
          </p>

          <div class="space-y-1.5">
            <Label>Nome</Label>
            <Input v-model="form.name" maxlength="128" placeholder="Mega Sorteio" />
          </div>
          <div class="space-y-1.5">
            <Label>Descrição</Label>
            <Textarea v-model="form.description" rows="2" maxlength="5000" />
          </div>

          <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
            Exclusiva de Fluxo
            <Switch v-model:checked="form.workflowOnly" />
          </label>

          <div class="grid gap-3 sm:grid-cols-[100px_1fr]">
            <div class="space-y-1.5">
              <Label>Ícone</Label>
              <select v-model="form.icon" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                <option v-for="icon in ICONS" :key="icon" :value="icon">{{ icon }}</option>
              </select>
            </div>
            <div class="space-y-1.5">
              <Label>Imagem da Rifa (Banner)</Label>
              <ImageUploadField
                :model-value="form.image ?? null"
                hint="📐 Recomendado: 800x240px (proporção 10:3)"
                @update:model-value="(value) => (form.image = value)"
              />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="space-y-1.5">
              <Label>Preço (pts)</Label>
              <Input
                v-model.number="form.ticketPrice"
                type="number"
                min="1"
                data-test="raffle-price"
                :disabled="Boolean(editing && editing.ticketsSold > 0)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Total</Label>
              <Input
                v-model.number="form.totalTickets"
                type="number"
                min="1"
                data-test="raffle-total"
                :disabled="Boolean(editing && editing.ticketsSold > 0)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Máx/Usuário</Label>
              <Input v-model.number="form.maxTicketsPerUser" type="number" min="1" />
            </div>
            <div class="space-y-1.5">
              <Label>Mín. Sortear</Label>
              <Input v-model.number="form.minTicketsToStart" type="number" min="1" />
            </div>
            <div class="space-y-1.5">
              <Label>Encerra</Label>
              <Input type="datetime-local" :model-value="dateValue(form.endsAt)" @update:model-value="(value) => onDate('endsAt', String(value))" />
            </div>
            <div class="space-y-1.5">
              <Label>Sorteio</Label>
              <Input type="datetime-local" :model-value="dateValue(form.drawAt)" @update:model-value="(value) => onDate('drawAt', String(value))" />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Método de Sorteio</Label>
              <select v-model="form.drawMethod" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                <option value="internal">Sorteio Interno</option>
                <option value="federal">Loteria Federal</option>
                <option value="manual">Manual</option>
              </select>
            </div>
            <div v-if="form.drawMethod === 'federal'" class="space-y-1.5">
              <Label>Número do concurso</Label>
              <Input
                :model-value="form.federalDrawNumber ?? ''"
                @update:model-value="(value) => (form.federalDrawNumber = String(value))"
              />
            </div>
          </div>
          <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
            Garantir ganhador
            <Switch v-model:checked="form.guaranteeWinner" />
          </label>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Visível para os níveis</Label>
              <LevelScopeSelect
                :model-value="form.visibilityLevels ?? []"
                :levels="state.levels as never"
                @update:model-value="(value) => (form.visibilityLevels = value)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Pode participar (níveis)</Label>
              <LevelScopeSelect
                :model-value="form.participationLevels ?? []"
                :levels="state.levels as never"
                @update:model-value="(value) => (form.participationLevels = value)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Visível para as tags</Label>
              <TagScopeSelect
                :model-value="form.visibilityTagIds ?? []"
                :project-id="filterId as string"
                :tags="state.availableTags"
                @update:model-value="(value) => (form.visibilityTagIds = value)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Pode participar (tags)</Label>
              <TagScopeSelect
                :model-value="form.participationTagIds ?? []"
                :project-id="filterId as string"
                :tags="state.availableTags"
                @update:model-value="(value) => (form.participationTagIds = value)"
              />
            </div>
          </div>

          <div class="space-y-1.5 border-t border-border pt-3">
            <Label>Nome do prêmio</Label>
            <Input v-model="form.prizeName" maxlength="256" placeholder="iPhone 15 Pro" />
            <div class="grid gap-3 sm:grid-cols-2">
              <div class="space-y-1.5">
                <Label>Tipo</Label>
                <select v-model="form.prizeType" class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm">
                  <option value="physical">Produto Físico</option>
                  <option value="pix">PIX</option>
                  <option value="bonus">Bônus</option>
                  <option value="real_balance">Saldo real</option>
                  <option value="coupon">Cupom</option>
                  <option value="other">Outro</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <Label>Valor (R$)</Label>
                <Input v-model.number="form.prizeValue" type="number" min="0" step="0.01" />
              </div>
            </div>
            <div class="space-y-1.5">
              <Label>Descrição do prêmio</Label>
              <Textarea v-model="form.prizeDescription" rows="2" maxlength="5000" />
            </div>
            <div class="space-y-1.5">
              <Label>Imagem do Prêmio</Label>
              <ImageUploadField
                :model-value="form.prizeImage ?? null"
                hint="📐 Recomendado: 200x200px (formato quadrado)"
                @update:model-value="(value) => (form.prizeImage = value)"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="formOpen = false">Cancelar</Button>
          <Button data-test="save-raffle" :disabled="saving" @click="save">
            {{ editing ? "Salvar" : "Criar Rifa" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="Boolean(viewTarget)" @update:open="(value) => !value && (viewTarget = null)">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ viewTarget?.icon }} {{ viewTarget?.name }}</DialogTitle>
          <DialogDescription>{{ viewTarget?.description }}</DialogDescription>
        </DialogHeader>
        <div class="space-y-1 text-sm">
          <p><span class="text-muted-foreground">Status:</span> {{ viewTarget ? RAFFLE_STATUS[viewTarget.status] : "" }}</p>
          <p><span class="text-muted-foreground">Vendidos:</span> {{ viewTarget?.ticketsSold }} / {{ viewTarget?.totalTickets }}</p>
          <p><span class="text-muted-foreground">Prêmio:</span> {{ viewTarget?.prizeName }}</p>
          <p v-if="viewTarget?.winner" class="text-emerald-400">
            Ganhador: {{ viewTarget.winner.name }} — bilhete {{ viewTarget.winner.ticketNumber }}
          </p>
          <p v-else class="text-muted-foreground">Ainda não sorteada.</p>
        </div>
      </DialogContent>
    </Dialog>

    <Dialog :open="Boolean(cancelTarget)" @update:open="(value) => !value && (cancelTarget = null)">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Cancelar rifa</DialogTitle>
          <DialogDescription>Todos os bilhetes serão devolvidos aos jogadores em pontos.</DialogDescription>
        </DialogHeader>
        <div class="space-y-1.5">
          <Label>Motivo</Label>
          <Textarea v-model="cancelReason" rows="2" placeholder="Explique o motivo do cancelamento" />
        </div>
        <DialogFooter>
          <Button variant="outline" @click="cancelTarget = null">Voltar</Button>
          <Button variant="destructive" :disabled="cancelling" @click="cancel">Cancelar rifa</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <ConfirmAction
      :open="Boolean(drawTarget)"
      title="Sortear rifa"
      description="O sorteio acontece agora e não pode ser desfeito."
      confirm-label="Sortear"
      :busy="drawing"
      @update:open="(value) => !value && (drawTarget = null)"
      @confirm="draw"
    />

    <ConfirmAction
      :open="Boolean(removeTarget)"
      title="Excluir rifa"
      description="Só rifas em rascunho podem ser excluídas."
      confirm-label="Excluir"
      variant="destructive"
      :busy="removing"
      @update:open="(value) => !value && (removeTarget = null)"
      @confirm="remove"
    />
  </div>
</template>
