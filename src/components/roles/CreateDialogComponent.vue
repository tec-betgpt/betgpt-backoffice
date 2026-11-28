<template>
  <Button class="bg-yellow-400 dark:text-black hover:text-white" @click="openDialog()">
    <Plus />
    Novo Perfil
  </Button>

  <Dialog v-model:open="showModal">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Novo Perfil</DialogTitle>
        <DialogDescription>
          Crie um novo perfil e vincule permissões a ele.
        </DialogDescription>
      </DialogHeader>
      <form @submit.prevent="onSubmit()">
        <div class="grid gap-4">
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="title">Título</Label>
            <Input
              id="title"
              v-model="form.title"
              placeholder="Digite o título do perfil"
              class="col-span-3"
            />
          </div>

          <div
            v-if="isCreatorMember && !clientScope"
            class="grid grid-cols-4 items-center gap-4"
          >
            <Label for="scope_access">Tipo de perfil</Label>
            <div class="col-span-3">
              <Select v-model="form.scope_access">
                <SelectTrigger id="scope_access">
                  <SelectValue placeholder="Selecione" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Membro (Elevate)</SelectItem>
                  <SelectItem value="client">Cliente</SelectItem>
                </SelectContent>
              </Select>
              <p class="text-xs text-muted-foreground mt-1.5">
                Perfis de cliente ficam vinculados ao projeto do workspace atual.
              </p>
            </div>
          </div>

          <div class="grid grid-cols-4 items-start gap-4">
            <Label>Permissões</Label>
            <div class="space-y-2 col-span-3">
              <div class="relative w-full max-w-sm items-center">
                <Input v-model="search" type="search" placeholder="Buscar..." class="pl-10" />
                <span class="absolute start-0 inset-y-0 flex items-center justify-center px-2">
                  <Search class="size-6 text-muted-foreground" />
                </span>
              </div>

              <div class="space-y-2 h-40 max-h-40 overflow-y-auto col-span-3">
                <div
                  v-for="permission in grantablePermissions"
                  :key="permission.id"
                  class="flex items-center"
                >
                  <Checkbox
                    :checked="form.permissions.includes(permission.id)"
                    @update:checked="togglePermission(permission.id, $event)"
                    :id="'permission-' + permission.id"
                  />
                  <Label
                    class="ml-2 font-normal"
                    :for="'permission-' + permission.id"
                  >
                    {{ permissionLabel(permission.name) }}
                  </Label>
                </div>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="link" @click="cancel">
              Cancelar
            </Button>
            <Button
              type="submit"
              :disabled="isProcessing"
            >
              <LucideSpinner
                v-if="isProcessing"
                class="mr-2 h-4 w-4 animate-spin"
              />
              {{ isProcessing ? "Salvando..." : "Salvar" }}
            </Button>
          </DialogFooter>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>
<script setup lang="ts">
import { ref, onMounted, defineProps, computed } from "vue";
import { watchDebounced } from "@vueuse/core";
import { toast } from "vue-sonner";
import { Plus, Search } from "lucide-vue-next";
import { Loader2 as LucideSpinner } from "lucide-vue-next";
import { useWorkspaceStore } from "@/stores/workspace";
import { useAuthStore } from "@/stores/auth";
import { usePermissionLabel } from "@/composables/usePermissionLabel";
import { useGrantablePermissions } from "@/composables/useGrantablePermissions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import Roles from '@/services/roles'
import Permissions from '@/services/permissions'

const props = defineProps<{
  reload: () => void
  /** Perfil do projeto: sem a escolha entre membro e cliente. */
  clientScope?: boolean
  /** "Ver como cliente": oferece só o que o Proprietário do projeto tem. */
  simulateClient?: boolean
}>()

const { permissionLabel } = usePermissionLabel();
const workspaceStore = useWorkspaceStore();
const authStore = useAuthStore();
const activeGroupProjectId = workspaceStore.activeGroupProject?.id ?? null;

const isCreatorMember = computed(
  () => authStore.user?.access_type === "member",
);

const search = ref("");
const permissions = ref([]);
const grantablePermissions = useGrantablePermissions(permissions, {
  projectScope: computed(
    () => Boolean(props.clientScope) || !isCreatorMember.value || form.value.scope_access === "client",
  ),
  simulateClient: computed(() => Boolean(props.simulateClient)),
});
const isProcessing = ref(false);
const showModal = ref(false);
const form = ref({
  id: null,
  title: "",
  permissions: [],
  filter_id: null,
  scope_access: "member" as "member" | "client",
});

const togglePermission = (permissionId, checked) => {
  if (checked) {
    form.value.permissions.push(permissionId);
  } else {
    form.value.permissions = form.value.permissions.filter(
      (id) => id !== permissionId
    );
  }
};

const fetchPermissions = async (params = {}) => {
  try {
    permissions.value = await Permissions.list(params);
  } catch (error) {
    toast.error("Erro", { description: "Erro ao carregar as permissões." });
  }
}

const openDialog = () => {
  form.value = {
    id: null,
    title: "",
    permissions: [],
    filter_id: null,
    scope_access: "member",
  };
  showModal.value = true;

  if (activeGroupProjectId != null) {
    form.value.filter_id = activeGroupProjectId;
  }
}

const onSubmit = async () => {
  isProcessing.value = true;

  const titleTrimmed = (form.value.title ?? "").trim();
  if (!titleTrimmed) {
    toast.error("Validação", { description: "Informe o título do perfil." });
    isProcessing.value = false;
    return;
  }

  try {
    const wantsClientScope =
      !isCreatorMember.value || props.clientScope || form.value.scope_access === "client";
    const filterId = form.value.filter_id ?? activeGroupProjectId;

    if (wantsClientScope && (filterId == null || filterId === "")) {
      toast.error("Validação", { description: "Selecione um projeto no workspace ou vincule o perfil a um projeto." });
      isProcessing.value = false;
      return;
    }

    const payload: Record<string, unknown> = {
      title: titleTrimmed,
      permissions: form.value.permissions,
    };

    if (isCreatorMember.value) {
      payload.scope_access = props.clientScope ? "client" : form.value.scope_access;
    }

    if (wantsClientScope && filterId != null && filterId !== "") {
      payload.filter_id = filterId;
    }

    const data = await Roles.store(payload);
    await props.reload();
    showModal.value = false;
    toast("Sucesso", { description: "Perfil criado com sucesso." });
  } catch (error) {
    toast.error("Erro", { description: (error as any)?.response?.data?.message || "Erro ao criar perfil." });
  }

  isProcessing.value = false;
}

const cancel = (e: Event) => {
  e.preventDefault();
  showModal.value = false;
}

onMounted(() => {
  fetchPermissions()
});

watchDebounced(
  search,
  async (search) => await fetchPermissions({ search }),
  { debounce: 300 }
);
</script>

