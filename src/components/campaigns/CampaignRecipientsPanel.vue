<template>
  <Card>
    <CardHeader class="pb-2">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <CardTitle>Recipients</CardTitle>
          <CardDescription>
            Lista paginada de recipients da execução (filtros + troubleshooting).
          </CardDescription>
        </div>

        <Button
          v-if="campaignId"
          variant="outline"
          size="sm"
          :disabled="store.loading.recipients"
          @click="refresh"
        >
          {{ store.loading.recipients ? "Atualizando..." : "Atualizar" }}
        </Button>
      </div>
    </CardHeader>

    <CardContent class="space-y-4">
      <Alert v-if="errorMessage" variant="destructive">
        <AlertTitle>Não foi possível carregar recipients</AlertTitle>
        <AlertDescription>{{ errorMessage }}</AlertDescription>
      </Alert>

      <div class="grid gap-4 md:grid-cols-6">
        <div class="space-y-2 md:col-span-2">
          <Label>Status</Label>
          <Select v-model="filterForm.status">
            <SelectTrigger>
              <SelectValue placeholder="Todos" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="SELECT_ALL_VALUE">Todos</SelectItem>
              <SelectItem
                v-for="option in CAMPAIGN_RUN_RECIPIENT_STATUS_OPTIONS"
                :key="option.value"
                :value="option.value"
              >
                {{ option.label }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>Wave</Label>
          <Input v-model="filterForm.dispatch_wave_id" inputmode="numeric" placeholder="dispatch_wave_id" />
        </div>

        <div class="space-y-2">
          <Label>Batch</Label>
          <Input v-model="filterForm.broadcast_batch_id" inputmode="numeric" placeholder="broadcast_batch_id" />
        </div>

        <div class="space-y-2">
          <Label>Player</Label>
          <Input v-model="filterForm.player_id" placeholder="player_id" />
        </div>

        <div class="space-y-2">
          <Label>Telefone</Label>
          <Input v-model="filterForm.phone" placeholder="+55..." />
        </div>

        <div class="space-y-2">
          <Label>Por página</Label>
          <Select v-model="filterForm.per_page">
            <SelectTrigger>
              <SelectValue placeholder="50" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem
                v-for="value in CAMPAIGN_RUN_RECIPIENT_PER_PAGE_OPTIONS"
                :key="value"
                :value="String(value)"
              >
                {{ value }}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button :disabled="!campaignId || store.loading.recipients" @click="applyFilters">
          Aplicar filtros
        </Button>
        <Button variant="outline" :disabled="!campaignId || store.loading.recipients" @click="clearFilters">
          Limpar
        </Button>
        <div class="ml-auto flex items-center gap-2">
          <ColumnVisibilityToggle v-model="recipientsColumnVisibility" :columns="recipientsColumns" table="recipients" />
          <span class="text-sm text-muted-foreground">
            {{ store.recipientsPagination.total }} resultado(s)
          </span>
        </div>
      </div>

      <div class="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead v-if="recipientsColumnVisibility.playerId !== false">player_id</TableHead>
              <TableHead v-if="recipientsColumnVisibility.phone !== false">phone</TableHead>
              <TableHead v-if="recipientsColumnVisibility.status !== false">Status</TableHead>
              <TableHead v-if="recipientsColumnVisibility.supplierId !== false">ID supplier</TableHead>
              <TableHead v-if="recipientsColumnVisibility.tentativas !== false" class="text-right">Tentativas</TableHead>
              <TableHead v-if="recipientsColumnVisibility.proxRetry !== false">Próx. retry</TableHead>
              <TableHead v-if="recipientsColumnVisibility.erro !== false">Erro</TableHead>
              <TableHead v-if="recipientsColumnVisibility.queuedAt !== false">queued_at</TableHead>
              <TableHead v-if="recipientsColumnVisibility.sentAt !== false">sent_at</TableHead>
              <TableHead v-if="recipientsColumnVisibility.failedAt !== false">failed_at</TableHead>
              <TableHead v-if="recipientsColumnVisibility.canceledAt !== false">canceled_at</TableHead>
              <TableHead v-if="recipientsColumnVisibility.acoes !== false" class="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow v-if="store.loading.recipients && store.recipients.length === 0">
              <TableCell :colspan="visibleRecipientsColumns.length" class="h-24 text-center text-muted-foreground">
                Carregando recipients...
              </TableCell>
            </TableRow>
            <CustomTableEmpty v-else-if="store.recipients.length === 0" :colspan="visibleRecipientsColumns.length" title="Nenhum recipient encontrado" />

            <TableRow v-for="recipient in store.recipients" :key="recipient.id">
              <TableCell v-if="recipientsColumnVisibility.playerId !== false" class="font-mono text-xs">
                <RouterLink
                  v-if="recipient.player_id"
                  :to="{ name: 'clients.show', params: { id: String(recipient.player_id) } }"
                  class="text-primary hover:underline"
                >
                  {{ recipient.player_id }}
                </RouterLink>
                <span v-else>—</span>
              </TableCell>
              <TableCell v-if="recipientsColumnVisibility.phone !== false" class="font-mono text-xs">{{ recipient.phone || "—" }}</TableCell>
              <TableCell v-if="recipientsColumnVisibility.status !== false">
                <RecipientStatusBadge :status="recipient.status" />
              </TableCell>
              <TableCell
                v-if="recipientsColumnVisibility.supplierId !== false"
                class="max-w-[140px] truncate font-mono text-xs text-muted-foreground"
                :title="recipient.provider_message_id || undefined"
              >
                {{ recipient.provider_message_id || "—" }}
              </TableCell>
              <TableCell v-if="recipientsColumnVisibility.tentativas !== false" class="text-right">{{ recipient.attempts }}</TableCell>
              <TableCell v-if="recipientsColumnVisibility.proxRetry !== false">{{ formatDateTime(recipient.next_retry_at) }}</TableCell>
              <TableCell v-if="recipientsColumnVisibility.erro !== false" class="min-w-[220px]">
                <details v-if="recipient.last_error" class="text-xs">
                  <summary class="cursor-pointer text-destructive">Ver erro</summary>
                  <pre class="mt-2 whitespace-pre-wrap break-words rounded bg-muted p-3 text-xs text-destructive">{{
                    recipient.last_error
                  }}</pre>
                </details>
                <span v-else class="text-xs text-muted-foreground">—</span>
              </TableCell>
              <TableCell v-if="recipientsColumnVisibility.queuedAt !== false">{{ formatDateTime(recipient.queued_at) }}</TableCell>
              <TableCell v-if="recipientsColumnVisibility.sentAt !== false">{{ formatDateTime(recipient.sent_at) }}</TableCell>
              <TableCell v-if="recipientsColumnVisibility.failedAt !== false">{{ formatDateTime(recipient.failed_at) }}</TableCell>
              <TableCell v-if="recipientsColumnVisibility.canceledAt !== false">{{ formatDateTime(recipient.canceled_at) }}</TableCell>
              <TableCell v-if="recipientsColumnVisibility.acoes !== false" class="text-right">
                <Button size="sm" variant="outline" @click="openDetails(recipient)">
                  Detalhes
                </Button>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </div>

      <div v-if="store.recipientsPagination.last_page > 1" class="flex flex-wrap items-center justify-between gap-3">
        <Pagination
          v-model:page="pageModel"
          :total="store.recipientsPagination.total"
          :items-per-page="store.recipientsPagination.per_page"
          :sibling-count="1"
          show-edges
        >
          <PaginationList v-slot="{ items }" class="flex items-center gap-2">
            <PaginationFirst />
            <PaginationPrev />

            <template v-for="(item, index) in items" :key="index">
              <PaginationListItem
                v-if="item.type === 'page'"
                :value="item.value"
                as-child
              >
                <Button
                  class="min-h-9 min-w-9 p-2"
                  :variant="item.value === store.recipientsPagination.current_page ? 'default' : 'outline'"
                >
                  {{ item.value }}
                </Button>
              </PaginationListItem>
              <PaginationEllipsis v-else :index="index" />
            </template>

            <PaginationNext />
            <PaginationLast />
          </PaginationList>
        </Pagination>

        <div class="text-sm text-muted-foreground">
          Página {{ store.recipientsPagination.current_page }} de {{ store.recipientsPagination.last_page }}
        </div>
      </div>

      <Dialog v-model:open="isDetailsOpen">
        <DialogContent class="sm:max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Detalhes do recipient</DialogTitle>
            <DialogDescription>
              Estado interno, vínculo com o envio real no supplier e auditoria.
            </DialogDescription>
          </DialogHeader>

          <div v-if="selectedRecipient" class="space-y-4">
            <div class="grid gap-3 md:grid-cols-2">
              <div class="rounded-md border p-3">
                <div class="text-xs text-muted-foreground">id</div>
                <div class="font-mono text-sm">{{ selectedRecipient.id }}</div>
              </div>
              <div class="rounded-md border p-3">
                <div class="text-xs text-muted-foreground">status interno</div>
                <div class="mt-1">
                  <RecipientStatusBadge :status="selectedRecipient.status" />
                </div>
              </div>
              <div class="rounded-md border p-3">
                <div class="text-xs text-muted-foreground">dispatch_wave_id</div>
                <div class="font-mono text-sm">{{ selectedRecipient.dispatch_wave_id ?? "—" }}</div>
              </div>
              <div class="rounded-md border p-3">
                <div class="text-xs text-muted-foreground">broadcast_batch_id</div>
                <div class="font-mono text-sm">{{ selectedRecipient.broadcast_batch_id ?? "—" }}</div>
              </div>
            </div>

            <div class="space-y-3 rounded-md border p-3">
              <div class="flex items-center justify-between">
                <div class="text-sm font-medium">Envio no supplier</div>
                <Button
                  variant="outline"
                  size="sm"
                  :disabled="store.loading.dispatches"
                  @click="loadDispatches(selectedRecipient.id)"
                >
                  {{ store.loading.dispatches ? "Atualizando..." : "Atualizar" }}
                </Button>
              </div>

              <Alert v-if="store.errors.dispatches" variant="destructive">
                <AlertTitle>Não foi possível carregar os disparos</AlertTitle>
                <AlertDescription>{{ store.errors.dispatches }}</AlertDescription>
              </Alert>

              <div v-else-if="store.loading.dispatches && !store.recipientDispatches" class="space-y-2">
                <Skeleton class="h-6 w-full" />
                <Skeleton class="h-6 w-full" />
              </div>

              <template v-else-if="store.recipientDispatches">
                <div class="grid gap-3 md:grid-cols-3">
                  <div>
                    <div class="text-xs text-muted-foreground">supplier_message_id</div>
                    <div class="break-all font-mono text-xs">
                      {{ store.recipientDispatches.recipient.supplier_message_id || "—" }}
                    </div>
                  </div>
                  <div>
                    <div class="text-xs text-muted-foreground">Última atualização</div>
                    <div class="text-sm">{{ formatDateTime(lastDispatchUpdate) }}</div>
                  </div>
                  <div>
                    <div class="text-xs text-muted-foreground">Último erro técnico</div>
                    <div class="text-sm text-destructive">
                      <template v-if="lastDispatchError">
                        <span class="font-mono text-xs">{{ lastDispatchError.code }}</span>
                        {{ lastDispatchError.message }}
                      </template>
                      <span v-else class="text-muted-foreground">—</span>
                    </div>
                  </div>
                </div>

                <div v-if="store.recipientDispatches.dispatches.length" class="flex justify-end mb-2">
                  <ColumnVisibilityToggle v-model="dispatchesColumnVisibility" :columns="dispatchesColumns" table="recipient-dispatches" />
                </div>
                <div v-if="store.recipientDispatches.dispatches.length" class="overflow-x-auto rounded-md border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead v-if="dispatchesColumnVisibility.tentativa !== false" class="text-right">Tentativa</TableHead>
                        <TableHead v-if="dispatchesColumnVisibility.status !== false">Status</TableHead>
                        <TableHead v-if="dispatchesColumnVisibility.supplierStatus !== false">supplier_status</TableHead>
                        <TableHead v-if="dispatchesColumnVisibility.supplierMessageId !== false">supplier_message_id</TableHead>
                        <TableHead v-if="dispatchesColumnVisibility.supplierDispatchId !== false">supplier_dispatch_id</TableHead>
                        <TableHead v-if="dispatchesColumnVisibility.erro !== false">Erro</TableHead>
                        <TableHead v-if="dispatchesColumnVisibility.dispatchedAt !== false">dispatched_at</TableHead>
                        <TableHead v-if="dispatchesColumnVisibility.respondedAt !== false">responded_at</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow
                        v-for="dispatch in store.recipientDispatches.dispatches"
                        :key="dispatch.id"
                      >
                        <TableCell v-if="dispatchesColumnVisibility.tentativa !== false" class="text-right font-mono text-xs">{{ dispatch.attempt }}</TableCell>
                        <TableCell v-if="dispatchesColumnVisibility.status !== false">
                          <RecipientStatusBadge :status="dispatch.status" />
                        </TableCell>
                        <TableCell v-if="dispatchesColumnVisibility.supplierStatus !== false" class="font-mono text-xs">{{ dispatch.supplier_status || "—" }}</TableCell>
                        <TableCell
                          v-if="dispatchesColumnVisibility.supplierMessageId !== false"
                          class="max-w-[140px] truncate font-mono text-xs text-muted-foreground"
                          :title="dispatch.supplier_message_id || undefined"
                        >
                          {{ dispatch.supplier_message_id || "—" }}
                        </TableCell>
                        <TableCell
                          v-if="dispatchesColumnVisibility.supplierDispatchId !== false"
                          class="max-w-[140px] truncate font-mono text-xs text-muted-foreground"
                          :title="dispatch.supplier_dispatch_id || undefined"
                        >
                          {{ dispatch.supplier_dispatch_id || "—" }}
                        </TableCell>
                        <TableCell v-if="dispatchesColumnVisibility.erro !== false" class="min-w-[180px]">
                          <div v-if="dispatch.error_code || dispatch.error_message" class="text-xs text-destructive">
                            <span v-if="dispatch.error_code" class="font-mono">{{ dispatch.error_code }}</span>
                            {{ dispatch.error_message }}
                          </div>
                          <span v-else class="text-xs text-muted-foreground">—</span>
                        </TableCell>
                        <TableCell v-if="dispatchesColumnVisibility.dispatchedAt !== false" class="text-xs">{{ formatDateTime(dispatch.dispatched_at) }}</TableCell>
                        <TableCell v-if="dispatchesColumnVisibility.respondedAt !== false" class="text-xs">{{ formatDateTime(dispatch.responded_at) }}</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                <p v-else class="text-sm text-muted-foreground">
                  Nenhum disparo registrado — o recipient ainda não foi enviado ao supplier.
                </p>
              </template>
            </div>

            <div class="space-y-2">
              <div class="text-sm font-medium">payload_snapshot</div>
              <pre class="whitespace-pre-wrap break-words rounded bg-muted p-3 text-xs">{{
                prettyJson(selectedRecipient.payload_snapshot)
              }}</pre>
            </div>

            <div class="space-y-2">
              <div class="text-sm font-medium">metadata</div>
              <pre class="whitespace-pre-wrap break-words rounded bg-muted p-3 text-xs">{{
                prettyJson(selectedRecipient.metadata)
              }}</pre>
            </div>
          </div>

          <DialogFooter>
            <DialogClose as-child>
              <Button variant="outline">Fechar</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </CardContent>
  </Card>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { RouterLink } from "vue-router";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationEllipsis,
  PaginationFirst,
  PaginationLast,
  PaginationList,
  PaginationListItem,
  PaginationNext,
  PaginationPrev,
} from "@/components/ui/pagination";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import RecipientStatusBadge from "@/components/campaigns/RecipientStatusBadge.vue";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import ColumnVisibilityToggle from "@/components/custom/ColumnVisibilityToggle.vue";
import type { CampaignRunRecipient, CampaignRunRecipientStatus, CampaignRunRecipientsFilters } from "@/contracts/campaignExecution";
import {
  CAMPAIGN_RUN_RECIPIENT_PER_PAGE_OPTIONS,
  CAMPAIGN_RUN_RECIPIENT_STATUS_OPTIONS,
} from "@/contracts/campaignExecution";
import { extractExecutionErrorMessage, useCampaignExecutionStore } from "@/stores/campaignExecution";

const SELECT_ALL_VALUE = "__all__";

const props = defineProps<{
  campaignId: number | null;
  active?: boolean;
}>();

const store = useCampaignExecutionStore();
const errorMessage = ref("");
const hasLoadedOnce = ref(false);

const recipientsColumns = [
  { id: "playerId", label: "player_id" },
  { id: "phone", label: "phone" },
  { id: "status", label: "Status" },
  { id: "supplierId", label: "ID supplier" },
  { id: "tentativas", label: "Tentativas" },
  { id: "proxRetry", label: "Próx. retry" },
  { id: "erro", label: "Erro" },
  { id: "queuedAt", label: "queued_at" },
  { id: "sentAt", label: "sent_at" },
  { id: "failedAt", label: "failed_at" },
  { id: "canceledAt", label: "canceled_at" },
  { id: "acoes", label: "Ações" },
];
const recipientsColumnVisibility = ref<Record<string, boolean>>({});
const visibleRecipientsColumns = computed(() =>
  recipientsColumns.filter((c) => recipientsColumnVisibility.value[c.id] !== false)
);

const dispatchesColumns = [
  { id: "tentativa", label: "Tentativa" },
  { id: "status", label: "Status" },
  { id: "supplierStatus", label: "supplier_status" },
  { id: "supplierMessageId", label: "supplier_message_id" },
  { id: "supplierDispatchId", label: "supplier_dispatch_id" },
  { id: "erro", label: "Erro" },
  { id: "dispatchedAt", label: "dispatched_at" },
  { id: "respondedAt", label: "responded_at" },
];
const dispatchesColumnVisibility = ref<Record<string, boolean>>({});
const visibleDispatchesColumns = computed(() =>
  dispatchesColumns.filter((c) => dispatchesColumnVisibility.value[c.id] !== false)
);

const filterForm = reactive({
  status: SELECT_ALL_VALUE as string,
  dispatch_wave_id: "",
  broadcast_batch_id: "",
  player_id: "",
  phone: "",
  per_page: "50",
});

const pageModel = computed({
  get: () => store.recipientsPagination.current_page,
  set: async (page: number) => {
    if (!props.campaignId) return;
    try {
      errorMessage.value = "";
      await store.setRecipientPage(props.campaignId, page);
    } catch (error) {
      errorMessage.value = extractExecutionErrorMessage(error, "Não foi possível trocar a página.");
    }
  },
});

function hydrateFormFromStore() {
  const f = store.recipientFilters;
  filterForm.status = (f.status ?? SELECT_ALL_VALUE) as string;
  filterForm.dispatch_wave_id = f.dispatch_wave_id != null ? String(f.dispatch_wave_id) : "";
  filterForm.broadcast_batch_id = f.broadcast_batch_id != null ? String(f.broadcast_batch_id) : "";
  filterForm.player_id = f.player_id ?? "";
  filterForm.phone = f.phone ?? "";
  filterForm.per_page = String(f.per_page ?? 50);
}

function normalizeNumber(raw: string): number | null {
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function buildFiltersFromForm(): CampaignRunRecipientsFilters {
  const status =
    filterForm.status === SELECT_ALL_VALUE
      ? null
      : (filterForm.status as CampaignRunRecipientStatus);

  const perPage = clamp(Number(filterForm.per_page || 50) || 50, 1, 200);

  return {
    status,
    dispatch_wave_id: normalizeNumber(filterForm.dispatch_wave_id),
    broadcast_batch_id: normalizeNumber(filterForm.broadcast_batch_id),
    player_id: filterForm.player_id ? filterForm.player_id : null,
    phone: filterForm.phone ? filterForm.phone : null,
    per_page: perPage,
  };
}

async function refresh() {
  if (!props.campaignId) return;
  try {
    errorMessage.value = "";
    await store.fetchRunRecipients(props.campaignId);
  } catch (error) {
    errorMessage.value = extractExecutionErrorMessage(error, "Não foi possível carregar recipients.");
  }
}

async function applyFilters() {
  if (!props.campaignId) return;
  try {
    errorMessage.value = "";
    await store.setRecipientFilters(props.campaignId, buildFiltersFromForm());
  } catch (error) {
    errorMessage.value = extractExecutionErrorMessage(error, "Não foi possível aplicar os filtros.");
  }
}

async function clearFilters() {
  filterForm.status = SELECT_ALL_VALUE;
  filterForm.dispatch_wave_id = "";
  filterForm.broadcast_batch_id = "";
  filterForm.player_id = "";
  filterForm.phone = "";
  filterForm.per_page = "50";

  await applyFilters();
}

watch(
  () => props.campaignId,
  async () => {
    hasLoadedOnce.value = false;
    hydrateFormFromStore();
  },
  { immediate: true },
);

watch(
  [() => props.active, () => props.campaignId, () => store.hasRun],
  async ([active, campaignId, hasRun]) => {
    if (!active) return;
    if (!campaignId) return;
    if (!hasRun) return;
    if (hasLoadedOnce.value) return;
    hasLoadedOnce.value = true;
    await refresh();
  },
  { immediate: true },
);

onMounted(() => {
  hydrateFormFromStore();
});

const isDetailsOpen = ref(false);
const selectedRecipient = ref<CampaignRunRecipient | null>(null);

const lastDispatch = computed(() => {
  const dispatches = store.recipientDispatches?.dispatches;
  return dispatches && dispatches.length ? dispatches[dispatches.length - 1] : null;
});

/** Timestamp da última atualização: responded_at/dispatched_at da última tentativa. */
const lastDispatchUpdate = computed(
  () => lastDispatch.value?.responded_at ?? lastDispatch.value?.dispatched_at ?? null,
);

/** Último erro técnico: error_code + error_message da última tentativa (fallback: last_error do recipient). */
const lastDispatchError = computed(() => {
  if (lastDispatch.value?.error_code || lastDispatch.value?.error_message) {
    return {
      code: lastDispatch.value.error_code,
      message: lastDispatch.value.error_message,
    };
  }

  const lastError = store.recipientDispatches?.recipient.last_error;
  return lastError ? { code: null, message: lastError } : null;
});

function openDetails(recipient: CampaignRunRecipient) {
  selectedRecipient.value = recipient;
  isDetailsOpen.value = true;
  loadDispatches(recipient.id);
}

async function loadDispatches(recipientId: number) {
  try {
    await store.fetchRecipientDispatches(recipientId);
  } catch {
    // Erro exibido no dialog via store.errors.dispatches.
  }
}

watch(isDetailsOpen, (open) => {
  if (!open) {
    store.clearRecipientDispatches();
  }
});

function formatDateTime(value: string | null) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(value));
}

function prettyJson(value: unknown) {
  if (value === null || value === undefined) return "—";
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}
</script>

