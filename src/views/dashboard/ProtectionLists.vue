<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Listas de Proteção</h2>
        <p class="text-muted-foreground">Gerencie os registros de proteção.</p>
      </div>

      <div class="flex flex-col justify-end sm:flex-row gap-2 w-full">
        <CreateDialogComponent v-if="canCreate" :reload="fetchProtectionLists" />
      </div>
    </div>

    <Card>
      <CardHeader>
        <div class="flex flex-col md:flex-row gap-4">
          <div class="flex-1">
            <Label for="player_name">Jogador</Label>
            <Input
              id="player_name"
              v-model="filters.player_name"
              placeholder="Nome do jogador"
              @input="fetchProtectionLists(1)"
            />
          </div>
          <div class="flex-1">
            <Label for="protectionType">Tipo de Proteção</Label>
            <Select
              v-model="filters.event_type"
              @update:modelValue="fetchProtectionLists(1)"
            >
              <SelectTrigger id="protectionType">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="forced">Forçada</SelectItem>
                <SelectItem value="exclusion">Exclusão</SelectItem>
                <SelectItem value="temp_suspension"
                  >Suspensão temporária</SelectItem
                >
              </SelectContent>
            </Select>
          </div>
          <div class="flex-1">
            <Label for="channel">Canal</Label>
            <Input
              id="channel"
              v-model="filters.channel"
              placeholder="Filtrar por canal"
              @input="fetchProtectionLists(1)"
            />
          </div>
          <div class="flex-1">
            <Label for="date">Data</Label>
            <DateRangePicker v-model="selectedRange" />
          </div>
          <div class="flex items-end">
            <Button variant="outline" @click="clearFilters"
              >Limpar Filtros</Button
            >
          </div>
        </div>
      </CardHeader>
      <CardContent class="py-4 flex flex-col gap-4">
        <div class="flex justify-end">
          <ColumnVisibilityToggle v-model="columnVisibility" :columns="tableColumns" />
        </div>
        <Table class="w-full">
          <TableHeader>
            <TableRow>
              <TableHead v-if="columnVisibility.jogador !== false">Jogador</TableHead>
              <TableHead v-if="columnVisibility.tipo !== false">Tipo</TableHead>
              <TableHead v-if="columnVisibility.movimentacao !== false">Movimentação</TableHead>
              <TableHead v-if="columnVisibility.canal !== false">Canal</TableHead>
              <TableHead v-if="columnVisibility.periodo !== false">Período</TableHead>
              <TableHead v-if="columnVisibility.status !== false">Status</TableHead>
              <TableHead v-if="columnVisibility.criadoEm !== false" class="cursor-pointer select-none" @click="toggleSort">
                <div class="flex items-center gap-1">
                  Criado em
                  <ArrowUpDown v-if="!filters.orderDirection" class="h-4 w-4" />
                  <ArrowUp
                    v-else-if="filters.orderDirection === 'asc'"
                    class="h-4 w-4"
                  />
                  <ArrowDown v-else class="h-4 w-4" />
                </div>
              </TableHead>
              <TableHead v-if="columnVisibility.acoes !== false" class="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            <TableRow v-for="row in protectionLists" :key="row.id">
              <TableCell v-if="columnVisibility.jogador !== false">
                {{ row.player?.name }}
              </TableCell>
              <TableCell v-if="columnVisibility.tipo !== false">
                {{ eventTypeMap[row.event_type] || row.event_type }}
              </TableCell>
              <TableCell v-if="columnVisibility.movimentacao !== false">
                <Badge
                  :variant="
                    row.dispatch_type === 'LP_ENTERED' ? 'default' : 'outline'
                  "
                  :class="
                    row.dispatch_type === 'LP_ENTERED'
                      ? 'bg-green-100 text-green-800 border-green-200 hover:bg-green-100'
                      : 'bg-orange-100 text-orange-800 border-orange-200 hover:bg-orange-100'
                  "
                >
                  {{
                    dispatchTypeMap[row.dispatch_type] || row.dispatch_type
                  }}
                </Badge>
              </TableCell>
              <TableCell v-if="columnVisibility.canal !== false">
                {{ row.channel || "-" }}
              </TableCell>
              <TableCell v-if="columnVisibility.periodo !== false" class="whitespace-nowrap">
                <span v-if="row.start_at"
                  >{{ $moment(row.start_at).format("DD/MM/YYYY") }} -
                  {{ $moment(row.end_at).format("DD/MM/YYYY") }}</span
                >
                <span v-else class="text-muted-foreground italic"> - </span>
              </TableCell>
              <TableCell v-if="columnVisibility.status !== false">
                <Badge variant="secondary" class="bg-blue-200 text-blue-800">
                  {{
                    row.user_id === null ? "Regra do Sistema" : "Regra Manual"
                  }}</Badge
                >
              </TableCell>
              <TableCell v-if="columnVisibility.criadoEm !== false">
                {{ $moment(row.created_at).format("DD/MM/YYYY HH:mm") }}
              </TableCell>
              <TableCell v-if="columnVisibility.acoes !== false" class="text-right">
                <DropdownMenu>
                  <DropdownMenuTrigger as-child>
                    <Button variant="ghost" class="h-8 w-8 p-0">
                      <span class="sr-only">Abrir menu</span>
                      <MoreHorizontal class="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuLabel>Ações</DropdownMenuLabel>
                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      v-if="canAccessClientManagement"
                      @click="$router.push({ name: 'clients.show', params: { id: row.player?.id } })"
                    >
                      <Eye class="mr-2 h-4 w-4" />
                      Ver Jogador
                    </DropdownMenuItem>

                    <DropdownMenuItem v-if="canCreate" @click.prevent="openEdit(row)">
                      <Pencil class="mr-2 h-4 w-4" />
                      Editar
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      v-if="canDelete"
                      @click.prevent="openDestroy(row)"
                      class="text-red-600 focus:text-red-600 focus:bg-red-50"
                    >
                      <Trash class="mr-2 h-4 w-4" />
                      Excluir
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </TableCell>
            </TableRow>

            <template v-if="isLoading">
              <TableRow v-for="i in 5" :key="i">
                <TableCell v-for="j in visibleTableColumns.length" :key="i">
                  <Skeleton :key="j" class="h-4 w-full bg-gray-300 my-1" />
                </TableCell>
              </TableRow>
            </template>

            <template
              v-if="!isLoading && (!protectionLists || !protectionLists.length)"
            >
              <CustomTableEmpty :colspan="visibleTableColumns.length" title="Nenhum registro encontrado" />
            </template>
          </TableBody>
        </Table>

        <CustomPagination
          :select-page="fetchProtectionLists"
          :pages="pages"
          :per_pages="perPage"
          @update:perPages="(value) => (perPage = value)"
        />
      </CardContent>
    </Card>

    <EditDialogComponent
      ref="editDialogRef"
      :row="selectedRow"
      :reload="fetchProtectionLists"
    />
    <DestroyDialogComponent
      ref="destroyDialogRef"
      :destroy="destroy"
      :row="selectedRow"
      :reload="fetchProtectionLists"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, reactive, watch, nextTick } from "vue";
import { toast } from "vue-sonner";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import { useAuthStore } from "@/stores/auth";
import ProtectionLists from "@/services/protectionLists";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import ColumnVisibilityToggle from "@/components/custom/ColumnVisibilityToggle.vue";
import CreateDialogComponent from "@/components/protection-lists/CreateDialogComponent.vue";
import EditDialogComponent from "@/components/protection-lists/EditDialogComponent.vue";
import DestroyDialogComponent from "@/components/custom/DestroyDialogComponent.vue";
import DateRangePicker from "@/components/custom/DateRangePicker.vue";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreHorizontal,
  Pencil,
  Trash,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Eye,
} from "lucide-vue-next";


const workspaceStore = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();
const authStore = useAuthStore();
const hasPermission = (permissionName: string) =>
  Boolean((authStore.user as any)?.roles?.some((role: any) =>
    role.permissions?.some((permission: any) => permission.name === permissionName),
  ));
const canAccessClientManagement = ref(
  hasPermission("access-to-client-management"),
);
const canCreate = hasPermission("protection-list-create");
const canDelete = hasPermission("protection-list-delete");
const protectionLists = ref([]);
const isLoading = ref(true);

const tableColumns = [
  { id: "jogador", label: "Jogador" },
  { id: "tipo", label: "Tipo" },
  { id: "movimentacao", label: "Movimentação" },
  { id: "canal", label: "Canal" },
  { id: "periodo", label: "Período" },
  { id: "status", label: "Status" },
  { id: "criadoEm", label: "Criado em" },
  { id: "acoes", label: "Ações" },
];
const columnVisibility = ref<Record<string, boolean>>({});
const visibleTableColumns = computed(() =>
  tableColumns.filter((c) => columnVisibility.value[c.id] !== false)
);
const perPage = ref(15);
const pages = ref({
  current: 1,
  last: 1,
  total: 0,
});

const selectedRange = ref({ start: undefined, end: undefined });
const selectedRow = ref<any>(null);
const editDialogRef = ref<any>(null);
const destroyDialogRef = ref<any>(null);

const eventTypeMap = {
  forced: "Forçada",
  exclusion: "Exclusão",
  temp_suspension: "Suspensão Temporária",
};

const dispatchTypeMap = {
  LP_ENTERED: "Bloqueado",
  LP_EXITED: "Desbloqueado",
  LP_UPDATED: "Atualizando",
};

const filters = reactive({
  player_name: "",
  event_type: "",
  channel: "",
  orderBy: "created_at",
  orderDirection: "",
});

const openEdit = (row: any) => {
  selectedRow.value = row;
  setTimeout(() => {
    editDialogRef.value?.openDialog();
  }, 200);
};

const openDestroy = (row: any) => {
  selectedRow.value = row;
  setTimeout(() => {
    destroyDialogRef.value?.openDialog();
  }, 200);
};

const toggleSort = () => {
  if (filters.orderDirection === "") {
    filters.orderDirection = "asc";
  } else if (filters.orderDirection === "asc") {
    filters.orderDirection = "desc";
  } else {
    filters.orderDirection = "";
  }
  fetchProtectionLists(1);
};

const fetchProtectionLists = async (page = 1) => {
  const filterId = workspaceStore.filterId;
  if (!filterId) {
    protectionLists.value = [];
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  try {
    const params = {
      filter_id: filterId,
      page,
      per_page: perPage.value,
      ...filters,
      start_date: selectedRange.value.start?.toString(),
      end_date: selectedRange.value.end?.toString(),
    };

    Object.keys(params).forEach((key) => {
      if (
        params[key] === "" ||
        params[key] === null ||
        params[key] === undefined
      ) {
        delete params[key];
      }
    });

    const response = await ProtectionLists.index(params);

    protectionLists.value = response.data;
    pages.value = {
      current: response.current_page,
      last: response.last_page,
      total: response.total,
    };
  } catch (error) {
    toast.error("Erro", { description: "Erro ao carregar os dados." });
  } finally {
    isLoading.value = false;
  }
};

const destroy = async (id: number) => {
  try {
    await ProtectionLists.destroy(id);
  } catch (error) {
    toast.error("Erro", { description: "Erro ao remover os dados." });
  }
};

const clearFilters = () => {
  filters.player_name = "";
  filters.event_type = "";
  filters.channel = "";
  filters.orderDirection = "";
  selectedRange.value = { start: undefined, end: undefined };
  fetchProtectionLists(1);
};

watch(selectedRange, () => {
  if (selectedRange.value.start && selectedRange.value.end) {
    fetchProtectionLists(1);
  }
});

onMounted(async () => {
  await fetchProtectionLists();
});

onWorkspaceChange(() => fetchProtectionLists(1));

useScreenContext(
  "Tela de listas de proteção - Gerencia listas de proteção",
  () => ({
    "project_id": workspaceStore.activeGroupProject?.id ?? "",
    "start_date": selectedRange.value.start?.toString(),
    "end_date": selectedRange.value.end?.toString(),
    "page": pages.value.current,
    "last_page": pages.value.last,
    "per_page": perPage.value,
    "player_name": filters.player_name,
    "event_type": filters.event_type,
    "channel": filters.channel,
    "orderBy": filters.orderBy,
    "orderDirection": filters.orderDirection || "default",
  }),
  "/v1/protection-lists"
);
</script>
