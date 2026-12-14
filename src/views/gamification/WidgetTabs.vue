<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { ArrowDown, ArrowUp, Copy, LayoutGrid, Pencil, Plus, Sparkles, Trash2 } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ConfirmAction from "@/components/gamification/shared/ConfirmAction.vue";
import EmojiPicker from "@/components/gamification/shared/EmojiPicker.vue";
import ImageUploadField from "@/components/gamification/shared/ImageUploadField.vue";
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
  sanitizeHtml,
  TAB_ICON_PRESETS,
  tabs as tabsService,
  type WidgetTab,
} from "@/services/gamification/tabs";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const list = ref<WidgetTab[]>([]);

const formOpen = ref(false);
const editing = ref<WidgetTab | null>(null);
const form = ref<Partial<WidgetTab>>({});
const formError = ref("");
const saving = ref(false);
const mode = ref<"editor" | "html">("editor");
const aiOpen = ref(false);
const aiPrompt = ref("");
const generating = ref(false);

const removeTarget = ref<WidgetTab | null>(null);
const removing = ref(false);

const hasWorkspace = computed(() => Boolean(filterId.value));
const sorted = computed(() => [...list.value].sort((a, b) => a.sortOrder - b.sortOrder));
const sanitizedPreview = computed(() => sanitizeHtml(form.value.contentHtml ?? ""));

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    const response = await tabsService.index(filterId.value as string);
    list.value = response.tabs;
  } catch {
    error.value = "Não foi possível carregar as abas.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  formError.value = "";
  mode.value = "editor";
  form.value = {
    title: "",
    sortOrder: list.value.length,
    iconType: "emoji",
    iconEmoji: "📜",
    iconImage: null,
    contentHtml: "",
    active: true,
    featured: false,
  };
  formOpen.value = true;
}

function openEdit(tab: WidgetTab) {
  editing.value = tab;
  formError.value = "";
  mode.value = "editor";
  form.value = JSON.parse(JSON.stringify(tab));
  formOpen.value = true;
}

async function save() {
  if (!form.value.title?.trim()) {
    formError.value = "Informe o título da aba.";
    return;
  }
  if ((form.value.title ?? "").length > 20) {
    formError.value = "O título deve ter até 20 caracteres.";
    return;
  }
  if ((form.value.contentHtml ?? "").length > 100_000) {
    formError.value = "Conteúdo muito grande. Reduza o HTML.";
    return;
  }

  if (!filterId.value) return;
  saving.value = true;
  try {
    const payload = { ...form.value, contentHtml: sanitizeHtml(form.value.contentHtml ?? "") };
    if (editing.value) {
      await tabsService.update(filterId.value as string, editing.value.id, payload);
      toast.success("Aba atualizada");
    } else {
      await tabsService.store(filterId.value as string, payload);
      toast.success("Aba criada");
    }
    formOpen.value = false;
    await load();
  } catch {
    toast.error("Não foi possível salvar a aba.");
  } finally {
    saving.value = false;
  }
}

async function move(tab: WidgetTab, direction: -1 | 1) {
  const ordered = [...sorted.value];
  const index = ordered.findIndex((item) => item.id === tab.id);
  const target = index + direction;
  if (target < 0 || target >= ordered.length) return;

  [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
  const ids = ordered.map((item) => item.id);

  const previous = list.value;
  list.value = ordered.map((item, position) => ({ ...item, sortOrder: position }));

  try {
    await tabsService.reorder(filterId.value as string, ids);
  } catch {
    list.value = previous;
    toast.error("Não foi possível reordenar as abas.");
  }
}

async function duplicate(tab: WidgetTab) {
  if (!filterId.value) return;
  await tabsService.duplicate(tab.id, filterId.value as string);
  toast.success("Aba duplicada");
  await load();
}

async function remove() {
  if (!removeTarget.value || !filterId.value) return;
  removing.value = true;
  try {
    await tabsService.destroy(removeTarget.value.id, filterId.value as string);
    toast.success("Aba excluída");
    removeTarget.value = null;
    await load();
  } catch {
    toast.error("Não foi possível excluir a aba.");
  } finally {
    removing.value = false;
  }
}

async function generate() {
  if (!filterId.value || !aiPrompt.value.trim()) return;
  generating.value = true;
  try {
    const html = await tabsService.generate(
      filterId.value as string,
      form.value.title ?? "",
      aiPrompt.value,
    );
    form.value.contentHtml = html;
    aiOpen.value = false;
    toast.success("Conteúdo gerado");
  } catch {
    toast.error("Não foi possível gerar o conteúdo.");
  } finally {
    generating.value = false;
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  formOpen.value = false;
  aiOpen.value = false;
  removeTarget.value = null;
  editing.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Abas do Widget" description="Adicione abas personalizadas ao widget da gamificação.">
      <template #actions>
        <Button :disabled="!canManage" data-test="new-tab" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" /> Nova Aba
        </Button>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="3" height="h-24" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div
      v-else-if="!sorted.length"
      class="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border p-12 text-center"
    >
      <LayoutGrid class="h-8 w-8 text-muted-foreground" />
      <p class="text-sm text-muted-foreground">Nenhuma aba personalizada criada</p>
      <Button v-if="canManage" @click="openCreate">
        <Plus class="mr-2 h-4 w-4" /> Criar primeira aba
      </Button>
    </div>

    <div v-else class="space-y-3">
      <div v-for="tab in sorted" :key="tab.id" class="flex items-start gap-3 rounded-xl border border-border bg-card p-4">
        <span class="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted text-xl">
          <img v-if="tab.iconImage" :src="tab.iconImage" alt="" class="h-full w-full rounded-lg object-cover" />
          <template v-else>{{ tab.iconEmoji || "📜" }}</template>
        </span>

        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="font-semibold">{{ tab.title }}</h3>
            <span class="rounded border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
              {{ tab.active ? "Ativa" : "Inativa" }}
            </span>
            <span v-if="tab.featured" class="rounded border border-amber-500/40 px-2 py-0.5 text-[10px] text-amber-400">
              Em destaque
            </span>
          </div>
          <p class="line-clamp-2 text-xs text-muted-foreground">{{ sanitizeHtml(tab.contentHtml).replace(/<[^>]+>/g, " ").slice(0, 160) }}</p>
        </div>

        <div class="flex items-center gap-1">
          <Button variant="ghost" size="icon" class="h-8 w-8" :data-test="`move-up-${tab.id}`" :disabled="!canManage" @click="move(tab, -1)">
            <ArrowUp class="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" class="h-8 w-8" :data-test="`move-down-${tab.id}`" :disabled="!canManage" @click="move(tab, 1)">
            <ArrowDown class="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" class="h-8 w-8" :disabled="!canManage" @click="duplicate(tab)">
            <Copy class="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" class="h-8 w-8" :disabled="!canManage" @click="openEdit(tab)">
            <Pencil class="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" :disabled="!canManage" @click="removeTarget = tab">
            <Trash2 class="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>

    <Dialog v-model:open="formOpen">
      <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{{ editing ? "Editar Aba" : "Nova Aba" }}</DialogTitle>
          <DialogDescription>Essa aba aparecerá no widget da gamificação para os jogadores.</DialogDescription>
        </DialogHeader>

        <div class="space-y-4 py-2">
          <p v-if="formError" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
            {{ formError }}
          </p>

          <div class="grid gap-3 sm:grid-cols-[1fr_120px]">
            <div class="space-y-1.5">
              <Label>Título</Label>
              <Input v-model="form.title" maxlength="20" placeholder="Ex: Regras" data-test="tab-title" />
              <p class="text-right text-[11px] text-muted-foreground">{{ (form.title ?? "").length }}/20</p>
            </div>
            <div class="space-y-1.5">
              <Label>Ordem</Label>
              <Input v-model.number="form.sortOrder" type="number" />
            </div>
          </div>

          <div class="space-y-1.5">
            <Label>Ícone da aba</Label>
            <EmojiPicker
              :model-value="form.iconEmoji ?? '📜'"
              :presets="TAB_ICON_PRESETS"
              @update:model-value="(value) => {
                form.iconEmoji = value;
                form.iconType = 'emoji';
              }"
            />
          </div>

          <div class="space-y-1.5">
            <Label>Imagem do ícone (opcional)</Label>
            <ImageUploadField
              :model-value="form.iconImage ?? null"
              hint="Recomendado 64×64, fundo transparente."
              @update:model-value="(value) => {
                form.iconImage = value;
                form.iconType = value ? 'file' : 'emoji';
              }"
            />
          </div>

          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <Label>Conteúdo da página (HTML)</Label>
              <div class="flex items-center gap-2">
                <Button variant="outline" size="sm" :class="mode === 'editor' ? 'border-primary' : ''" @click="mode = 'editor'">
                  Editor
                </Button>
                <Button variant="outline" size="sm" :class="mode === 'html' ? 'border-primary' : ''" @click="mode = 'html'">
                  HTML
                </Button>
                <Button variant="outline" size="sm" @click="aiOpen = true">
                  <Sparkles class="mr-1 h-3.5 w-3.5" /> Gerar com IA
                </Button>
              </div>
            </div>

            <Textarea
              v-if="mode === 'html'"
              :model-value="form.contentHtml ?? ''"
              rows="10"
              class="font-mono text-xs"
              @update:model-value="(value) => (form.contentHtml = String(value))"
            />
            <Textarea
              v-else
              :model-value="form.contentHtml ?? ''"
              rows="10"
              placeholder="Escreva o conteúdo em HTML (ex.: <p>Regras da promoção</p>)"
              @update:model-value="(value) => (form.contentHtml = String(value))"
            />
          </div>

          <div class="space-y-1.5">
            <Label>Pré-visualização</Label>
            <div class="max-h-48 overflow-y-auto rounded-md border border-border bg-muted/20 p-3 text-sm" v-html="sanitizedPreview" />
          </div>

          <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
            <span>
              Aba ativa
              <span class="block text-xs text-muted-foreground">Se desativar, ela não aparece no widget.</span>
            </span>
            <Switch v-model:checked="form.active" />
          </label>

          <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
            <span>
              Em destaque
              <span class="block text-xs text-muted-foreground">A aba destacada aparece em primeiro no widget.</span>
            </span>
            <Switch v-model:checked="form.featured" />
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="formOpen = false">Cancelar</Button>
          <Button data-test="save-tab" :disabled="saving" @click="save">Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="aiOpen">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Gerar com IA</DialogTitle>
          <DialogDescription>Descreva o conteúdo da aba "{{ form.title || "sem título" }}".</DialogDescription>
        </DialogHeader>
        <Textarea v-model="aiPrompt" rows="4" placeholder="Ex.: explique as regras de apostas responsáveis" />
        <DialogFooter>
          <Button variant="outline" @click="aiOpen = false">Cancelar</Button>
          <Button :disabled="generating || !aiPrompt.trim()" @click="generate">
            {{ generating ? "Gerando..." : "Gerar" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <ConfirmAction
      :open="Boolean(removeTarget)"
      title="Excluir aba"
      description="A aba sai do widget imediatamente."
      confirm-label="Excluir"
      variant="destructive"
      :busy="removing"
      @update:open="(value) => !value && (removeTarget = null)"
      @confirm="remove"
    />
  </div>
</template>
