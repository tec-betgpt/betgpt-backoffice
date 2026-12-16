<template>
  <div :class="embedded ? 'w-full space-y-6' : 'w-full space-y-6 p-10 pb-16 max-[450px]:p-2'">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div v-if="!embedded">
        <h2 class="text-2xl font-bold tracking-tight">Templates de {{ channelLabel }}</h2>
        <p class="text-muted-foreground">Crie e reutilize conteúdos de {{ channelLabel }} nas campanhas.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2" :class="embedded ? 'ml-auto' : ''">
        <Button variant="outline" :disabled="isLoading" @click="fetchAssets(pages.current)">Atualizar</Button>
        <Button :disabled="!canCreate" @click="openCreate">+ Criar Template {{ channelLabel }}</Button>
      </div>
    </div>

    <Card>
      <CardContent
        class="grid gap-4 pt-6"
        :class="isGroup ? 'md:grid-cols-[minmax(220px,0.7fr)_minmax(260px,1.3fr)_auto]' : 'md:grid-cols-[1fr_auto]'"
      >
        <div v-if="isGroup" class="space-y-2">
          <Label>Projeto do grupo</Label>
          <SearchableCombobox
            :model-value="groupProjectFilter"
            :options="[{ value: 'all', label: 'Todos os projetos' }, ...groupProjectOptions]"
            placeholder="Todos os projetos"
            search-placeholder="Buscar projeto..."
            @update:model-value="groupProjectFilter = String($event)"
          />
        </div>
        <div class="space-y-2">
          <Label>Busca</Label>
          <Input v-model="search" placeholder="Buscar por nome, assunto ou conteúdo" @keydown.enter="fetchAssets(1)" />
        </div>
        <div class="flex items-end">
          <Button class="w-full" variant="secondary" :disabled="isLoading || !hasScope" @click="fetchAssets(1)">Buscar</Button>
        </div>
      </CardContent>
    </Card>

    <Alert v-if="errorMessage" variant="destructive">
      <AlertTitle>Falha ao carregar templates</AlertTitle>
      <AlertDescription>{{ errorMessage }}</AlertDescription>
    </Alert>

    <Card>
      <CardContent class="pt-6">
        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead v-if="isGroup">Projeto</TableHead>
                <TableHead>Pré-visualizar</TableHead>
                <TableHead>Criado em</TableHead>
                <TableHead class="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-if="isLoading">
                <TableCell :colspan="columns" class="py-8 text-center text-muted-foreground">Carregando templates...</TableCell>
              </TableRow>
              <TableRow v-else-if="!hasScope">
                <TableCell :colspan="columns" class="py-8 text-center text-muted-foreground">Abra um projeto ou grupo para ver os templates.</TableCell>
              </TableRow>
              <CustomTableEmpty v-else-if="assets.length === 0" :colspan="columns" :title="`Nenhum template de ${channelLabel} encontrado`" />
              <TableRow v-for="asset in assets" :key="asset.id">
                <TableCell class="min-w-[240px]">
                  <div class="font-medium">{{ asset.name }}</div>
                  <div class="text-xs text-muted-foreground">{{ asset.subject || asset.locale || `#${asset.id}` }}</div>
                </TableCell>
                <TableCell v-if="isGroup" class="whitespace-nowrap">{{ asset.project?.name ?? `#${asset.project_id}` }}</TableCell>
                <TableCell>
                  <Button variant="outline" size="sm" @click="previewAsset = asset">Visualizar</Button>
                </TableCell>
                <TableCell>{{ formatDateTime(asset.created_at) }}</TableCell>
                <TableCell>
                  <div class="flex justify-end gap-2">
                    <Button v-if="['email', 'sms', 'telegram'].includes(channel)" variant="outline" size="sm" @click="openTest(asset)">Testar envio</Button>
                    <Button variant="outline" size="sm" @click="openEdit(asset)">Editar</Button>
                    <Button variant="destructive" size="sm" @click="openDelete(asset)">Excluir</Button>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>

    <CustomPagination
      v-if="pages.last > 1"
      :select-page="fetchAssets"
      :pages="pages"
      :per_pages="perPage"
      @update:perPages="updatePerPage"
    />

    <MarketingAssetFormDialog
      v-model:open="isFormOpen"
      :channel="channel"
      :project-id="formProjectId"
      :asset="editingAsset"
      @saved="fetchAssets(pages.current)"
    />

    <Dialog v-model:open="isProjectPickerOpen">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Em qual projeto?</DialogTitle>
          <DialogDescription>O template fica no projeto escolhido e pode ser usado nas campanhas dele.</DialogDescription>
        </DialogHeader>
        <SearchableCombobox
          :model-value="createProjectId"
          :options="groupProjectOptions"
          placeholder="Escolha o projeto"
          search-placeholder="Buscar projeto..."
          no-options-text="Nenhum projeto neste grupo."
          @update:model-value="createProjectId = String($event)"
        />
        <DialogFooter>
          <Button variant="outline" @click="isProjectPickerOpen = false">Cancelar</Button>
          <Button :disabled="!createProjectId" @click="confirmCreateProject">Continuar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <MarketingAssetPreviewDialog
      :open="Boolean(previewAsset)"
      :asset="previewAsset"
      @update:open="previewAsset = $event ? previewAsset : null"
    />

    <Dialog :open="Boolean(testAsset)" @update:open="closeTest">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Testar envio — {{ testAsset?.name }}</DialogTitle>
          <DialogDescription>Envie o template para um destinatário de teste.</DialogDescription>
        </DialogHeader>
        <div v-if="testAsset?.channel === 'telegram'" class="space-y-2">
          <Label>Grupo que recebe o teste</Label>
          <p v-if="testChatsLoading" class="text-sm text-muted-foreground">Carregando grupos...</p>
          <p v-else-if="testChats.length === 0" class="text-sm text-muted-foreground">
            Nenhum grupo cadastrado neste projeto. Cadastre na aba Grupos.
          </p>
          <Select v-else v-model="testRecipient">
            <SelectTrigger><SelectValue placeholder="Escolha o grupo" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="chat in testChats" :key="chat.id" :value="String(chat.id)">
                {{ chat.name }}{{ chat.can_post ? "" : " (bot sem permissão)" }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div v-else class="space-y-2">
          <Label>{{ testAsset?.channel === 'email' ? 'E-mail do destinatário' : 'Telefone do destinatário' }}</Label>
          <Input
            v-model="testRecipient"
            :type="testAsset?.channel === 'email' ? 'email' : 'tel'"
            :placeholder="testAsset?.channel === 'email' ? 'voce@exemplo.com' : '5511999999999'"
          />
        </div>
        <Alert v-if="testError" variant="destructive"><AlertDescription>{{ testError }}</AlertDescription></Alert>
        <DialogFooter>
          <Button variant="outline" :disabled="isTesting" @click="closeTest(false)">Cancelar</Button>
          <Button :disabled="isTesting || !testRecipient.trim()" @click="sendTest">
            {{ isTesting ? "Enviando..." : "Enviar teste" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog :open="Boolean(deletingAsset)" @update:open="deletingAsset = $event ? deletingAsset : null">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir template</AlertDialogTitle>
          <AlertDialogDescription>
            O template <strong>{{ deletingAsset?.name }}</strong> será excluído. O conteúdo já utilizado em campanhas será preservado.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction :disabled="isDeleting" @click="confirmDelete">
            {{ isDeleting ? "Excluindo..." : "Confirmar exclusão" }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "vue-sonner";
import { MARKETING_CHANNEL_LABELS, type MarketingAsset, type MarketingChannel } from "@/contracts/marketingAssets";
import {
  deleteMarketingAsset,
  listMarketingAssets,
  sendMarketingAssetTest,
} from "@/services/marketingAssets";
import { getGroup } from "@/services/groups";
import { listTelegramChats } from "@/services/telegram";
import type { TelegramChat } from "@/contracts/telegram";
import { useWorkspaceStore } from "@/stores/workspace";
import MarketingAssetFormDialog from "./MarketingAssetFormDialog.vue";
import MarketingAssetPreviewDialog from "./MarketingAssetPreviewDialog.vue";

const props = withDefaults(defineProps<{ channel: MarketingChannel; embedded?: boolean }>(), { embedded: false });
const workspaceStore = useWorkspaceStore();
const assets = ref<MarketingAsset[]>([]);
const search = ref("");
const perPage = ref(10);
const isLoading = ref(false);
const errorMessage = ref("");
const pages = reactive({ current: 1, total: 0, last: 1 });
const isFormOpen = ref(false);
const editingAsset = ref<MarketingAsset | null>(null);
const previewAsset = ref<MarketingAsset | null>(null);
const deletingAsset = ref<MarketingAsset | null>(null);
const isDeleting = ref(false);
const testAsset = ref<MarketingAsset | null>(null);
const testRecipient = ref("");
const testError = ref("");
const isTesting = ref(false);
const testChats = ref<TelegramChat[]>([]);
const testChatsLoading = ref(false);

const channelLabel = computed(() => MARKETING_CHANNEL_LABELS[props.channel]);
const activeProjectId = computed(() => workspaceStore.numericProjectId);
const isGroup = computed(() => workspaceStore.activeGroupProject?.type === "group");
const groupFilterId = computed(() => (isGroup.value ? String(workspaceStore.activeGroupProject?.id ?? "") : ""));
const hasScope = computed(() => Boolean(activeProjectId.value || groupFilterId.value));
const columns = computed(() => (isGroup.value ? 5 : 4));
const groupProjects = ref<{ id: number; name: string }[]>([]);
const groupProjectOptions = computed(() => groupProjects.value.map((project) => ({ value: String(project.id), label: project.name })));
const groupProjectFilter = ref("all");
const createProjectId = ref("");
const isProjectPickerOpen = ref(false);
const formProjectId = ref<number | null>(null);
const canCreate = computed(() => Boolean(activeProjectId.value || (isGroup.value && groupProjects.value.length)));

watch([activeProjectId, groupFilterId], () => {
  groupProjectFilter.value = "all";
  loadGroupProjects();
  fetchAssets(1);
}, { immediate: true });
watch(groupProjectFilter, () => fetchAssets(1));

async function loadGroupProjects() {
  groupProjects.value = [];
  const groupId = Number(groupFilterId.value.replace(/^group_/, ""));
  if (!groupId) return;
  try {
    const group = await getGroup(groupId);
    groupProjects.value = group.projects.map((project) => ({ id: project.id, name: project.name }));
  } catch {
    // sem acesso aos detalhes do grupo: a lista continua, só a criação fica indisponível
    groupProjects.value = [];
  }
}

async function fetchAssets(page = 1) {
  if (!hasScope.value) {
    assets.value = [];
    return;
  }
  isLoading.value = true;
  errorMessage.value = "";
  try {
    const response = await listMarketingAssets({
      ...scopeParams(),
      channel: props.channel,
      search: search.value.trim() || null,
      sorting: "-created_at",
      page,
      per_page: perPage.value,
    });
    assets.value = response.items;
    pages.current = response.pagination.current_page;
    pages.last = response.pagination.last_page;
    pages.total = response.pagination.total;
  } catch (error: any) {
    assets.value = [];
    errorMessage.value = error?.response?.data?.message || error?.message || "Não foi possível carregar os templates.";
  } finally {
    isLoading.value = false;
  }
}

function scopeParams() {
  if (activeProjectId.value) return { project_id: activeProjectId.value };
  if (groupProjectFilter.value !== "all") return { project_id: Number(groupProjectFilter.value) };
  return { filter_id: groupFilterId.value };
}

function updatePerPage(value: string) {
  perPage.value = Number(value) || 10;
  fetchAssets(1);
}

function openCreate() {
  editingAsset.value = null;
  if (activeProjectId.value) {
    formProjectId.value = activeProjectId.value;
    isFormOpen.value = true;
    return;
  }
  createProjectId.value = groupProjectFilter.value !== "all" ? groupProjectFilter.value : groupProjects.value.length === 1 ? String(groupProjects.value[0].id) : "";
  isProjectPickerOpen.value = true;
}

function confirmCreateProject() {
  formProjectId.value = Number(createProjectId.value);
  isProjectPickerOpen.value = false;
  isFormOpen.value = true;
}

function openEdit(asset: MarketingAsset) {
  editingAsset.value = asset;
  formProjectId.value = asset.project_id;
  isFormOpen.value = true;
}

function openDelete(asset: MarketingAsset) {
  deletingAsset.value = asset;
}

async function confirmDelete() {
  if (!deletingAsset.value) return;
  isDeleting.value = true;
  try {
    await deleteMarketingAsset(deletingAsset.value.id);
    toast.success("Sucesso", { description: "Template excluído com sucesso." });
    const nextPage = assets.value.length === 1 && pages.current > 1 ? pages.current - 1 : pages.current;
    deletingAsset.value = null;
    await fetchAssets(nextPage);
  } catch (error: any) {
    toast.error("Não foi possível excluir", { description: error?.response?.data?.message || error?.message });
  } finally {
    isDeleting.value = false;
  }
}

function openTest(asset: MarketingAsset) {
  testAsset.value = asset;
  testRecipient.value = "";
  testError.value = "";
  if (asset.channel === "telegram") loadTestChats(asset.project_id);
}

async function loadTestChats(projectId: number) {
  testChats.value = [];
  testChatsLoading.value = true;
  try {
    testChats.value = await listTelegramChats(projectId);
    if (testChats.value.length === 1) testRecipient.value = String(testChats.value[0].id);
  } catch (error: any) {
    testError.value = error?.response?.data?.message || "Não foi possível carregar os grupos.";
  } finally {
    testChatsLoading.value = false;
  }
}

function closeTest(open = true) {
  if (!open) testAsset.value = null;
}

async function sendTest() {
  if (!testAsset.value) return;
  isTesting.value = true;
  testError.value = "";
  try {
    const channel = testAsset.value.channel;
    const payload = channel === "email"
      ? { recipient_email: testRecipient.value.trim() }
      : channel === "telegram"
        ? { telegram_chat_id: Number(testRecipient.value) }
        : { recipient_phone: testRecipient.value.trim() };
    const result = await sendMarketingAssetTest(testAsset.value, payload);
    if (result.notice) {
      toast.warning("Teste enviado", { description: result.notice, duration: 10000 });
    } else {
      toast.success("Envio de teste solicitado", { description: result.status ? `Status: ${result.status}` : `ID: ${result.message_id}` });
    }
    testAsset.value = null;
  } catch (error: any) {
    testError.value = error?.response?.data?.message || error?.message || "Falha ao enviar o teste.";
  } finally {
    isTesting.value = false;
  }
}

function formatDateTime(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("pt-BR");
}
</script>
