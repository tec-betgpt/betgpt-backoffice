<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Relatórios de Listas de Proteção</h2>
        <p class="text-muted-foreground">
          Visualize e baixe os relatórios gerados.
        </p>
      </div>
    </div>

    <Card>
      <CardContent class="py-4 flex flex-col gap-4">
        <div class="flex justify-end">
          <ColumnVisibilityToggle v-model="columnVisibility" :columns="tableColumns" />
        </div>
        <Table class="w-full">
          <TableHeader>
            <TableRow>
              <TableHead v-if="columnVisibility.id !== false">ID</TableHead>
              <TableHead v-if="columnVisibility.nomeArquivo !== false">Nome do Arquivo</TableHead>
              <TableHead v-if="columnVisibility.status !== false">Status</TableHead>
              <TableHead v-if="columnVisibility.criadoEm !== false">Criado em</TableHead>
              <TableHead v-if="columnVisibility.downloadsAcoes !== false" class="text-right">Downloads / Ações</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            <TableRow v-for="row in reports" :key="row.id">
              <TableCell v-if="columnVisibility.id !== false">
                {{ row.id }}
              </TableCell>
              <TableCell v-if="columnVisibility.nomeArquivo !== false">
                {{ row.file_name }}
              </TableCell>
              <TableCell v-if="columnVisibility.status !== false">
                <Badge :variant="getStatusVariant(row.status)">
                  {{ formatStatus(row.status) }}
                </Badge>
              </TableCell>
              <TableCell v-if="columnVisibility.criadoEm !== false">
                {{ $moment(row.created_at).format('DD/MM/YYYY HH:mm') }}
              </TableCell>
              <TableCell v-if="columnVisibility.downloadsAcoes !== false" class="text-right">
                <div class="flex justify-end gap-2">
                  <Button
                    v-if="row.file_path_csv"
                    size="sm"
                    variant="outline"
                    @click="openLink(row.file_path_csv)"
                    title="Baixar CSV"
                  >
                    <FileSpreadsheet class="h-4 w-4 mr-1" />
                    CSV
                  </Button>
                  <Button
                    v-if="row.file_path_xls"
                    size="sm"
                    variant="outline"
                    @click="openLink(row.file_path_xls)"
                    title="Baixar XLS"
                  >
                    <FileChartColumn class="h-4 w-4 mr-1" />
                    XLS
                  </Button>
                  <DestroyDialogComponent v-if="canDelete" :destroy="destroy" :row="row" :reload="fetchReports" />
                </div>
              </TableCell>
            </TableRow>

            <template v-if="isLoading">
              <TableRow v-for="i in 5" :key="i">
                <TableCell v-for="j in visibleTableColumns.length" :key="i">
                  <Skeleton :key="j" class="h-4 w-full bg-gray-300 my-1" />
                </TableCell>
              </TableRow>
            </template>

            <template v-if="!isLoading && (!reports || !reports.length)">
              <CustomTableEmpty :colspan="visibleTableColumns.length" title="Nenhum relatório encontrado" />
            </template>
          </TableBody>
        </Table>

        <CustomPagination
          :select-page="fetchReports"
          :pages="pages"
          :per_pages="perPage"
          @update:perPages="(value) => perPage = value"
        />
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from "vue";
import { toast } from "vue-sonner";
import ProtectionListReports from "@/services/protectionListReports";
import { useAuthStore } from "@/stores/auth";
import type { ProtectionListReport } from "@/contracts/protectionListReport";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import { usePagination } from "@/composables/usePagination";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import ColumnVisibilityToggle from "@/components/custom/ColumnVisibilityToggle.vue";
import DestroyDialogComponent from "@/components/custom/DestroyDialogComponent.vue";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { FileSpreadsheet, FileChartColumn } from "lucide-vue-next";


const workspaceStore = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();
const reports = ref<ProtectionListReport[]>([]);
const isLoading = ref(true);

const tableColumns = [
  { id: "id", label: "ID" },
  { id: "nomeArquivo", label: "Nome do Arquivo" },
  { id: "status", label: "Status" },
  { id: "criadoEm", label: "Criado em" },
  { id: "downloadsAcoes", label: "Downloads / Ações" },
];
const columnVisibility = ref<Record<string, boolean>>({});
const visibleTableColumns = computed(() =>
  tableColumns.filter((c) => columnVisibility.value[c.id] !== false)
);
const perPage = ref(15);
const { pages, updateFromResponse } = usePagination({ last: 1 });

const fetchReports = async (page = 1) => {
  const filterId = workspaceStore.filterId;
  if (!filterId) {
    reports.value = [];
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  try {
    const response = await ProtectionListReports.index({
      filter_id: filterId,
      page,
      per_page: perPage.value
    });

    reports.value = response.data;
    updateFromResponse(response);
  } catch (error) {
    toast.error("Erro", { description: "Erro ao carregar os relatórios." });
  } finally {
    isLoading.value = false;
  }
}

const authStore = useAuthStore();
const canDelete = Boolean((authStore.user as any)?.roles?.some((role: any) =>
  role.permissions?.some((permission: any) => permission.name === "protection-list-delete"),
));

const destroy = async (id: number) => {
  try {
    await ProtectionListReports.destroy(id);
  } catch (error) {
    toast.error("Erro", { description: "Erro ao remover o relatório." });
  }
}

const openLink = (url: string | null) => {
  if (!url) return;
  if (url) {
    window.open(url, '_blank');
  }
}

const getStatusVariant = (status: string) => {
  switch (status) {
    case 'completed': return 'default';
    case 'processing': return 'secondary';
    case 'pending': return 'outline';
    case 'failed': return 'destructive';
    default: return 'secondary';
  }
}

const formatStatus = (status: string) => {
  const map: Record<string, string> = {
    completed: 'Concluído',
    processing: 'Processando',
    pending: 'Pendente',
    failed: 'Falhou'
  };

  return map[status] || status;
}

onMounted(async () => {
  await fetchReports();
});

onWorkspaceChange(() => fetchReports(1));

useScreenContext(
  "Tela de relatórios de lista de proteção - Exibe relatórios de listas de proteção",
  () => ({
    "filter_id": workspaceStore.activeGroupProject?.id ?? "",
    "page": pages.value.current,
    "last_page": pages.value.last,
    "per_page": perPage.value,
  }),
  "/v1/protection-list-reports"
);
</script>
