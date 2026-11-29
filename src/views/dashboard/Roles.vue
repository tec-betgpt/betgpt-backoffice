<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Perfis</h2>
        <p v-if="!clientView" class="text-muted-foreground">
          Liste, edite e gerencie perfis e suas permissões.
        </p>
        <p v-else class="text-muted-foreground">
          Perfis de acesso a este projeto. Os marcados como padrão são definidos pela Elevate e valem para todas as contas.
          <router-link
            v-if="isMember && !simulateClient"
            :to="{ name: 'roles' }"
            class="whitespace-nowrap font-medium text-primary hover:underline"
          >
            Editar padrões no Admin
          </router-link>
        </p>
      </div>
      <div class="flex flex-col justify-end sm:flex-row gap-2 w-full">
        <CreateDialogComponent :reload="fetchRoles" :client-scope="clientView" :simulate-client="simulateClient" />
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
              <TableHead v-if="showAccess">Acesso</TableHead>
              <TableHead v-if="columnVisibility.criadoEm !== false" class="text-right">Criado em</TableHead>
              <TableHead v-if="columnVisibility.ultimaAtualizacao !== false" class="text-right">Ultima atualização</TableHead>
              <TableHead v-if="columnVisibility.acoes !== false" class="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            <TableRow v-for="(row, index) in roles" :key="row.id">
              <TableCell v-if="columnVisibility.nome !== false">
                {{
                  row.title &&
                  String(row.title).trim() !== "" &&
                  String(row.title).trim() !== String(row.name)
                    ? row.title
                    : $t("role-" + row.name)
                }}
                <Badge v-if="clientView && isDefaultRole(row)" variant="outline" class="ml-2 font-normal text-muted-foreground">
                  Padrão Elevate
                </Badge>
              </TableCell>
              <TableCell v-if="showAccess">
                <Badge variant="secondary">
                  {{ $t("role-" + row.scope_access) }}
                </Badge>
              </TableCell>
              <TableCell v-if="columnVisibility.criadoEm !== false" class="text-right text-nowrap">
                {{ $moment(row.created_at).format('DD/MM/YYYY') }}
              </TableCell>
              <TableCell v-if="columnVisibility.ultimaAtualizacao !== false" class="text-right text-nowrap">
                {{ $moment(row.updated_at).format('DD/MM/YYYY') }}
              </TableCell>
              <TableCell v-if="columnVisibility.acoes !== false" class="text-right">
                <div class="gap-1 flex flex-nowrap justify-end">
                  <EditDialogComponent
                    v-if="!clientView || !isDefaultRole(row)"
                    :row="row"
                    :reload="fetchRoles"
                    :project-scope="clientView || row.scope_access === 'client'"
                    :simulate-client="simulateClient"
                  />
                </div>
              </TableCell>
            </TableRow>

            <template v-if="isLoading">
              <TableRow v-for="i in 5" :key="i">
                <TableCell v-for="column in visibleTableColumns" :key="column.id">
                  <Skeleton class="h-4 w-full bg-gray-300 my-1" />
                </TableCell>
              </TableRow>
            </template>

            <template v-if="!isLoading && (!roles || !roles.length)">
              <CustomTableEmpty :colspan="visibleTableColumns.length" title="Nenhum perfil encontrado" />
            </template>
          </TableBody>
        </Table>

        <CustomPagination
          :select-page="fetchRoles"
          :pages="pages"
          :per_pages="perPage"
          @update:perPages="args => perPage = args"
        />
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import { usePagination } from "@/composables/usePagination";
import Roles from '@/services/roles'
import type { Role } from '@/contracts/role'
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import CreateDialogComponent from "@/components/roles/CreateDialogComponent.vue";

import EditDialogComponent from "@/components/roles/EditDialogComponent.vue";
import {Card, CardContent} from "@/components/ui/card";
import ColumnVisibilityToggle from "@/components/custom/ColumnVisibilityToggle.vue";
import { useAuthStore } from "@/stores/auth";
import { useShellStore } from "@/stores/shell";

const route = useRoute();
const authStore = useAuthStore();
const shell = useShellStore();

const isMember = computed(() => authStore.user?.access_type === "member");
// No workspace (e para o cliente) só existem perfis de projeto; perfis e permissões de membro ficam no Admin.
const clientView = computed(() => !isMember.value || route.name === "workspace.roles");
const simulateClient = computed(() => isMember.value && route.name === "workspace.roles" && shell.viewAsClient);
const isDefaultRole = (role: Role) => Boolean(role.scope_default) || role.project_id == null;

const tableColumns = computed(() =>
  [
    { id: "nome", label: "Nome" },
    { id: "acesso", label: "Acesso" },
    { id: "criadoEm", label: "Criado em" },
    { id: "ultimaAtualizacao", label: "Ultima atualização" },
    { id: "acoes", label: "Ações" },
  ].filter((c) => !(clientView.value && c.id === "acesso")),
);
const columnVisibility = ref<Record<string, boolean>>({});
const visibleTableColumns = computed(() =>
  tableColumns.value.filter((c) => columnVisibility.value[c.id] !== false)
);
const showAccess = computed(() => !clientView.value && columnVisibility.value.acesso !== false);

const roles = ref<Role[]>([]);
const isLoading = ref(true);
const { pages, updateFromResponse } = usePagination();
const perPage = ref(10);
const { filterId: activeGroupProjectId, onWorkspaceChange } = useWorkspaceScope();

const fetchRoles = async (current = pages.value.current) => {
  if (!activeGroupProjectId.value) {
    isLoading.value = false;
    return;
  }
  try {
    const { data } = await Roles.index({
      page: current,
      filter_id: activeGroupProjectId.value,
      per_page: perPage.value,
      ...(clientView.value ? { access_type: "client" } : {}),
    });
    roles.value = data.roles;
    updateFromResponse(data.pagination);
  } catch (error) {
    toast.error("Erro", { description: "Erro ao carregar os dados." });
  }
}

onMounted(() => {
  isLoading.value = true;
  fetchRoles()
  isLoading.value = false;
});

onWorkspaceChange(() => {
  fetchRoles();
});

useScreenContext(
  "Tela de papéis - Gerencia papéis e permissões",
  () => ({
    "page": pages.value.current,
    "last_page": pages.value.last,
    "per_page": perPage.value,
  }),
  "/v1/roles"
);

watch(perPage,()=>fetchRoles(1));
</script>
