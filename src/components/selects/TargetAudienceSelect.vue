<template>
  <SearchableCombobox
    v-bind="$attrs"
    :model-value="modelValue"
    :options="visibleOptions"
    :loading="loading"
    :placeholder="placeholder"
    :search-placeholder="isSegment ? 'Buscar segmento...' : 'Buscar público...'"
    :no-options-text="isSegment ? 'Nenhum segmento cadastrado.' : 'Nenhum público alvo cadastrado.'"
    :create-label="canCreate ? (isSegment ? 'Criar segmento' : 'Criar público alvo') : ''"
    :disabled="disabled"
    @update:model-value="(value) => emit('update:modelValue', value === null ? null : Number(value))"
    @create="dialog?.open()"
  />
  <TargetAudienceDialog v-if="canCreate" ref="dialog" @saved="onSaved" />
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import { useNavAccess } from "@/navigation/access";
import TargetAudienceDialog from "@/components/target_audience/TargetAudienceDialog.vue";
import { useSelectOptions } from "@/composables/useSelectOptions";
import TargetAudienceService from "@/services/targetAudience";

// Duas raízes (seletor e diálogo): class e afins vão para o seletor.
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue: number | null;
    filterId: string | number | null;
    isSegment?: boolean;
    placeholder?: string;
    /** O cadastro de público usa o projeto aberto no workspace. */
    creatable?: boolean;
    disabled?: boolean;
    /** Ids que não aparecem na lista, ex.: os já adicionados. */
    exclude?: number[];
  }>(),
  { isSegment: false, placeholder: "Escolha um público", creatable: true, disabled: false, exclude: () => [] },
);

const emit = defineEmits<{ "update:modelValue": [value: number | null] }>();

const dialog = ref<InstanceType<typeof TargetAudienceDialog> | null>(null);
const { can } = useNavAccess();
// Mesmas permissões que a API pede para salvar um público.
const canCreate = computed(() => props.creatable && can(["access-to-marketing", "access-to-reports", "view-segments"]));

const { options, loading, reload, reloadAndFindNew } = useSelectOptions(async () => {
  if (!props.filterId) return [];
  const list = await TargetAudienceService.list({ filter_id: props.filterId, is_segment: props.isSegment });
  return list.map((audience) => ({ value: audience.id, label: audience.name }));
});

const visibleOptions = computed(() => options.value.filter((option) => !props.exclude.includes(Number(option.value))));

const onSaved = async () => {
  const created = await reloadAndFindNew();
  if (created) emit("update:modelValue", Number(created.value));
};

watch(() => [props.filterId, props.isSegment], reload, { immediate: true });

defineExpose({ reload });
</script>
