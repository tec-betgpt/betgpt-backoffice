<template>
  <div class="space-y-3 rounded-lg border p-3">
    <div class="flex items-center gap-2">
      <Checkbox
        :id="`roles-different-${uid}`"
        :checked="different"
        @update:checked="toggleDifferent($event === true)"
      />
      <Label :for="`roles-different-${uid}`" class="cursor-pointer font-normal">
        {{ $t("groups_roles_different_per_project") }}
      </Label>
    </div>

    <!-- Mesma role para todos -->
    <div v-if="!different" class="space-y-2">
      <Label>{{ $t("groups_roles_same_for_all") }}</Label>
      <SearchableCombobox
        :model-value="sameRole"
        :options="roleOptions"
        :placeholder="$t('groups_roles_select')"
        search-placeholder="Buscar perfil..."
        no-options-text="Nenhum perfil cadastrado."
        @update:model-value="(value) => onSameRole(String(value))"
      />
    </div>

    <!-- Role por projeto -->
    <div v-else class="space-y-2">
      <div
        v-for="project in projects"
        :key="project.id"
        class="flex items-center justify-between gap-3"
      >
        <span class="truncate text-sm">{{ project.name }}</span>
        <SearchableCombobox
          class="w-[180px] shrink-0"
          :model-value="modelValue[String(project.id)] || NO_ROLE"
          :options="[{ value: NO_ROLE, label: $t('groups_roles_none') }, ...roleOptions]"
          :placeholder="$t('groups_roles_none')"
          search-placeholder="Buscar perfil..."
          @update:model-value="(value) => onProjectRole(project.id, value === NO_ROLE ? '' : String(value))"
        />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import Roles from "@/services/roles";

interface ProjectOption {
  id: number;
  name: string;
}

interface RoleOption {
  name: string;
  title?: string | null;
}

const props = defineProps<{
  projects: ProjectOption[];
  modelValue: Record<string, string>;
}>();
const emit = defineEmits<{
  (event: "update:modelValue", value: Record<string, string>): void;
}>();

const uid = Math.random().toString(36).slice(2, 8);
const roles = ref<RoleOption[]>([]);
const different = ref(false);
const sameRole = ref<string>("");
const NO_ROLE = "__none__";

const roleOptions = computed(() =>
  roles.value.map((role) => ({ value: role.name, label: role.title || role.name }))
);

onMounted(load);

async function load() {
  try {
    const response: any = await Roles.index({
      access_type: "client",
      per_page: 100,
    });
    roles.value = response?.data?.roles ?? [];
  } catch {
    roles.value = [];
  }

  const values = Object.values(props.modelValue ?? {});
  if (values.length && values.every((value) => value === values[0])) {
    sameRole.value = values[0];
  }
}

function toggleDifferent(value: boolean) {
  different.value = value;

  if (!value) {
    onSameRole(sameRole.value);
  }
}

function onSameRole(role: string) {
  sameRole.value = role;
  different.value = false;

  const map: Record<string, string> = {};
  if (role) {
    props.projects.forEach((project) => {
      map[String(project.id)] = role;
    });
  }

  emit("update:modelValue", map);
}

function onProjectRole(projectId: number, role: string) {
  const map = { ...(props.modelValue ?? {}) };

  if (role) {
    map[String(projectId)] = role;
  } else {
    delete map[String(projectId)];
  }

  emit("update:modelValue", map);
}
</script>
