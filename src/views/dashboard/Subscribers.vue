<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Usuários Assinantes</h2>
        <p class="text-muted-foreground">
          Modifique as configurações de serviços sobre usuários que possuem um projeto vinculado
        </p>
      </div>
      <div class="flex flex-col justify-end sm:flex-row gap-2 w-full">
      </div>
    </div>

    <Card>
      <CardContent class="py-4 flex flex-col gap-4">
        <div class="flex justify-end mb-2">
          <ColumnVisibilityToggle v-model="columnVisibility" :columns="tableColumns" />
        </div>
        <Table class="w-full'">
          <TableHeader>
            <TableRow>
              <TableHead v-if="columnVisibility.nome !== false">Nome</TableHead>
              <TableHead v-if="columnVisibility.email !== false">Email</TableHead>
              <TableHead v-if="columnVisibility.workspaces !== false" class="text-right">Workspaces</TableHead>
              <TableHead v-if="columnVisibility.planoServico !== false" class="text-right">Plano/Serviço</TableHead>
              <TableHead v-if="columnVisibility.acoes !== false" class="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            <TableRow v-for="row in users" :key="row.id">
              <TableCell v-if="columnVisibility.nome !== false">
                {{ row.first_name }} {{ row.last_name }}
              </TableCell>
              <TableCell v-if="columnVisibility.email !== false">
                {{ row.email }}
              </TableCell>
              <TableCell v-if="columnVisibility.workspaces !== false" class="text-right">
                <Badge variant="outline">
                  {{ row.projects_count }} workspaces
                </Badge>
              </TableCell>
              <TableCell v-if="columnVisibility.planoServico !== false" class="text-right">
                <Badge variant="outline" v-if="row.service">
                  {{ row.service.name }}
                </Badge>
                <span v-else>
                  -
                </span>
              </TableCell>
              <TableCell v-if="columnVisibility.acoes !== false" class="text-right flex flex-row justify-end gap-2">
                <ToggleAvailableComponent :row="row" :reload="fetchUsers" />
                <SettingsDialogComponent :reload="fetchUsers" :row="row" />
                <ServiceDialogComponent :reload="fetchUsers" :row="row" />
              </TableCell>
            </TableRow>
            <CustomTableEmpty v-if="!isLoading && !users.length" :colspan="visibleTableColumns.length" title="Nenhum assinante encontrado" />
          </TableBody>
        </Table>

        <CustomPagination
          :select-page="fetchUsers"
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
import { useScreenContext } from "@/composables/useScreenContext";
import { Card, CardContent } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import Users from "@/services/users";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import ServiceDialogComponent from "@/components/subscribers/ServiceDialogComponent.vue";
import SettingsDialogComponent from "@/components/subscribers/SettingsDialogComponent.vue";
import ToggleAvailableComponent from "@/components/subscribers/ToggleAvailableComponent.vue";
import ColumnVisibilityToggle from "@/components/custom/ColumnVisibilityToggle.vue";

const tableColumns = [
  { id: "nome", label: "Nome" },
  { id: "email", label: "Email" },
  { id: "workspaces", label: "Workspaces" },
  { id: "planoServico", label: "Plano/Serviço" },
  { id: "acoes", label: "Ações" },
];
const columnVisibility = ref<Record<string, boolean>>({});
const visibleTableColumns = computed(() =>
  tableColumns.filter((c) => columnVisibility.value[c.id] !== false)
);

type User = {
  id: string;
  service_id: number | null
  first_name: string;
  last_name: string;
  email: string;
  debit_in: string | null
  expires_on: string | null
  day_to_debit: number | null
  projects_count: number
  service: {
    id: number
    name: string
  } | null
}

const users = ref<User[]>([]);
const isLoading = ref(true);
const pages = ref({
  current: 1,
  last: 0,
  total: 0,
});
const perPage = ref(20);

const fetchUsers = async (params = {}) => {
  try {
    const data = await Users.withProjects(params);

    users.value = data.data;
    pages.value = {
      current: data.current_page,
      last: data.last_page,
      total: data.total,
    };
  } catch (e) {
    console.error(e)
  } finally {
    isLoading.value = false;
  }
}

// Screen Context
useScreenContext("Usuários Assinantes", () => ({
  "page": pages.value.current,
  "per_page": perPage.value,
}), "/v1/users/with-projects");

onMounted(async () => {
  isLoading.value = true
  await fetchUsers()
  isLoading.value = false
});
</script>
