<template>
  <SearchableCombobox
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :loading="loading"
    :placeholder="placeholder ?? config.placeholder"
    :search-placeholder="config.search"
    :no-options-text="config.empty"
    :create-label="canCreate ? config.create : ''"
    :disabled="disabled"
    @update:model-value="(value) => emit('update:modelValue', value === null ? null : Number(value))"
    @create="dialog?.open()"
  />
  <component :is="config.dialog" v-if="canCreate" ref="dialog" hide-trigger @saved="onSaved" />
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref, watch } from "vue";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import { useNavAccess } from "@/navigation/access";
import { useSelectOptions } from "@/composables/useSelectOptions";
import { useWorkspaceStore } from "@/stores/workspace";
import CostCenter from "@/services/costCenters";
import Sector from "@/services/sector";

// Duas raízes (seletor e diálogo): class e afins vão para o seletor.
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    kind: "cost_center" | "sector";
    modelValue: number | null;
    placeholder?: string;
    disabled?: boolean;
  }>(),
  { placeholder: undefined, disabled: false },
);

const emit = defineEmits<{ "update:modelValue": [value: number | null] }>();

// Carregados sob demanda: o cadastro de centro de custo também usa este seletor (setor).
const CostCenterCreateDialog = defineAsyncComponent(() => import("@/components/cost_centers/CreateDialogComponent.vue"));
const SectorCreateDialog = defineAsyncComponent(() => import("@/components/sectors/CreateDialogComponent.vue"));

const KINDS = {
  cost_center: {
    service: CostCenter,
    dialog: CostCenterCreateDialog,
    placeholder: "Centro de custo",
    search: "Buscar centro de custo...",
    empty: "Nenhum centro de custo cadastrado.",
    create: "Criar centro de custo",
  },
  sector: {
    service: Sector,
    dialog: SectorCreateDialog,
    placeholder: "Setor",
    search: "Buscar setor...",
    empty: "Nenhum setor cadastrado.",
    create: "Criar setor",
  },
};

const config = computed(() => KINDS[props.kind]);
// Centro de custo e setor só são salvos com acesso ao financeiro.
const { can } = useNavAccess();
const canCreate = computed(() => can(["access-to-finance"]));
const workspace = useWorkspaceStore();
const dialog = ref<{ open: () => void } | null>(null);

const { options, loading, reload, reloadAndFindNew } = useSelectOptions(async () => {
  const { data } = await config.value.service.index({
    filter_id: workspace.activeGroupProject?.id,
    per_page: 500,
    sort_by: "name",
    sort_order: "asc",
  });
  return (data.data ?? []).map((item: { id: number; name: string }) => ({ value: item.id, label: item.name }));
});

const onSaved = async () => {
  const created = await reloadAndFindNew();
  if (created) emit("update:modelValue", Number(created.value));
};

watch(() => [props.kind, workspace.activeGroupProject?.id], reload, { immediate: true });

defineExpose({ reload });
</script>
