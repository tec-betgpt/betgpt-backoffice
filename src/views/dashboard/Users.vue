<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Usuários</h2>
        <p class="text-muted-foreground">
          Liste, edite, gerencie usuários e altere status.
        </p>
      </div>
      <div class="flex flex-col justify-end sm:flex-row gap-2 w-full">
        <Button class="bg-yellow-400" @click="openCreateModal">
          <Plus />
          Novo Usuário
        </Button>
      </div>
    </div>

    <Card>
      <CardContent class="py-4 flex flex-col gap-4">
        <CustomDataTable
          :loading="isLoading"
          :columns="columns"
          :data="users"
          :update-text="setSearch"
          :find="fetchUsersAndProjects"
          :search-fields="[
            { key: 'name', placeholder: 'Buscar por nome do usuário...' },
          ]"
        >
          <div class="flex items-center gap-2">
            <Label>Acesso</Label>
            <Select v-model="accessFilter">
              <SelectTrigger class="w-[180px]">
                <SelectValue placeholder="Acesso" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="member">Membro</SelectItem>
                <SelectItem value="client">Cliente</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="flex items-center gap-2">
            <Label>Status</Label>
            <Select v-model="statusFilter">
              <SelectTrigger class="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="active">Ativo</SelectItem>
                <SelectItem value="inactive">Inativo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CustomDataTable>

        <CustomPagination
          :select-page="fetchUsersAndProjects"
          :pages="pages"
          :per-pages="perPage"
          @update:perPages="(value) => (perPage = value)"
        />
      </CardContent>
    </Card>

    <Dialog v-model:open="showModal">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {{ isEditing ? "Editar Usuário" : "Novo Usuário" }}
          </DialogTitle>
          <DialogDescription>
            {{
              isEditing
                ? "Edite as informações do usuário"
                : "Crie um novo usuário"
            }}
          </DialogDescription>
        </DialogHeader>
        <form @submit.prevent="isEditing ? updateUser() : createUser()">
          <div class="grid gap-4 py-4">
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="first_name">Nome</Label>
              <Input
                id="first_name"
                v-model="form.first_name"
                placeholder="Digite o primeiro nome"
                class="col-span-3"
                required
              />
            </div>
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="last_name">Sobrenome</Label>
              <Input
                id="last_name"
                v-model="form.last_name"
                placeholder="Digite o sobrenome"
                class="col-span-3"
                required
              />
            </div>
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="email">Email</Label>
              <Input
                id="email"
                v-model="form.email"
                placeholder="Digite o email"
                class="col-span-3"
                required
              />
            </div>
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="email">Documento</Label>
              <Input
                id="document_number"
                v-model="form.document_number"
                placeholder="Digite o CPF ou CNPJ"
                class="col-span-3"
              />
            </div>
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="access_type">Pessoa</Label>
              <Select id="access_type" v-model="form.kind_person">
                <SelectTrigger class="col-span-3">
                  <SelectValue placeholder="Selecione um tipo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PF">Física</SelectItem>
                  <SelectItem value="PJ">Jurídica</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="access_type">Acesso</Label>
              <Select id="access_type" v-model="form.access_type">
                <SelectTrigger class="col-span-3">
                  <SelectValue placeholder="Selecione um perfil" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="client">Cliente</SelectItem>
                  <SelectItem value="member">Membro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div
              class="grid grid-cols-4 gap-4"
              v-if="form.access_type === 'member'"
            >
              <Label>Perfil</Label>
              <div class="space-y-2 max-h-72 overflow-y-auto col-span-3">
                <div
                  v-for="role in globalRoles"
                  :key="role.id"
                  class="flex items-center"
                >
                  <Checkbox
                    :checked="
                      form.admin_roles && form.admin_roles.includes(role.name)
                    "
                    @update:checked="onProfileCheckboxChange(role.name, $event)"
                    :id="'role-' + role.name"
                  />
                  <Label class="ml-2 font-normal" :for="'role-' + role.name">
                    {{ role.title ? role.title : $t("role-" + role.name) }}
                  </Label>
                </div>
              </div>
            </div>
            <div
              class="grid grid-cols-4 gap-4"
              v-if="form.access_type === 'client'"
            >
              <Label>Projetos e Perfis</Label>
              <div class="space-y-2 max-h-72 overflow-y-auto col-span-3">
                <div
                  v-for="project in projects"
                  :key="project.id"
                  class="space-y-2"
                >
                  <div class="flex items-center">
                    <Checkbox
                      :checked="isProjectSelected(project.id)"
                      @update:checked="toggleProject(project.id, $event)"
                      :id="'project-' + project.id"
                    />
                    <Label
                      class="ml-2 font-medium"
                      :for="'project-' + project.id"
                    >
                      {{ project.name }}
                    </Label>
                  </div>

                  <div
                    v-if="isProjectSelected(project.id)"
                    class="ml-6 space-y-2"
                  >
                    <div
                      v-for="role in getProjectRoles(project.id)"
                      :key="role.id"
                      class="flex items-center"
                    >
                      <Checkbox
                        :checked="isRoleSelected(project.id, role.name)"
                        @update:checked="
                          toggleRole(project.id, role.name, $event)
                        "
                        :id="'project-' + project.id + '-role-' + role.name"
                      />
                      <Label
                        class="ml-2 font-normal"
                        :for="'project-' + project.id + '-role-' + role.name"
                      >
                        {{ role.title || $t("role-" + role.name) }}
                      </Label>
                    </div>

                    <div
                      v-if="projectEntry(project.id)?.onboarding"
                      class="mt-1 space-y-2 rounded-md border border-dashed p-2.5"
                    >
                      <p class="text-xs font-semibold text-muted-foreground">Primeiro acesso</p>
                      <p
                        v-if="projectEntry(project.id).onboarding.completed_at"
                        class="text-xs text-green-700"
                      >
                        ✓ Concluído em {{ moment(projectEntry(project.id).onboarding.completed_at).format("DD/MM/YYYY") }}
                      </p>
                      <template v-else>
                        <div class="flex items-start">
                          <Checkbox
                            :id="'project-' + project.id + '-pay'"
                            :checked="projectEntry(project.id).onboarding.require_payment"
                            @update:checked="setOnboarding(project.id, 'require_payment', $event)"
                          />
                          <Label class="ml-2 font-normal leading-snug" :for="'project-' + project.id + '-pay'">
                            Exigir pagamento do setup
                            <span class="block text-xs text-muted-foreground">
                              O cliente paga antes de entrar e vira o pagante do workspace.
                            </span>
                          </Label>
                        </div>
                        <div
                          v-if="projectEntry(project.id).onboarding.require_payment"
                          class="ml-6 grid grid-cols-2 gap-2"
                        >
                          <Select
                            :model-value="projectEntry(project.id).onboarding.service_id ? String(projectEntry(project.id).onboarding.service_id) : undefined"
                            @update:model-value="choosePlan(project.id, $event)"
                          >
                            <SelectTrigger class="col-span-2 h-8 text-xs">
                              <SelectValue placeholder="Plano" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem v-for="plan in plans" :key="plan.id" :value="String(plan.id)">
                                {{ plan.name }}
                              </SelectItem>
                            </SelectContent>
                          </Select>
                          <div class="grid gap-1">
                            <span class="text-[11px] text-muted-foreground">Setup (R$)</span>
                            <Input
                              v-model.number="projectEntry(project.id).onboarding.setup_fee"
                              type="number" min="0" step="0.01" class="h-8 text-xs"
                            />
                          </div>
                          <div class="grid gap-1">
                            <span class="text-[11px] text-muted-foreground">Recorrência a cada 30 dias (R$)</span>
                            <Input
                              v-model.number="projectEntry(project.id).onboarding.recurring_fee"
                              type="number" min="0" step="0.01" class="h-8 text-xs"
                            />
                          </div>
                          <p v-if="!form.document_number" class="col-span-2 text-[11px] text-amber-700">
                            Preencha o documento do cliente: o PIX precisa de CPF ou CNPJ.
                          </p>
                        </div>
                        <div class="flex items-start">
                          <Checkbox
                            :id="'project-' + project.id + '-reg'"
                            :checked="projectEntry(project.id).onboarding.require_registration"
                            @update:checked="setOnboarding(project.id, 'require_registration', $event)"
                          />
                          <Label class="ml-2 font-normal leading-snug" :for="'project-' + project.id + '-reg'">
                            Exigir cadastro da empresa
                            <span class="block text-xs text-muted-foreground">
                              CNPJ, endereço e representante legal antes de liberar.
                            </span>
                          </Label>
                        </div>
                      </template>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter class="pt-2">
              <Button variant="ghost" @click="cancel"> Cancelar </Button>
              <Button
                class="bg-yellow-300"
                type="submit"
                :disabled="isProcessing"
              >
                <LucideSpinner v-if="isProcessing" class="animate-spin" />
                {{
                  isProcessing
                    ? "Carregando..."
                    : isEditing
                      ? "Salvar"
                      : "Criar Usuário"
                }}
              </Button>
            </DialogFooter>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, h, watch, computed } from "vue";
import { toast } from "vue-sonner";
import { Badge } from "@/components/ui/badge";
import { rolesForProject } from "@/lib/projectRoles";
import { Button } from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, ChevronDown, ArrowDown, ArrowUp, Plus, ChevronsUpDown } from 'lucide-vue-next'
import { Loader2 as LucideSpinner } from "lucide-vue-next";
import Users from "@/services/users";
import Projects from "@/services/projects";
import Billing, { type BillingPlan } from "@/services/billing";
import { createColumnHelper } from "@tanstack/vue-table";
import CustomDataTable from "@/components/custom/CustomDataTable.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import { useWorkspaceStore } from "@/stores/workspace";
import { useScreenContext } from "@/composables/useScreenContext";
import { useAuthStore } from "@/stores/auth";
import { useRouter } from "vue-router";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import moment from "moment";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const processingAction = ref(null);
const users = ref<User[]>([]);
const projects = ref<any[]>([]);
const plans = ref<BillingPlan[]>([]);
const roles = ref([]);
const isLoading = ref(true);
const isProcessing = ref(false);
const showModal = ref(false);
const isEditing = ref(false);
const processingStatusId = ref(null);
const form = ref({
  id: null,
  first_name: "",
  last_name: "",
  email: "",
  access_type: "client",
  roles: [],
  projects: [],
  kind_person: "PF",
  document_number: "",
  filter_id: null,
});
const pages = ref({
  current: 1,
  last: 0,
  total: 0,
});
const perPage = ref(10);
const workspaceStore = useWorkspaceStore();
const authStore = useAuthStore();
const router = useRouter();
const hasProprietorRole = computed(
  () =>
    authStore.user?.roles?.some((r: { name: string }) => r.name === "member-proprietor") ??
    false,
);
const hasPermission = (permissionName: string) =>
  Boolean(
    (authStore.user as any)?.roles?.some((role: any) =>
      role.permissions?.some(
        (permission: any) => permission.name === permissionName,
      ),
    ),
  );
const activeGroupProjectId = workspaceStore.activeGroupProject?.id ?? null;

if (activeGroupProjectId) {
  form.value.filter_id = activeGroupProjectId;
}

const accessFilter = ref<string>("all");
const statusFilter = ref<string>("active");
const accessQuery = computed<string[]>(() =>
  accessFilter.value === "all" ? ["client", "member"] : [accessFilter.value],
);
const statusQuery = computed<string[]>(() =>
  statusFilter.value === "all" ? ["active", "inactive"] : [statusFilter.value],
);
watch(statusFilter, () => {
  fetchUsersAndProjects(1);
});
watch(accessFilter, () => {
  fetchUsersAndProjects(1);
});
watch(
  () => form.value.access_type,
  (newVal, oldVal) => {
    if (newVal !== oldVal) {
      form.value.roles = [];
    }
  },
);
const globalRoles = computed(() => {
  return roles.value.filter((role) => role.scope_access === "member");
});
const onProfileCheckboxChange = (roleId, checked) => {
  if (checked) {
    form.value.admin_roles.push(roleId);
  } else {
    form.value.admin_roles = form.value.admin_roles.filter(
      (id) => id !== roleId,
    );
  }
};

const isProjectSelected = (projectId: number) => {
  return (
    form.value.projects?.some((p) => p.id === projectId && p.selected) || false
  );
};
const toggleProject = (projectId: number, checked: boolean) => {
  if (!Array.isArray(form.value.projects)) {
    form.value.projects = [];
  }

  let projectEntry = form.value.projects.find((p) => p.id === projectId);

  if (checked) {
    if (!projectEntry) {
      form.value.projects.push({
        id: projectId,
        selected: true,
        roles: [],
        onboarding: emptyOnboarding(),
      });
    } else {
      projectEntry.selected = true;
    }
  } else {
    if (projectEntry) {
      projectEntry.selected = false;
      projectEntry.roles = [];
    }
  }
};

const getProjectRoles = (projectId: number) => {
  return Array.isArray(roles.value) ? rolesForProject(roles.value, projectId) : [];
};

const isRoleSelected = (projectId: number, roleName: string) => {
  if (!Array.isArray(form.value.projects)) return false;

  const project = form.value.projects.find((p) => p.id === projectId);

  return project ? project.roles.includes(roleName) : false;
};

const toggleRole = (projectId: number, roleName: string, checked: boolean) => {
  if (!Array.isArray(form.value.projects)) return;

  const projectEntry = form.value.projects.find((p) => p.id === projectId);

  if (!projectEntry) return;

  if (!Array.isArray(projectEntry.roles)) {
    projectEntry.roles = [];
  }

  if (checked) {
    if (!projectEntry.roles.includes(roleName)) {
      projectEntry.roles.push(roleName);
    }
  } else {
    projectEntry.roles = projectEntry.roles.filter((r) => r !== roleName);
  }
};

const fetchUsersAndProjects = async (current = pages.value.current) => {
  isLoading.value = true;

  try {
    const searchParams = Object.keys(searchValues.value).reduce(
      (acc, key) => {
        acc[key] = searchValues.value[key];
        return acc;
      },
      {} as Record<string, string>,
    );

    const [userResponse, projectResponse] = await Promise.all([
      Users.index({
        page: current,
        filter_id: form.value.filter_id,
        ...searchParams,
        status: statusQuery.value,
        orderBy: order.value,
        orderDirection: direction.value ? "asc" : "desc",
        access: accessQuery.value,
        per_page: perPage.value,
      }),
      Projects.index({}),
    ]);
    users.value = userResponse.data.users;
    roles.value = userResponse.data.roles;
    pages.value = {
      current: userResponse.data.pagination.current_page,
      last: userResponse.data.pagination.last_page,
      total: userResponse.data.pagination.total,
    };

    projects.value = projectResponse.data;
  } catch (error) {
    toast.error("Erro", { description: "Erro ao carregar os dados." });
  }

  isLoading.value = false;
};

watch(perPage, () => fetchUsersAndProjects(1));

const openEditModal = (user: any) => {
  const projectsWithRoles = projects.value
    .filter((project) => user.project_ids.includes(project.id))
    .map((project) => ({
      id: project.id,
      selected: true,
      roles: user.projects
        .filter((p) => p.id === project.id || project.access_type === "client")
        .flatMap((p) => p.roles),
      onboarding: {
        ...emptyOnboarding(),
        ...(user.projects.find((p) => p.id === project.id)?.onboarding ?? {}),
      },
    }));
  form.value = {
    ...user,
    access_type: user.access_type,
    projects: projectsWithRoles,
  };

  isEditing.value = true;
  showModal.value = true;
};

const openCreateModal = () => {
  form.value = {
    ...form.value,
    id: null,
    first_name: "",
    last_name: "",
    email: "",
    access_type: "client",
    kind_person: "PF",
    document_number: "",
    roles: [],
    projects: [],
  };
  isEditing.value = false;
  showModal.value = true;
};

const emptyOnboarding = () => ({
  require_payment: false,
  require_registration: false,
  service_id: null as number | null,
  setup_fee: null as number | null,
  recurring_fee: null as number | null,
  completed_at: null as string | null,
});

const projectEntry = (projectId: number): any =>
  form.value.projects?.find((p: any) => p.id === projectId && p.selected);

const setOnboarding = (projectId: number, key: "require_payment" | "require_registration", value: boolean) => {
  const entry = projectEntry(projectId);
  if (!entry) return;
  entry.onboarding ??= emptyOnboarding();
  entry.onboarding[key] = !!value;

  if (key === "require_payment" && value && !entry.onboarding.service_id && plans.value.length === 1) {
    choosePlan(projectId, String(plans.value[0].id));
  }
};

const choosePlan = (projectId: number, planId: any) => {
  const entry = projectEntry(projectId);
  const plan = plans.value.find((p) => String(p.id) === String(planId));
  if (!entry || !plan) return;
  entry.onboarding.service_id = plan.id;
  entry.onboarding.setup_fee = Number(plan.setup_fee ?? plan.monthly_fee ?? 0);
  entry.onboarding.recurring_fee = Number(plan.monthly_fee ?? 0);
};

const loadPlans = async () => {
  try {
    plans.value = (await Billing.plans()).filter((p) => !!p.is_active);
  } catch {
    plans.value = [];
  }
};

const getServerErrorMessage = (error: any, fallback: string) => {
  const data = error?.response?.data;
  if (data?.message) return data.message;
  const errors = data?.errors;
  if (errors && typeof errors === "object") {
    const fields = Object.values(errors).flat().map(String);
    if (fields.length) return fields.join(" ");
  }
  return fallback;
};

const createUser = async () => {
  isProcessing.value = true;

  try {
    const data = await Users.storeUser(form.value);

    users.value.push(data.data);
    toast.success("Sucesso", { description: "Usuário criado com sucesso." });
    showModal.value = false;
  } catch (error: any) {
    if (error?.response?.status === 422 && error?.response?.data?.errors) return;
    toast.error("Erro", {
      description: getServerErrorMessage(error, "Erro ao criar o usuário."),
    });
  } finally {
    await fetchUsersAndProjects();
  }

  isProcessing.value = false;
};

const updateUser = async () => {
  isProcessing.value = true;

  try {
    const data = await Users.updateUser(form.value.id, form.value);
    const index = users.value.findIndex((u) => u.id === form.value.id);

    users.value[index] = data.data;
    toast.success("Sucesso", { description: "Usuário atualizado com sucesso." });
    showModal.value = false;
  } catch (error: any) {
    if (error?.response?.status === 422 && error?.response?.data?.errors) return;
    toast.error("Erro", {
      description: getServerErrorMessage(error, "Erro ao atualizar o usuário."),
    });
  } finally {
    isProcessing.value = false;
    await fetchUsersAndProjects();
  }
};

const resetPassword = async (user) => {
  processingAction.value = `reset-${user.id}`;

  try {
    await Users.resetPassword(user.id);

    toast.success("Senha Resetada", { description: `Uma nova senha foi enviada para o email de ${user.first_name} ${user.last_name}.` });
  } catch (error) {
    toast.error("Erro", { description: "Não foi possível resetar a senha. Tente novamente." });
  }

  processingAction.value = null;
};

const toggleStatus = async (user) => {
  processingAction.value = `status-${user.id}`;

  try {
    await Users.toggleUser(user.id);
    const currentStatus = getStatus(user);
    const newStatus = currentStatus === "active" ? "inactive" : "active";

    user.statuses[0].name = newStatus;
    toast.success("Sucesso", { description: `Usuário ${
        newStatus === "active" ? "ativado" : "inativado"
      } com sucesso.` });
  } catch (_) {
    toast.error("Erro", { description: "Erro ao alterar o status do usuário." });
  }

  processingAction.value = null;
};

const getStatus = (user) => {
  return user.statuses?.[0]?.name || "inactive";
};

const simulateClient = async (user) => {
  processingAction.value = `impersonate-${user.id}`;
  try {
    const res = await Users.impersonate(user.id);
    const inner = res.data;
    if (inner?.token && inner?.user) {
      authStore.saveAdminSessionBackup();
      localStorage.setItem(
        "impersonation_handoff",
        JSON.stringify({ token: inner.token, user: inner.user }),
      );
      window.open(
        router.resolve({ name: "home" }).href,
        "_blank",
        "noopener,noreferrer",
      );
      toast.success("Simulação iniciada", { description: "Uma nova aba foi aberta com o acesso deste usuário." });
    }
  } catch {
    toast.error("Erro", { description: "Não foi possível simular o acesso deste usuário." });
  } finally {
    processingAction.value = null;
  }
};

const removeTwoFactor = async (user) => {
  processingAction.value = `2fa-${user.id}`;

  try {
    await Users.removeTwoFactor(user.id);

    toast.success("Sucesso", { description: "2FA removido com sucesso." });

    await fetchUsersAndProjects();
  } catch {
    toast.error("Erro", { description: "Não foi possível remover o 2FA." });
  }

  processingAction.value = null;
};

onMounted(() => {
  fetchUsersAndProjects();
  loadPlans();
});



const searchValues = ref<Record<string, string>>({});
const setSearch = (values: Record<string, string>) => {
  searchValues.value = values;
};

const cancel = (e: Event) => {
  e.preventDefault();
  showModal.value = false;
};

const order = ref();
const direction = ref(false);
const columnHelper = createColumnHelper<User>();
function createHeaderButton(label: string, columnKey: string) {
  return h(
    Button,
    {
      variant: order.value === columnKey ? "default" : "ghost",
      onClick: () => {
        order.value = columnKey;
        direction.value = !direction.value;
        fetchUsersAndProjects();
      },
      class: "text-pretty p-0 text-left hover:bg-transparent",
    },
    () => [
      label,
      h(
        order.value === columnKey
          ? direction.value
            ? ArrowDown
            : ArrowUp
          : ChevronsUpDown,
        { class: "" },
      ),
    ],
  );
}
const columns = [
  columnHelper.accessor("photo", {
    header: () => "Perfil",
    cell: ({ row }) =>
      h(
        h(Avatar, { class: "h-10 w-10 rounded-lg" }, [
          h(AvatarImage, { src: row.getValue("photo") || undefined }),
          h(
            AvatarFallback,
            { class: "p-10 rounded-lg" },
            row.original.first_name.charAt(0) +
              row.original.last_name.charAt(0),
          ),
        ]),
      ),
  }),
  columnHelper.accessor("first_name", {
    header({ column }) {
      return createHeaderButton("Nome", "first_name");
    },
    cell: ({ row }) =>
      h(
        "div",
        { class: "capitalize" },
        `${row.getValue("first_name")} ${row.original.last_name}`,
      ),
  }),
  columnHelper.accessor("email", {
    header({ column }) {
      return "Email";
    },
    cell: ({ row }) => h("div", {}, row.getValue("email")),
  }),
  columnHelper.accessor("statuses", {
    header({ column }) {
      return "Status";
    },
    cell: ({ row }) =>
      h(
        "div",
        { class: "capitalize" },
        processingStatusId.value === row.id
          ? h(LucideSpinner, { class: "mr-2 h-4 w-4 animate-spin" })
          : h(
              Badge,
              {
                variant:
                  row.getValue("statuses")?.[0]?.name === "active"
                    ? "default"
                    : "destructive",
                class: "shadow-none",
              },
              row.getValue("statuses")?.[0]?.name === "active"
                ? "Ativo"
                : "Inativo",
            ),
      ),
  }),
  columnHelper.accessor("auth2fa", {
    header({ column }) {
      return "2FA";
    },
    cell: ({ row }) => {
      const is = row.getValue("auth2fa");
      return h(
        "div",
        { class: "capitalize" },
        is && is !== "pending"
          ? h(
              Badge,
              { variant: "default", class: "bg-green-500 shadow-none" },
              "Habilitado",
            )
          : h(
              Badge,
              { variant: "destructive", class: "shadow-none" },
              "Desabilitado",
            ),
      );
    },
  }),
  columnHelper.accessor("access_type", {
    header({ column }) {
      return "Acesso";
    },
    cell: ({ row }) =>
      h(
        "div",
        { class: "capitalize" },
        row.getValue("access_type") == "member" ? "Membro" : "Cliente",
      ),
  }),
  columnHelper.accessor("last_login_at", {
    header({ column }) {
      return "Último Login";
    },
    cell: ({ row }) =>
      h(
        "div",
        { class: "capitalize" },
        row.getValue("last_login_at")
          ? moment(row.getValue("last_login_at"))
              .format("DD/MM/YYYY HH:mm")
              .concat("h")
          : "-",
      ),
  }),

  columnHelper.display({
    id: "actions",
    header({ column }) {
      return "Ações";
    },
    cell: ({ row, table }) => {
      return h(DropdownMenu, {}, [
        h(
          DropdownMenuTrigger,
          { asChild: true },
          h(
            Button,
            { size: "icon", variant: "ghost", disabled: isProcessing.value },
            [
              h(MoreHorizontal, { class: "h-4 w-4" }),
              h("span", { class: "sr-only" }, () => "Ações"),
            ],
          ),
        ),
        h(DropdownMenuContent, { align: "end" }, [
          h(DropdownMenuLabel, {}, () => "Ações"),
          h(DropdownMenuSeparator, {}),
          h(
            DropdownMenuItem,
            {
              onClick: () => {
                const project = row.original;
                openEditModal(project);
              },
            },
            "Editar",
          ),
          ...(hasProprietorRole.value &&
          ["client", "member"].includes(row.original.access_type)
            ? [
                h(
                  DropdownMenuItem,
                  {
                    onClick: () => simulateClient(row.original),
                    disabled:
                      processingAction.value === `impersonate-${row.original.id}`,
                  },
                  processingAction.value === `impersonate-${row.original.id}`
                    ? h("div", { class: "flex items-center" }, [
                        h(LucideSpinner, {
                          class: "mr-2 h-4 w-4 animate-spin",
                        }),
                        "Abrindo acesso...",
                      ])
                    : "Simular Acesso",
                ),
              ]
            : []),
          h(
            DropdownMenuItem,
            {
              onMousedown: () => {
                const user = row.original; // Obtém o usuário da linha
                resetPassword(user);
              },
              disabled: processingAction.value === `reset-${row.id}`,
            },
            h(
              "div",
              { class: "flex items-center" },
              processingAction.value === `reset-${row.id}`
                ? [
                    h(LucideSpinner, {
                      class: "mr-2 h-4 w-4 animate-spin",
                    }),
                    "Resetando senha...",
                  ]
                : "Resetar Senha",
            ),
          ),
          ...(hasPermission("control-security") &&
          row.original.auth2fa &&
          row.original.auth2fa !== "pending"
            ? [
                h(
                  DropdownMenuItem,
                  {
                    onClick: () => removeTwoFactor(row.original),
                    disabled:
                      processingAction.value === `2fa-${row.original.id}`,
                  },
                  processingAction.value === `2fa-${row.original.id}`
                    ? h("div", { class: "flex items-center" }, [
                        h(LucideSpinner, {
                          class: "mr-2 h-4 w-4 animate-spin",
                        }),
                        "Removendo 2FA...",
                      ])
                    : "Remover 2FA",
                ),
              ]
            : []),
          h(
            DropdownMenuItem,
            {
              onMousedown: () => {
                const project = row.original;
                toggleStatus(project);
              },
              disabled: processingAction.value === `status-${row.id}`,
            },
            processingAction.value === `status-${row.id}`
              ? h(LucideSpinner, { class: "mr-2 h-4 w-4 animate-spin" })
              : h(
                  "div",
                  {},
                  row.getValue("statuses")?.[0]?.name === "active"
                    ? "Inativar"
                    : "Ativar",
                ),
          ),
        ]),
      ]);
    },
  }),
];
useScreenContext(
    "Tela de usuários - Lista todos os usuários do sistema",
    () => ({
      "access": accessFilter.value || "Todos",
      "status": statusFilter.value || "Todos",
      "orderBy": order.value || "Padrão",
      "orderDirection": direction.value ? "asc" : "desc",
      "page": pages.value.current,
      "last_page": pages.value.last,
      "per_page": perPage.value,
    }),
    "/v1/users"
);
interface Status {
  id: string; // ID do status
  name: string; // Nome do status (ex: 'Ativo', 'Inativo')
  reason?: string; // Rationale de inatividade (opcional)
  model_type?: string; // Tipos do modelo associado (ex: 'App\Models\User')
  model_id?: number; // ID do modelo associado
  created_at: string; // Tempo de criação (formato ISO 8601, ex: "2024-11-20T19:15:47Z")
  updated_at?: string; // Tempo de atualização (formato ISO 8601, ex: "2024-11-20T19:15:47Z")
}

type User = {
  id: string;
  photo: string | null;
  first_name: string;
  last_name: string;
  email: string;
  access_type: string;
  auth2fa: string | null;
  last_login_at: string | null;
  project_ids: number[];
  statuses: Status[];
};
</script>
