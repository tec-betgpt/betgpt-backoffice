<template>
  <SearchableCombobox
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :load-options="search"
    :loading="loading"
    :placeholder="placeholder"
    search-placeholder="Buscar template..."
    :no-options-text="`Nenhum template de ${channelLabel} neste projeto.`"
    :create-label="canCreate ? `Criar template de ${channelLabel}` : ''"
    :disabled="disabled"
    @update:model-value="(value) => emit('update:modelValue', value === null ? null : Number(value))"
    @create="isCreating = true"
  />
  <MarketingAssetFormDialog
    v-if="canCreate"
    v-model:open="isCreating"
    :channel="channel"
    :project-id="projectId"
    @saved="onSaved"
  />
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import { useNavAccess } from "@/navigation/access";
import MarketingAssetFormDialog from "@/components/marketing/MarketingAssetFormDialog.vue";
import { useSelectOptions } from "@/composables/useSelectOptions";
import { listMarketingAssets } from "@/services/marketingAssets";
import { MARKETING_CHANNEL_NAMES, type MarketingAsset, type MarketingChannel } from "@/contracts/marketingAssets";

// Duas raízes (seletor e diálogo): class e afins vão para o seletor.
defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue: number | null;
    projectId: number | null;
    channel: MarketingChannel;
    placeholder?: string;
    disabled?: boolean;
  }>(),
  { placeholder: "Escolha um template", disabled: false },
);

const emit = defineEmits<{ "update:modelValue": [value: number | null] }>();

const isCreating = ref(false);
const { can } = useNavAccess();
// Mesma permissão que a API pede para salvar um template.
const canCreate = computed(() => Boolean(props.projectId) && can(["access-to-marketing"]));
const channelLabel = computed(() => MARKETING_CHANNEL_NAMES[props.channel] ?? props.channel);

const fetchAssets = async (term = "") => {
  if (!props.projectId) return [];
  const result = await listMarketingAssets({ project_id: props.projectId, channel: props.channel, search: term || undefined, per_page: 100 });
  return result.items.map((asset) => ({ value: asset.id, label: asset.name }));
};

// A primeira página dá o nome do item escolhido; a busca vai ao servidor, que tem todos.
const { options, loading, reload } = useSelectOptions(() => fetchAssets());
const search = (term: string) => fetchAssets(term);

const onSaved = async (asset: MarketingAsset) => {
  await reload();
  emit("update:modelValue", asset.id);
};

watch(() => [props.projectId, props.channel], reload, { immediate: true });

defineExpose({ reload });
</script>
