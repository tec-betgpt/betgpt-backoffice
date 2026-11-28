<template>
  <Button variant="ghost" size="icon" @click="openDialog()" :disabled="isLoading.dialog">
    <Spinner v-if="isLoading.dialog" class="h-4 w-4 animate-spin" />
    <PenLine v-else />
  </Button>

  <Dialog v-model:open="showModal">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>
          Editar Perfil
        </DialogTitle>
        <DialogDescription>
          Edite as informações do perfil
        </DialogDescription>
      </DialogHeader>
      <form @submit.prevent="onSubmit()">
        <div class="grid gap-4 py-4">
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="title">Título</Label>
            <Input
              id="title"
              v-model="form.title"
              placeholder="Opcional — em branco usa o nome traduzido"
              class="col-span-3"
            />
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
            <Button type="submit" :disabled="isProcessing">
              <LucideSpinner v-if="isProcessing" class="mr-2 h-4 w-4 animate-spin" />
              {{ isProcessing ? "Salvando..." :  "Atualizar" }}
            </Button>
          </DialogFooter>
        </div>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref, computed, defineProps } from "vue";
import { toast } from "vue-sonner";
import { PenLine, Search } from "lucide-vue-next";
import { Loader2 as LucideSpinner } from "lucide-vue-next";
import { useWorkspaceStore } from "@/stores/workspace";
import { usePermissionLabel } from "@/composables/usePermissionLabel";
import { useGrantablePermissions } from "@/composables/useGrantablePermissions";
import { Spinner } from "@/components/ui/spinner";
import { watchDebounced } from "@vueuse/core/index";
import Roles from '@/services/roles'
import Permissions from '@/services/permissions'

const { permissionLabel } = usePermissionLabel();
const props = defineProps<{
  reload: () => void,
  row: any,
  projectScope?: boolean,
  simulateClient?: boolean,
}>()

const role = ref();
const search = ref("");
const permissions = ref([]);
const grantablePermissions = useGrantablePermissions(permissions, {
  projectScope: computed(() => Boolean(props.projectScope)),
  simulateClient: computed(() => Boolean(props.simulateClient)),
});
const isLoading = ref(true);
const isProcessing = ref(false);
const showModal = ref(false);
const isEditing = ref(false);
const form = ref({
  id: null,
  title: "",
  permissions: [],
  filter_id: null,
  scope_default: 0
});

const workspaceStore = useWorkspaceStore();
const activeGroupProjectId = workspaceStore.activeGroupProject?.id ?? null;

if (activeGroupProjectId != null) {
  form.value.filter_id = activeGroupProjectId;
}

const togglePermission = (permissionId, checked) => {
  if (checked) {
    form.value.permissions.push(permissionId);
  } else {
    form.value.permissions = form.value.permissions.filter(
      (id) => id !== permissionId
    );
  }
};

/** Título personalizado só se existir e for diferente do slug (name); senão o front usa i18n `role-{name}`. */
const customRoleTitleForForm = (row: any) => {
  const raw = row?.title;
  const slug = row?.name;
  if (raw == null || String(raw).trim() === "") return "";
  if (slug != null && String(raw).trim() === String(slug)) return "";
  return String(raw).trim();
};

const fetchPermissions = async (params = {}) => {
  isLoading.value = true;

  try {
    permissions.value = await Permissions.list(params);
  } catch (error) {
    toast.error("Erro", { description: "Erro ao carregar os dados." });
  }

  isLoading.value = false;
}

const clientFilterIdForRole = () =>
  props.row.project_id != null && props.row.project_id !== ""
    ? `project_${props.row.project_id}`
    : activeGroupProjectId;

const openDialog = async () => {
  await fetchPermissions()
  form.value = {
    ...props.row,
    title: customRoleTitleForForm(props.row),
    permissions: props.row.permissions.map((p) => p.id),
    filter_id: clientFilterIdForRole(),
  };
  showModal.value = true;
}

const onSubmit = async () => {
  isProcessing.value = true;

  try {
    const titleTrimmed = (form.value.title ?? "").trim();
    const filterId = form.value.filter_id ?? clientFilterIdForRole();
    const payload = {
      title: titleTrimmed === "" ? null : titleTrimmed,
      permissions: form.value.permissions,
      ...(filterId != null && filterId !== ""
        ? { filter_id: filterId }
        : {}),
    };
    await Roles.update(props.row.id, payload);
    await props.reload()

    toast("Sucesso", { description: "Perfil atualizado com sucesso." });
    showModal.value = false;
  } catch (error) {
    toast.error("Erro", { description: (error as any)?.response?.data?.message || "Erro ao atualizar o perfil." });
  }

  isProcessing.value = false;
}

const cancel = (e: Event) => {
  e.preventDefault();
  showModal.value = false;
}

watchDebounced(
  search,
  async (search) => await fetchPermissions({ search }),
  { debounce: 300 }
);
</script>
