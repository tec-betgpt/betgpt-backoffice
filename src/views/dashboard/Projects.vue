<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Projetos</h2>
        <p class="text-muted-foreground">
          Gerencie seus projetos, altere status e edite informações.
        </p>
      </div>
      <div class="flex flex-col justify-end sm:flex-row gap-2 w-full">
        <Button @click="openCreateModal" class="bg-yellow-300">
          <Plus /> {{ isProcessing ? "Carregando..." : "Novo Projeto" }}
        </Button>
      </div>
    </div>

    <Card>
      <CardContent class="py-4">
        <CustomDataTable
          :loading="isLoading"
          :data="projects"
          :columns="columns"
          :update-text="setSearch"
          :find="fetchProjects"
          :search-fields="[
            { key: 'name', placeholder: 'Buscar por nome do projeto...' },
          ]"
        >
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <Button variant="outline" class="ml-auto">
                Status
                <ChevronDown class="ml-2 h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuCheckboxItem
                :model-value="statusFilter.includes('active')"
                @select.prevent
                @update:model-value="setStatus('active')"
                class="capitalize"
              >
                Ativo
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                :model-value="statusFilter.includes('inactive')"
                @select.prevent
                @update:model-value="setStatus('inactive')"
              >
                Inativo
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CustomDataTable>
        <CustomPagination
          :select-page="fetchProjects"
          :pages="pages"
          :per_pages="perPage"
          @update:perPages="args => perPage = args"
        />
      </CardContent>
    </Card>

    <Dialog :open="showModal">
      <DialogContent class="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {{ isEditing ? "Editar Projeto" : "Novo Projeto" }}
          </DialogTitle>
          <DialogDescription>
            {{ isEditing ? "Edite as informações do projeto selecionado." : "Preencha os detalhes para criar um novo projeto." }}
          </DialogDescription>
        </DialogHeader>
        <form @submit.prevent="isEditing ? updateProject() : createProject()">
          <div class="grid gap-4 py-4">
            <div class="grid grid-cols-4 items-center gap-4">
              <Label for="name">Nome do Projeto</Label>
              <Input
                id="name"
                v-model="form.name"
                placeholder="Digite o nome do projeto"
                class="col-span-3"
                required
              />
            </div>
            <div class="flex items-center gap-4">
              <Label for="picture">Logo do Projeto</Label>
              <Input id="picture" type="file" @change="handleFileChange" />
            </div>
            <p v-if="errorMessage" class="text-red-500">{{ errorMessage }}</p>
            <Label v-if="form.image">Logo Atual</Label>
            <img
              v-if="form.image"
              :src="imagePreview"
              class="w-full"
              alt="Pré-visualização da imagem"
            />
            <Label id="webhook">WebHook</Label>
            <Input  id="webhook" v-model="form.webhook_url"/>
            <div class="flex items-center space-x-2">
              <Checkbox id="sync_ga" v-model:checked="form.is_sync_google_analytics" />
              <Label for="sync_ga">Sincronizar anotações do Google Analytics</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="link" @click="cancel">
              Cancelar
            </Button>
            <Button
              type="submit"
              class="bg-yellow-400"
              :disabled="isProcessing || errorMessage !== ''"
            >
              <LucideSpinner
                  v-if="isProcessing"
                  class="mr-2 h-4 w-4 animate-spin"
              />
              {{
                isProcessing
                    ? "Carregando..."
                    : isEditing
                        ? "Salvar"
                        : "Criar Projeto"
              }}
            </Button>
          </DialogFooter>

        </form>
      </DialogContent>
    </Dialog>

    <ProjectOwnerDialog v-model:open="ownerOpen" :project="ownerProject" />
    <ProjectRegistrationDialog v-if="canSeeRegistration" v-model:open="registrationOpen" :project="registrationProject" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, h, watch, computed } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { toast } from "vue-sonner";
import { useAuthStore } from "@/stores/auth";
import { useScreenContext } from "@/composables/useScreenContext";
import { Badge } from "@/components/ui/badge";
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
import { MoreHorizontal, ChevronDown, ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-vue-next'
import { Loader2 as LucideSpinner, Plus, KeyIcon, UserRound, FileText } from "lucide-vue-next";
import { createColumnHelper } from "@tanstack/vue-table";
import CustomDataTable from "@/components/custom/CustomDataTable.vue";
import moment from "moment";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import Projects from '@/services/projects'
import type { ProjectListItem } from "@/contracts/project";
import {Dialog} from "@/components/ui/dialog";
import ProjectAvatar from "@/components/custom/ProjectAvatar.vue";
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import ProjectOwnerDialog from "@/components/projects/ProjectOwnerDialog.vue";
import ProjectRegistrationDialog from "@/components/projects/ProjectRegistrationDialog.vue";
const imagePreview = ref();
const errorMessage = ref("");

const statusFilter = ref<Array<string>>(["active"]);
watch(statusFilter, () => {
  fetchProjects(1);
}, { deep: true });
const router = useRouter();
const { t } = useI18n();
const authStore = useAuthStore();
// Helper local (mesmo padrão de Players.vue) — usado apenas pelo item
// "Chaves de API" do dropdown de ações.
const hasPermission = (permissionName: string) =>
  Boolean((authStore.user as any)?.roles?.some((role: any) =>
    role.permissions?.some((permission: any) => permission.name === permissionName),
  ));
const canManageOwner = () => hasPermission("access-to-subscribers") || hasPermission("access-to-services");
const ownerOpen = ref(false);
const ownerProject = ref<{ id: number; name: string } | null>(null);
const openOwner = (project: ProjectListItem) => {
  ownerProject.value = { id: project.id, name: project.name };
  ownerOpen.value = true;
};
const canSeeRegistration = computed(() =>
  Boolean((authStore.user as any)?.roles?.some((role: any) => ["member-admin", "member-proprietor"].includes(role.name))),
);
const registrationOpen = ref(false);
const registrationProject = ref<{ id: number; name: string } | null>(null);
const openRegistration = (project: ProjectListItem) => {
  registrationProject.value = { id: project.id, name: project.name };
  registrationOpen.value = true;
};
const processingAction = ref(null);
const projects = ref<ProjectListItem[]>([]);
const isLoading = ref(true);
const isProcessing = ref(false);
const processingStatusId = ref(null);
const showModal = ref(false);
const isEditing = ref(false);
const pages = ref({
  current: 1,
  total: 0,
  last: 0,
});
const perPage = ref(10);
const form = ref<{
  id: number | null;
  name: string;
  image: string | null;
  webhook_url: string;
  is_sync_google_analytics: boolean;
}>({
  id: null,
  name: "",
  image: "",
  webhook_url: "",
  is_sync_google_analytics: false
})
const order = ref();
const direction = ref(false);
const searchValues = ref<Record<string, string>>({});

// Screen Context
useScreenContext("Projetos", () => ({
  "page": pages.value.current,
  "last_page": pages.value.last,
  "per_page": perPage.value,
  "status": statusFilter.value.join(", "),
  "orderBy": order.value || "",
  "orderDirection": direction.value ? "asc" : "desc",
  "editing_project_id": form.value.id ?? "",
  "editing_project_name": form.value.name || "",
  ...searchValues.value,
}), "/v1/projects");

const handleFileChange = (event) => {
  const file = event.target.files[0];

  if (!file) return;
  if (file.size > 1024 * 1024) {
    errorMessage.value = "A imagem deve ter no máximo 1MB.";
    return;
  }

  const img = new Image();
  img.src = URL.createObjectURL(file);

  img.onload = () => {
    if (img.width !== img.height) {
      errorMessage.value =
        "A imagem deve ser quadrada (largura igual à altura).";
      imagePreview.value = "";
      form.value.image = "";
      URL.revokeObjectURL(img.src);
      return;
    }
    if (img.width > 512 || img.height > 512) {
      errorMessage.value = "A imagem deve ter no máximo 512x512 pixels.";
      imagePreview.value = "";
      form.value.image = "";
      URL.revokeObjectURL(img.src);
      return;
    }
    errorMessage.value = "";
    form.value.image = file;
    imagePreview.value = img.src;
  };

  img.onerror = () => {
    errorMessage.value = "Erro ao carregar a imagem.";
  };
};
const setSearch = (values: Record<string, string>) => {
  searchValues.value = values;
};
const setStatus = (status) => {
  const index = statusFilter.value.indexOf(status);
  if (index === -1) {
    statusFilter.value.push(status);
  } else {
    statusFilter.value.splice(index, 1);
  }
};
const getStatus = (project) => {
  return project.statuses?.[0]?.name || "inactive";
};


const cancel = (e: Event) => {
  e.preventDefault();
  showModal.value = false;
  isEditing.value = false;
  form.value = { id: null, name: "", image: "", webhook_url: "", is_sync_google_analytics: false };
  imagePreview.value = "";
  errorMessage.value = "";
}

const fetchProjects = async (current = pages.value.current) => {
  try {
    isLoading.value = true;

    const searchParams = Object.keys(searchValues.value).reduce((acc, key) => {
      acc[key] = searchValues.value[key];
      return acc;
    }, {} as Record<string, string>);

    const { data } = await Projects.index({
      page: current,
      ...searchParams,
      status: statusFilter.value,
      orderBy: order.value,
      orderDirection: direction.value ? "asc" : "desc",
      per_page:perPage.value
    })

    projects.value = data.data;
    pages.value = {
      current: data.current_page,
      last: data.last_page,
      total: data.total,
    };
  } catch {
    toast.error("Erro", { description: "Erro ao carregar os projetos." });
  } finally {
    isLoading.value = false;
  }
};
watch(perPage,()=>fetchProjects(1));

const toggleStatus = async (project) => {
  isProcessing.value = true;
  processingAction.value = `status-${project.id}`;
  processingStatusId.value = project.id;

  try {
    await Projects.toggle(project.id)

    const currentStatus = getStatus(project);
    const newStatus = currentStatus === "active" ? "inactive" : "active";
    project.statuses[0].name = newStatus;

    toast("Sucesso", { description: `Projeto ${
        newStatus === "active" ? "ativado" : "inativado"
      } com sucesso.` });
  } catch (_) {
    toast.error("Erro", { description: "Erro ao alterar o status do projeto." });
  }

  isProcessing.value = false;
  processingStatusId.value = null;
  processingAction.value = null;
};

const openEditModal = (project) => {
  form.value = {
    id: project.id,
    name: project.name,
    image: project.logo_url,
    webhook_url: project.webhook_url,
    is_sync_google_analytics: Boolean(project.is_sync_google_analytics)
  };

  imagePreview.value = project.logo_url;
  isEditing.value = true;
  showModal.value = true;
};

const openCreateModal = () => {
  form.value = { id: null, name: "",webhook_url: "", image: "", is_sync_google_analytics: false };
  isEditing.value = false;
  showModal.value = true;
};

const createProject = async () => {
  isProcessing.value = true;

  try {
    const data = await Projects.store({
      ...form.value,
      is_sync_google_analytics: form.value.is_sync_google_analytics ? 1 : 0
    })

    projects.value.push(data.data as unknown as ProjectListItem);
    toast("Sucesso", { description: "Projeto criado com sucesso." });
    showModal.value = false;
  } catch (error) {
    toast.error("Erro", { description: "Erro ao criar o projeto." });
  }

  isProcessing.value = false;
};

const updateProject = async () => {
  isProcessing.value = true;
  try {
    const data = await Projects.update(form.value.id as number, {
      ...form.value,
      is_sync_google_analytics: form.value.is_sync_google_analytics ? 1 : 0
    })

    const projectIndex = projects.value.findIndex(
      (p) => p.id === form.value.id
    );
    projects.value[projectIndex] = data.data as unknown as ProjectListItem;
    toast("Sucesso", { description: "Projeto atualizado com sucesso." });

    showModal.value = false;
  } catch (error) {
    toast.error("Erro", { description: "Erro ao atualizar o projeto." });
  }

  isProcessing.value = false;
  form.value = { id: null, name: "", image: "", webhook_url: "", is_sync_google_analytics: false };
};

const columnHelper = createColumnHelper<ProjectListItem>();

function createHeaderButton(label: string, columnKey: string) {
  return h(
    Button,
    {
      variant: order.value === columnKey ? "default" : "ghost",
      onClick: () => {
        order.value = columnKey;
        direction.value = !direction.value;
        fetchProjects();
      },
      class: "h-fit text-pretty my-1",
    },
    () => [
      label,
      h(
        order.value === columnKey
          ? direction.value
            ? ArrowDown
            : ArrowUp
          : ChevronsUpDown,
        { class: "" }
      ),
    ]
  );
}

const columns = [
  columnHelper.accessor("logo_url", {
    header({ column }) {
      return "Logo"
    },
    cell: ({ row }) =>
      h(ProjectAvatar, {
        name: row.original.name,
        logoUrl: row.getValue("logo_url"),
        class: "h-10 w-10 rounded-lg",
      }),
  }),
  columnHelper.accessor("id", {
    header({ header }) {
      return createHeaderButton("ID", "id");
    },
    cell: ({ row }) => h("div", { class: "capitalize" }, row.getValue("id")),
  }),
  columnHelper.accessor("name", {
    header({ header }) {
      return createHeaderButton("Nome", "name");
    },
    cell: ({ row }) => h("div", { class: "capitalize" }, row.getValue("name")),
  }),
  columnHelper.accessor("created_at", {
    header({ header }) {
      return createHeaderButton("Data", "created_at");
    },
    cell: ({ row }) =>
      h(
        "div",
        {},
        moment(row.getValue("created_at")).format("DD/MM/YYYY HH:mm:ss")
      ),
  }),
  columnHelper.accessor("last_postback_log", {
    header({ header }) {
      return createHeaderButton("Ultima data da API", "postback_log.created_at");
    },
    cell: ({ row }) => {
      return h(
          "div",
          {},

          row.original.last_postback_log?.created_at ? moment(row.original.last_postback_log?.created_at).format("DD/MM/YYYY HH:mm:ss")
              : 'Sem dados'
      )
    },
  }),
  columnHelper.accessor("users_count", {
    header({ header }) {
      return createHeaderButton("Usuarios", "users_count");
    },
    cell: ({ row }) =>
        h(
            "div",
            {class:"text-start"},
            row.getValue("users_count")    ),
  }),
  columnHelper.accessor("statuses", {
    header({ header }) {
      return "Status";
    },
    cell: ({ row }) =>
      h(
        "div",
        { class: "capitalize" },
        processingStatusId.value === row.getValue("id")
          ? h(LucideSpinner, { class: "mr-2 h-4 w-4 animate-spin" })
          : h(
              Badge,
              {
                variant:
                  row.original.statuses?.[0]?.name === "active"
                    ? "default"
                    : "destructive",
              },
              row.original.statuses?.[0]?.name === "active"
                ? "Ativo"
                : "Inativo"
            )
      ),
  }),
  columnHelper.display({
    id: "actions",
    header({ header }) {
      return "Ações";
    },
    cell: ({ row, table }) =>
      h(DropdownMenu, {}, [
        h(
          DropdownMenuTrigger,
          { asChild: true },
          h(
            Button,
            { size: "icon", variant: "ghost", disabled: isProcessing.value },
            [
              h(MoreHorizontal, { class: "h-4 w-4" }),
              h("span", { class: "sr-only" }, () => "Ações"),
            ]
          )
        ),
        h(DropdownMenuContent, { align: "end" }, [
          h(DropdownMenuLabel, {}, () => "Ações"),
          h(DropdownMenuSeparator, {}),
          ...(hasPermission("manage-project-api-keys")
            ? [
                h(
                  DropdownMenuItem,
                  {
                    onClick: () =>
                      router.push({
                        name: "project-api-keys",
                        params: { id: row.original.id },
                      }),
                  },
                  () => [
                    h(KeyIcon, { class: "mr-2 h-4 w-4" }),
                    t("project_api_keys.title"),
                  ]
                ),
              ]
            : []),
          h(
            DropdownMenuItem,
            {
              onClick: () => {
                const project = row.original;
                openEditModal(project);
              },
            },
            "Editar"
          ),
          ...(canSeeRegistration.value
            ? [
                h(
                  DropdownMenuItem,
                  { onClick: () => openRegistration(row.original) },
                  () => [h(FileText, { class: "mr-2 h-4 w-4" }), "Cadastro da empresa"]
                ),
              ]
            : []),
          ...(canManageOwner()
            ? [
                h(
                  DropdownMenuItem,
                  { onClick: () => openOwner(row.original) },
                  () => [h(UserRound, { class: "mr-2 h-4 w-4" }), "Dono da conta"]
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
              disable:
                processingAction.value === `status-${row.getValue("id")}`,
            },

            processingAction.value === `status-${row.getValue("id")}`
              ? h(LucideSpinner, { class: "mr-2 h-4 w-4 animate-spin" })
              : h(
                  "div",
                  {},
                  processingAction.value === `status-${row.getValue("id")}`
                    ? row.original.statuses?.[0]?.name === "active"
                      ? "Desativando..."
                      : "Ativando..."
                    : row.original.statuses?.[0]?.name === "active"
                    ? "Inativar"
                    : "Ativar"
                )
          ),
        ]),
      ]),
  }),
];

onMounted(fetchProjects);
</script>
