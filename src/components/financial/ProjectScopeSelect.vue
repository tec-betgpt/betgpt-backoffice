<template>
  <Input
    v-if="isElevate"
    model-value="Financeiro da Elevate"
    disabled
  />
  <Input
    v-else-if="!isGroupWorkspace"
    :model-value="activeGroupProject?.name"
    disabled
  />
  <SearchableCombobox
    v-else
    :model-value="modelValue"
    :options="options"
    placeholder="Selecione o projeto"
    search-placeholder="Buscar projeto..."
    @update:model-value="emit('update:modelValue', String($event))"
  />
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { Input } from "@/components/ui/input";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";

defineProps<{
  modelValue: string
}>();

const emit = defineEmits<{
  (e: "update:modelValue", value: string): void
}>();

const workspaceStore = useWorkspaceStore();
const activeGroupProject = computed(() => workspaceStore.activeGroupProject);
const { isElevate, isGroupWorkspace } = useWorkspaceScope();

const projectOptions = computed(() =>
  (workspaceStore.group_projects as Array<{
    id: string;
    project_id: string;
    name: string;
    logo: string | null;
    type: string;
  }>).filter((project) => project.type === "project"),
);

const options = computed(() => [
  { value: "group", label: "Grupo (sem projeto)" },
  ...projectOptions.value.map((project) => ({ value: String(project.project_id), label: project.name })),
]);
</script>
