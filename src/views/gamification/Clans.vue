<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Plus, Settings2, Shield, Trash2, Users } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  clans as clansService,
  type Clan,
  type ClanMember,
  type ClanSettings,
  type ClansResponse,
} from "@/services/gamification/clans";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";
import { cn } from "@/lib/utils";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const ICONS = ["🛡️", "⚔️", "🐉", "🦁", "🐺", "🦅", "👑", "🔥", "⚡", "💀", "🏰", "🌑"];

const loading = ref(true);
const error = ref("");
const state = ref<ClansResponse>({
  clans: [],
  settings: { maxClans: 20, cooldownDays: 7, revokeOnLeave: true, ratingWindowDays: 30, penaltyPointsOnSkip: 5 },
  memberCounts: {},
  ratings: {},
  levels: [],
  availableTags: [],
});

const formOpen = ref(false);
const editing = ref<Clan | null>(null);
const form = ref<Partial<Clan>>({});
const formError = ref("");
const saving = ref(false);

const settingsOpen = ref(false);
const settings = ref<ClanSettings>({ ...state.value.settings });
const savingSettings = ref(false);

const membersOpen = ref(false);
const membersClan = ref<Clan | null>(null);
const members = ref<ClanMember[]>([]);
const memberSearch = ref("");
const memberResults = ref<Array<{ id: number; name: string; email: string }>>([]);

const hasWorkspace = computed(() => Boolean(filterId.value));
const sorted = computed(() =>
  [...state.value.clans].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
);

function entryLabel(clan: Clan) {
  return clan.entryFeeType === "points" ? `Entrada: ${clan.entryFeeAmount} pts` : "Entrada gratuita";
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    state.value = await clansService.index(filterId.value as string);
    settings.value = { ...state.value.settings };
  } catch {
    error.value = "Não foi possível carregar os clãs.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  formError.value = "";
  form.value = {
    name: "",
    description: "",
    icon: "🛡️",
    image: null,
    status: "draft",
    entryFeeType: "free",
    entryFeeAmount: 0,
    capacity: 30,
    sortOrder: 0,
    visibilityLevels: [],
    joinLevels: [],
    visibilityTagIds: [],
    joinTagIds: [],
  };
  formOpen.value = true;
}

function openEdit(clan: Clan) {
  editing.value = clan;
  formError.value = "";
  form.value = JSON.parse(JSON.stringify(clan));
  formOpen.value = true;
}

async function save() {
  if (!form.value.name?.trim()) {
    formError.value = "Informe o nome do clã.";
    return;
  }
  if (form.value.entryFeeType === "points" && (form.value.entryFeeAmount ?? 0) < 1) {
    formError.value = "Informe o valor da entrada em pontos.";
    return;
  }
  if (editing.value) {
    const members = state.value.memberCounts[editing.value.id] ?? 0;
    if ((form.value.capacity ?? 0) < members) {
      formError.value = `A capacidade não pode ser menor que os ${members} membros atuais.`;
      return;
    }
  }

  if (!filterId.value) return;
  saving.value = true;
  try {
    if (editing.value) {
      await clansService.update(filterId.value as string, editing.value.id, form.value);
      toast.success("Clã atualizado");
    } else {
      await clansService.store(filterId.value as string, form.value);
      toast.success("Clã criado");
    }
    formOpen.value = false;
    await load();
  } catch {
    toast.error("Não foi possível salvar o clã.");
  } finally {
    saving.value = false;
  }
}

async function duplicate(clan: Clan) {
  if (!filterId.value) return;
  await clansService.duplicate(clan.id, filterId.value as string);
  toast.success("Clã duplicado");
  await load();
}

function openSettings() {
  settings.value = { ...state.value.settings };
  settingsOpen.value = true;
}

async function saveSettings() {
  if (!filterId.value) return;
  savingSettings.value = true;
  try {
    await clansService.saveSettings(filterId.value as string, settings.value);
    state.value = { ...state.value, settings: { ...settings.value } };
    settingsOpen.value = false;
    toast.success("Configurações salvas");
  } catch {
    toast.error("Não foi possível salvar as configurações.");
  } finally {
    savingSettings.value = false;
  }
}

async function openMembers(clan: Clan) {
  membersClan.value = clan;
  membersOpen.value = true;
  members.value = [];
  memberResults.value = [];
  memberSearch.value = "";
  try {
    const response = await clansService.members(clan.id, filterId.value as string, { page: 1 });
    members.value = response.data;
  } catch {
    toast.error("Não foi possível carregar os membros.");
  }
}

async function searchLeads() {
  if (!filterId.value || memberSearch.value.trim().length < 2) return;
  memberResults.value = await clansService.searchLeads(filterId.value as string, memberSearch.value);
}

async function addMember(leadId: number) {
  if (!membersClan.value || !filterId.value) return;
  await clansService.addMember(membersClan.value.id, filterId.value as string, leadId);
  toast.success("Membro adicionado");
  await openMembers(membersClan.value);
}

async function removeMember(member: ClanMember) {
  if (!membersClan.value || !filterId.value) return;
  await clansService.removeMember(membersClan.value.id, filterId.value as string, member.leadId);
  toast.success("Membro removido");
  await openMembers(membersClan.value);
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  formOpen.value = false;
  settingsOpen.value = false;
  membersOpen.value = false;
  editing.value = null;
  membersClan.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Clãs">
      <template #actions>
        <Button variant="outline" :disabled="!canManage" data-test="clan-settings" @click="openSettings">
          <Settings2 class="mr-2 h-4 w-4" /> Configurações
        </Button>
        <Button :disabled="!canManage" data-test="new-clan" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" /> Novo Clã
        </Button>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="4" height="h-28" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div v-else-if="!sorted.length" class="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
      Nenhum clã criado.
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="clan in sorted"
        :key="clan.id"
        class="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-card p-4"
      >
        <span class="flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted text-2xl">
          <img v-if="clan.image" :src="clan.image" alt="" class="h-full w-full rounded-full object-cover" />
          <template v-else>{{ clan.icon }}</template>
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <h3 class="truncate font-semibold">{{ clan.name }}</h3>
            <StatusBadge :status="clan.status" />
            <span
              v-if="(state.memberCounts[clan.id] ?? 0) >= clan.capacity"
              class="rounded bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-400"
            >
              Lotado
            </span>
          </div>
          <p class="line-clamp-1 text-xs text-muted-foreground">{{ clan.description }}</p>
          <div class="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span class="flex items-center gap-1"><Users class="h-3.5 w-3.5" /> {{ state.memberCounts[clan.id] ?? 0 }} / {{ clan.capacity }} membros</span>
            <span>{{ entryLabel(clan) }}</span>
            <span class="flex items-center gap-1"><Shield class="h-3.5 w-3.5" /> Rating: {{ state.ratings[clan.id]?.rating ?? 0 }}</span>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <Button variant="outline" size="sm" @click="openMembers(clan)">
            <Users class="mr-1 h-3.5 w-3.5" /> Membros
          </Button>
          <Button variant="outline" size="sm" data-test="edit-clan" :disabled="!canManage" @click="openEdit(clan)">Editar</Button>
          <Button variant="outline" size="sm" :disabled="!canManage" @click="duplicate(clan)">Duplicar</Button>
        </div>
      </div>
    </div>

    <Dialog v-model:open="formOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{{ editing ? "Editar Clã" : "Novo Clã" }}</DialogTitle>
          <DialogDescription>Rascunhos e arquivados não aparecem para os jogadores.</DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-2">
          <p v-if="formError" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
            {{ formError }}
          </p>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label for="clan-name">Nome</Label>
              <Input id="clan-name" v-model="form.name" data-test="clan-name" placeholder="Ex: Os Parças do Ney" />
            </div>
            <div class="space-y-1.5">
              <Label for="clan-status">Status</Label>
              <select
                id="clan-status"
                v-model="form.status"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="draft">Rascunho</option>
                <option value="active">Ativo</option>
                <option value="archived">Arquivado</option>
              </select>
            </div>
          </div>

          <div class="space-y-1.5">
            <Label for="clan-description">Descrição</Label>
            <Textarea id="clan-description" v-model="form.description" rows="2" />
          </div>

          <div class="space-y-1.5">
            <Label>Ícone</Label>
            <EmojiPicker :model-value="form.icon ?? '🛡️'" :presets="ICONS" @update:model-value="(value) => (form.icon = value)" />
          </div>

          <div class="space-y-1.5">
            <Label>Imagem</Label>
            <ImageUploadField :model-value="form.image ?? null" hint="Avatar do clã exibido no widget." @update:model-value="(value) => (form.image = value)" />
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="space-y-1.5">
              <Label for="clan-fee">Taxa de entrada</Label>
              <select
                id="clan-fee"
                v-model="form.entryFeeType"
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              >
                <option value="free">Entrada gratuita</option>
                <option value="points">Pontos</option>
              </select>
            </div>
            <div v-if="form.entryFeeType === 'points'" class="space-y-1.5">
              <Label for="clan-fee-amount">Valor (pts)</Label>
              <Input id="clan-fee-amount" v-model.number="form.entryFeeAmount" type="number" min="1" />
            </div>
            <div class="space-y-1.5">
              <Label for="clan-capacity">Capacidade</Label>
              <Input id="clan-capacity" v-model.number="form.capacity" type="number" min="1" max="1000" />
            </div>
            <div class="space-y-1.5">
              <Label for="clan-order">Ordem</Label>
              <Input id="clan-order" v-model.number="form.sortOrder" type="number" />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Níveis que podem ver</Label>
              <LevelScopeSelect
                :model-value="form.visibilityLevels ?? []"
                :levels="state.levels as never"
                @update:model-value="(value) => (form.visibilityLevels = value)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Níveis que podem entrar</Label>
              <LevelScopeSelect
                :model-value="form.joinLevels ?? []"
                :levels="state.levels as never"
                @update:model-value="(value) => (form.joinLevels = value)"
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
              <Label>Tags (entrada)</Label>
              <TagScopeSelect
                :model-value="form.joinTagIds ?? []"
                :project-id="filterId as string"
                :tags="state.availableTags"
                @update:model-value="(value) => (form.joinTagIds = value)"
              />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="formOpen = false">Cancelar</Button>
          <Button data-test="save-clan" :disabled="saving" @click="save">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="settingsOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Configurações de clãs</DialogTitle>
          <DialogDescription>Regras globais aplicadas a todos os clãs do projeto.</DialogDescription>
        </DialogHeader>

        <div class="grid gap-3 py-2 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Máximo de clãs</Label>
            <Input v-model.number="settings.maxClans" type="number" min="1" max="100" />
          </div>
          <div class="space-y-1.5">
            <Label>Cooldown para trocar (dias)</Label>
            <Input v-model.number="settings.cooldownDays" type="number" min="0" max="365" />
          </div>
          <div class="space-y-1.5">
            <Label>Janela de rating (dias)</Label>
            <Input v-model.number="settings.ratingWindowDays" type="number" min="1" max="365" />
          </div>
          <div class="space-y-1.5">
            <Label>Penalidade por não participar (pts)</Label>
            <Input v-model.number="settings.penaltyPointsOnSkip" type="number" min="0" />
          </div>
          <label class="col-span-2 flex items-center justify-between rounded-md border border-border p-3 text-sm">
            Revogar conquistas ao sair do clã
            <Switch v-model:checked="settings.revokeOnLeave" />
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="settingsOpen = false">Fechar</Button>
          <Button data-test="save-clan-settings" :disabled="savingSettings" @click="saveSettings">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="membersOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Membros — {{ membersClan?.name }}</DialogTitle>
          <DialogDescription>
            {{ members.length }} de {{ membersClan?.capacity }} membros.
          </DialogDescription>
        </DialogHeader>

        <div class="space-y-3 py-2">
          <div class="flex gap-2">
            <Input v-model="memberSearch" placeholder="Buscar lead por nome ou email" @input="searchLeads" />
          </div>

          <div v-if="memberResults.length" class="rounded-md border border-border p-2">
            <button
              v-for="lead in memberResults"
              :key="lead.id"
              type="button"
              class="flex w-full items-center justify-between rounded px-2 py-1 text-left text-sm hover:bg-accent"
              @click="addMember(lead.id)"
            >
              <span>{{ lead.name }} <span class="text-muted-foreground">{{ lead.email }}</span></span>
              <span class="text-xs text-primary">Adicionar</span>
            </button>
          </div>

          <div v-if="!members.length" class="py-4 text-center text-sm text-muted-foreground">
            Nenhum membro neste clã.
          </div>

          <div v-for="member in members" :key="member.leadId" class="flex items-center gap-2 rounded-md border border-border p-2">
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">{{ member.name }}</p>
              <p class="truncate text-xs text-muted-foreground">{{ member.email }}</p>
            </div>
            <span class="text-xs text-muted-foreground">Nível {{ member.level }} · {{ member.points }} pts</span>
            <Button variant="ghost" size="icon" class="text-destructive" @click="removeMember(member)">
              <Trash2 class="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  </div>
</template>
