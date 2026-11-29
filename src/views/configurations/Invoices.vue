<template>
  <div class="space-y-6">
    <SettingsHeader
      title="Faturas"
      description="Suas faturas, com vencimento e pagamento."
    />

    <div v-if="isLoading" class="flex justify-end mb-2">
      <ColumnVisibilityToggle v-model="loadingColumnVisibility" :columns="loadingColumns" table="loading" />
    </div>

    <Table v-if="isLoading">
      <TableRow v-for="i in 5" :key="i">
        <template v-for="col in loadingColumns" :key="col.id">
          <TableCell v-if="loadingColumnVisibility[col.id] !== false">
            <Skeleton class="h-4 w-full bg-gray-300 my-1" />
          </TableCell>
        </template>
      </TableRow>
    </Table>

    <div v-else class="w-full overflow-x-auto rounded-lg border">
      <div class="flex w-full justify-end p-2">
        <ColumnVisibilityToggle v-model="invoicesColumnVisibility" :columns="invoicesColumns" table="invoices" />
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead v-if="invoicesColumnVisibility.nome !== false">Fatura</TableHead>
            <TableHead v-if="invoicesColumnVisibility.periodo !== false">Período</TableHead>
            <TableHead v-if="invoicesColumnVisibility.vencimento !== false">Vencimento</TableHead>
            <TableHead v-if="invoicesColumnVisibility.valor !== false" class="text-right">Valor</TableHead>
            <TableHead v-if="invoicesColumnVisibility.status !== false">Situação</TableHead>
            <TableHead v-if="invoicesColumnVisibility.acoes !== false" class="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody v-if="invoices.length > 0">
          <TableRow v-for="row in invoices" :key="row.id">
            <TableCell v-if="invoicesColumnVisibility.nome !== false">
              <div>{{ row.name }}</div>
              <div v-if="row.account" class="text-xs text-muted-foreground">{{ row.account.name }}</div>
            </TableCell>
            <TableCell v-if="invoicesColumnVisibility.periodo !== false" class="whitespace-nowrap">
              <template v-if="row.period_started_at">
                {{ formatDate(row.period_started_at) }} a {{ formatDate(row.period_ended_at) }}
              </template>
              <span v-else class="text-muted-foreground">—</span>
            </TableCell>
            <TableCell v-if="invoicesColumnVisibility.vencimento !== false" class="whitespace-nowrap">
              {{ formatDate(row.due_at) }}
            </TableCell>
            <TableCell v-if="invoicesColumnVisibility.valor !== false" class="text-right tabular-nums">
              {{ formatMoney(row.amount) }}
            </TableCell>
            <TableCell v-if="invoicesColumnVisibility.status !== false">
              <div class="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" :class="INVOICE_STATUS_CLASSES[invoiceStateInfo(row).tone]">
                  {{ invoiceStateInfo(row).label }}
                </Badge>
                <span v-if="row.state === 'overdue' && overdueLabel(row.days_overdue)" class="text-xs text-red-600 dark:text-red-400">
                  {{ overdueLabel(row.days_overdue) }}
                </span>
              </div>
            </TableCell>
            <TableCell v-if="invoicesColumnVisibility.acoes !== false" class="flex items-center justify-end space-x-2">
              <ShowComponent :row="row" />
              <Button variant="outline" size="sm" as-child>
                <router-link :to="{ name: 'invoices.show', params: { id: row.id } }">
                  {{ isInvoiceSettled(row) ? "Ver fatura" : "Pagar" }}
                </router-link>
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
        <TableBody v-else>
          <CustomTableEmpty :colspan="visibleInvoicesColumns.length" title="Nenhuma fatura encontrada" />
        </TableBody>
      </Table>
    </div>

    <CustomPagination
      :select-page="fetchInvoices"
      :pages="pages"
      :per_pages="perPage"
      @update:perPages="(value) => perPage = value"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { toast } from "vue-sonner";
import Invoices from "@/services/invoices";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import ShowComponent from "@/components/invoices/ShowComponent.vue";
import ColumnVisibilityToggle from "@/components/custom/ColumnVisibilityToggle.vue";
import SettingsHeader from "@/views/configurations/components/SettingsHeader.vue";
import { INVOICE_STATUS_CLASSES, invoiceStateInfo, isInvoiceSettled, overdueLabel } from "@/lib/invoiceStatus";
import { formatDate, formatMoney } from "@/lib/billing";
import type { ClientInvoice } from "@/services/billing";


const loadingColumns = [
  { id: "nome", label: "Fatura" },
  { id: "periodo", label: "Período" },
  { id: "vencimento", label: "Vencimento" },
  { id: "valor", label: "Valor" },
  { id: "status", label: "Situação" },
  { id: "acoes", label: "Ações" },
];
const loadingColumnVisibility = ref<Record<string, boolean>>({});
const visibleLoadingColumns = computed(() =>
  loadingColumns.filter((c) => loadingColumnVisibility.value[c.id] !== false)
);

const invoicesColumns = [
  { id: "nome", label: "Fatura" },
  { id: "periodo", label: "Período" },
  { id: "vencimento", label: "Vencimento" },
  { id: "valor", label: "Valor" },
  { id: "status", label: "Situação" },
  { id: "acoes", label: "Ações" },
];
const invoicesColumnVisibility = ref<Record<string, boolean>>({});
const visibleInvoicesColumns = computed(() =>
  invoicesColumns.filter((c) => invoicesColumnVisibility.value[c.id] !== false)
);

const invoices = ref<ClientInvoice[]>([]);
const isLoading = ref(true);
const currentPage = ref(1);
const perPage = ref(15);
const pages = ref({
  current: 1,
  last: 1,
  total: 0
});

const fetchInvoices = async (page = 1) => {
  isLoading.value = true;

  try {
    const response = await Invoices.index({
      page,
      per_page: perPage.value
    });

    invoices.value = response.data ?? [];
    currentPage.value = response.current_page;
    pages.value = {
      current: response.current_page,
      last: response.last_page,
      total: response.total,
    };
  } catch (error) {
    toast.error("Erro", { description: "Erro ao carregar as faturas." });
  }

  isLoading.value = false;
};

onMounted(async () => {
  await fetchInvoices();
});
</script>
