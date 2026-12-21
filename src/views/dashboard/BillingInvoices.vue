<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Faturas</h2>
        <p class="text-muted-foreground">Faturas de todas as contas, com vencimento e pagamento.</p>
      </div>
      <Button @click="manualOpen = true">
        <Plus />
        Nova fatura avulsa
      </Button>
    </div>

    <div class="grid gap-3 sm:grid-cols-3">
      <div v-for="card in summaryCards" :key="card.label" class="rounded-lg border px-4 py-3" :class="card.class">
        <div class="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <component :is="card.icon" class="size-3.5" />
          {{ card.label }}
        </div>
        <div class="mt-1 text-xl font-bold tabular-nums">
          <template v-if="summary">{{ formatMoney(card.value) }}</template>
          <Skeleton v-else class="h-6 w-28" />
        </div>
      </div>
    </div>

    <Card>
      <CardContent class="flex flex-col gap-4 py-4">
        <nav class="flex items-center gap-1 overflow-x-auto overflow-y-hidden border-b" aria-label="Situação das faturas">
          <button
            v-for="tab in STATE_TABS"
            :key="tab.value"
            type="button"
            class="relative whitespace-nowrap px-3 pb-2 pt-1 text-sm transition-colors"
            :class="state === tab.value
              ? 'font-medium text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-primary'
              : 'text-muted-foreground hover:text-foreground'"
            @click="setQuery({ state: tab.value === ALL ? undefined : tab.value })"
          >
            {{ tab.label }}
          </button>
        </nav>

        <div class="flex flex-col gap-3 lg:flex-row lg:flex-wrap lg:items-end">
          <div class="grid gap-1.5 lg:w-[240px]">
            <Label for="invoice-search">Buscar</Label>
            <Input id="invoice-search" v-model="search" placeholder="Nome da fatura ou conta..." />
          </div>
          <div class="grid gap-1.5 lg:w-[260px]">
            <Label>Conta</Label>
            <SearchableCombobox
              :model-value="userId"
              :options="accountOption ? [accountOption] : []"
              :load-options="searchAccounts"
              placeholder="Todas as contas"
              search-placeholder="Buscar conta..."
              empty-text="Nenhuma conta encontrada."
              @update:model-value="selectAccount"
            />
          </div>
          <div class="grid gap-1.5">
            <Label for="invoice-from">Vencimento de</Label>
            <Input
              id="invoice-from"
              type="date"
              class="lg:w-[160px]"
              :model-value="from"
              @update:model-value="(value) => setQuery({ from: String(value) || undefined })"
            />
          </div>
          <div class="grid gap-1.5">
            <Label for="invoice-to">até</Label>
            <Input
              id="invoice-to"
              type="date"
              class="lg:w-[160px]"
              :model-value="to"
              @update:model-value="(value) => setQuery({ to: String(value) || undefined })"
            />
          </div>
          <Button v-if="hasFilters" variant="ghost" @click="clearFilters">
            <X />
            Limpar filtros
          </Button>
        </div>

        <div class="w-full overflow-x-auto">
          <Table class="w-full">
            <TableHeader>
              <TableRow>
                <TableHead class="min-w-[200px]">Fatura</TableHead>
                <TableHead class="min-w-[180px]">Conta</TableHead>
                <TableHead class="whitespace-nowrap">Período</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead class="text-right">Valor</TableHead>
                <TableHead>Situação</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="isLoading && !invoices.length">
                <TableRow v-for="i in 5" :key="i">
                  <TableCell v-for="j in 6" :key="j">
                    <Skeleton class="my-1 h-4 w-full bg-gray-300" />
                  </TableCell>
                </TableRow>
              </template>

              <template v-else>
                <TableRow
                  v-for="invoice in invoices"
                  :key="invoice.id"
                  class="cursor-pointer"
                  @click="openInvoice(invoice)"
                >
                  <TableCell>
                    <div class="flex flex-wrap items-center gap-2">
                      <router-link
                        :to="{ name: 'billing.invoice', params: { id: invoice.id } }"
                        class="font-medium hover:underline"
                        @click.stop
                      >
                        {{ invoice.name }}
                      </router-link>
                      <Badge v-if="invoice.kind !== 'monthly'" variant="outline" class="font-normal text-muted-foreground">
                        {{ { setup: "Setup", renewal: "Renovação" }[invoice.kind] ?? "Avulsa" }}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div>{{ invoice.account?.name ?? "—" }}</div>
                    <div class="text-xs text-muted-foreground">{{ invoice.account?.email }}</div>
                  </TableCell>
                  <TableCell class="whitespace-nowrap text-sm">
                    <template v-if="invoice.period_started_at">
                      {{ formatDate(invoice.period_started_at) }} a {{ formatDate(invoice.period_ended_at) }}
                    </template>
                    <span v-else class="text-muted-foreground">—</span>
                  </TableCell>
                  <TableCell class="whitespace-nowrap">{{ formatDate(invoice.due_at) }}</TableCell>
                  <TableCell class="whitespace-nowrap text-right tabular-nums">{{ formatMoney(invoice.amount) }}</TableCell>
                  <TableCell>
                    <div class="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" class="whitespace-nowrap" :class="INVOICE_STATUS_CLASSES[invoiceStateInfo(invoice).tone]">
                        {{ invoiceStateInfo(invoice).label }}
                      </Badge>
                      <span v-if="invoice.state === 'overdue' && overdueLabel(invoice.days_overdue)" class="text-xs text-red-600 dark:text-red-400">
                        {{ overdueLabel(invoice.days_overdue) }}
                      </span>
                    </div>
                  </TableCell>
                </TableRow>

                <CustomTableEmpty
                  v-if="!invoices.length"
                  :colspan="6"
                  title="Nenhuma fatura encontrada"
                  :description="hasFilters ? 'Tente outros filtros.' : 'As faturas mensais saem no dia 1 de cada mês.'"
                />
              </template>
            </TableBody>
          </Table>
        </div>

        <CustomPagination
          :select-page="(value: number) => setQuery({ page: value > 1 ? String(value) : undefined })"
          :pages="pages"
          :per_pages="perPage"
          @update:perPages="changePerPage"
        />
      </CardContent>
    </Card>

    <ManualInvoiceDialog v-model:open="manualOpen" :account="accountOption" @created="onCreated" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter, type LocationQueryRaw } from "vue-router";
import { watchDebounced } from "@vueuse/core";
import { AlertTriangle, CircleCheck, Clock, Plus, X } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import SearchableCombobox, { type SearchableComboboxOption } from "@/components/custom/SearchableCombobox.vue";
import ManualInvoiceDialog from "@/components/billing/ManualInvoiceDialog.vue";
import { useScreenContext } from "@/composables/useScreenContext";
import { INVOICE_STATUS_CLASSES, invoiceStateInfo, overdueLabel } from "@/lib/invoiceStatus";
import { formatDate, formatMoney } from "@/lib/billing";
import Billing, {
  type InvoiceDetail,
  type InvoiceListItem,
  type InvoiceState,
  type InvoiceSummary,
} from "@/services/billing";

const ALL = "all";
const STATE_TABS: { value: InvoiceState | typeof ALL; label: string }[] = [
  { value: ALL, label: "Todas" },
  { value: "open", label: "Em aberto" },
  { value: "overdue", label: "Vencidas" },
  { value: "paid", label: "Pagas" },
  { value: "canceled", label: "Canceladas" },
];

const route = useRoute();
const router = useRouter();

const invoices = ref<InvoiceListItem[]>([]);
const summary = ref<InvoiceSummary | null>(null);
const isLoading = ref(true);
const perPage = ref(20);
const pages = ref({ current: 1, last: 0, total: 0 });
const manualOpen = ref(false);
const accountLabel = ref<string | null>(null);
const knownAccounts = new Map<number, string>();

const queryText = (key: string) => {
  const value = route.query[key];
  return typeof value === "string" && value ? value : "";
};

const state = computed(() => queryText("state") || ALL);
const userId = computed(() => (queryText("user_id") ? Number(queryText("user_id")) : null));
const from = computed(() => queryText("from"));
const to = computed(() => queryText("to"));
const page = computed(() => Number(queryText("page")) || 1);
const search = ref(queryText("search"));

const hasFilters = computed(() => Boolean(queryText("state") || userId.value || from.value || to.value || queryText("search")));

const accountOption = computed<SearchableComboboxOption | null>(() => {
  if (!userId.value) return null;
  const fromList = invoices.value.find((invoice) => invoice.account?.id === userId.value)?.account?.name;
  return { value: userId.value, label: accountLabel.value ?? fromList ?? `Conta #${userId.value}` };
});

const summaryCards = computed(() => [
  { label: "Em aberto", value: summary.value?.open_amount, icon: Clock, class: "border-amber-500/30 bg-amber-500/5" },
  { label: "Vencido", value: summary.value?.overdue_amount, icon: AlertTriangle, class: "border-red-500/30 bg-red-500/5" },
  { label: "Recebido no mês", value: summary.value?.received_this_month, icon: CircleCheck, class: "border-emerald-500/30 bg-emerald-500/5" },
]);

const setQuery = (patch: Record<string, string | undefined>) => {
  const query: LocationQueryRaw = { ...route.query };
  for (const [key, value] of Object.entries(patch)) {
    if (value) query[key] = value;
    else delete query[key];
  }
  if (!("page" in patch)) delete query.page;
  router.replace({ query });
};

const clearFilters = () => {
  search.value = "";
  accountLabel.value = null;
  router.replace({ query: {} });
};

const selectAccount = (value: string | number | null) => {
  accountLabel.value = value ? knownAccounts.get(Number(value)) ?? null : null;
  setQuery({ user_id: value ? String(value) : undefined });
};

const searchAccounts = async (term: string): Promise<SearchableComboboxOption[]> => {
  const result = await Billing.accounts({ search: term || undefined, per_page: 20 });
  return result.data.map((account) => {
    knownAccounts.set(account.id, account.name);
    return { value: account.id, label: `${account.name} · ${account.email}` };
  });
};

const changePerPage = (value: unknown) => {
  perPage.value = Number(value) || 20;
  if (page.value > 1) setQuery({ page: undefined });
  else fetchInvoices();
};

const fetchInvoices = async () => {
  isLoading.value = true;
  try {
    const result = await Billing.invoices({
      state: state.value === ALL ? undefined : (state.value as InvoiceState),
      user_id: userId.value ?? undefined,
      search: queryText("search") || undefined,
      from: from.value || undefined,
      to: to.value || undefined,
      page: page.value,
      per_page: perPage.value,
    });
    invoices.value = result.data;
    summary.value = result.summary;
    pages.value = { current: result.meta.current_page, last: result.meta.last_page, total: result.meta.total };
  } catch (error) {
    console.error(error);
  } finally {
    isLoading.value = false;
  }
};

const openInvoice = (invoice: InvoiceListItem) => {
  router.push({ name: "billing.invoice", params: { id: invoice.id } });
};

const onCreated = (invoice: InvoiceDetail) => {
  router.push({ name: "billing.invoice", params: { id: invoice.id } });
};

watchDebounced(search, (value) => setQuery({ search: value.trim() || undefined }), { debounce: 400 });

watch(
  () => route.query,
  () => {
    if (route.name !== "billing.invoices") return;
    if (search.value.trim() !== queryText("search")) search.value = queryText("search");
    fetchInvoices();
  },
);

onMounted(fetchInvoices);

useScreenContext(
  "Faturas de todas as contas (Admin)",
  () => ({ state: state.value, user_id: userId.value ?? "", from: from.value, to: to.value, page: page.value }),
  "/v1/admin/billing/invoices",
);
</script>
