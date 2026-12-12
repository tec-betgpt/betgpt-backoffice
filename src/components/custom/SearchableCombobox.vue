<script lang="ts">
export type SearchableComboboxOption = {
  value: string | number;
  label: string;
  description?: string;
  color?: string;
};
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { Check, ChevronsUpDown, Loader2, Plus } from 'lucide-vue-next';
import { Button } from '@/components/ui/button';
import { Command, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

defineOptions({ inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null;
    options?: SearchableComboboxOption[];
    loadOptions?: (search: string) => Promise<SearchableComboboxOption[]>;
    placeholder?: string;
    searchPlaceholder?: string;
    emptyText?: string;
    /** Mensagem quando a lista não tem nenhum item cadastrado (sem busca). */
    noOptionsText?: string;
    /** Mostra "Criar" na lista; o pai abre o cadastro ao receber `create`. */
    createLabel?: string;
    loading?: boolean;
    disabled?: boolean;
    contentClass?: string;
    triggerClass?: string;
  }>(),
  {
    modelValue: null,
    options: () => [],
    loadOptions: undefined,
    placeholder: 'Selecione',
    searchPlaceholder: 'Buscar...',
    emptyText: 'Nenhum resultado encontrado.',
    noOptionsText: '',
    createLabel: '',
    loading: false,
    disabled: false,
    contentClass: 'w-[var(--reka-popover-trigger-width)] min-w-[240px]',
    triggerClass: '',
  }
);

const emit = defineEmits<{
  (e: 'update:modelValue', value: string | number | null): void;
  (e: 'create', search: string): void;
}>();

const open = ref(false);
const isSearching = ref(false);
const searchQuery = ref('');
const asyncOptions = ref<SearchableComboboxOption[]>([]);
const selectedOption = ref<SearchableComboboxOption | null>(null);
let searchTimeout: ReturnType<typeof setTimeout> | undefined;

const isAsync = computed(() => typeof props.loadOptions === 'function');
const isBusy = computed(() => isSearching.value || props.loading);

const items = computed<SearchableComboboxOption[]>(() => {
  if (isAsync.value) return asyncOptions.value;

  const query = searchQuery.value.trim().toLowerCase();
  if (!query) return props.options;

  return props.options.filter((option) =>
    `${option.label} ${option.description ?? ''}`.toLowerCase().includes(query)
  );
});

// Sem nada cadastrado é diferente de uma busca sem resultado.
const emptyMessage = computed(() => {
  const searching = searchQuery.value.trim() !== '';
  return !searching && props.noOptionsText ? props.noOptionsText : props.emptyText;
});

const selectedLabel = computed(() => {
  if (selectedOption.value && String(selectedOption.value.value) === String(props.modelValue)) {
    return selectedOption.value.label;
  }

  const found = [...props.options, ...asyncOptions.value].find(
    (option) => String(option.value) === String(props.modelValue)
  );

  if (found?.label) return found.label;
  if (props.modelValue !== null && props.modelValue !== undefined && props.modelValue !== '') {
    return String(props.modelValue);
  }

  return '';
});

const fetchOptions = async (search = '') => {
  if (!props.loadOptions) return;

  isSearching.value = true;
  try {
    asyncOptions.value = await props.loadOptions(search);
  } catch (error) {
    console.error('Error loading combobox options:', error);
    asyncOptions.value = [];
  } finally {
    isSearching.value = false;
  }
};

const onSearch = (e: any) => {
  const query = typeof e === 'string' ? e : e.target?.value;
  if (query === undefined) return;

  searchQuery.value = query;

  if (!isAsync.value) return;

  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(() => {
    fetchOptions(query);
  }, 400);
};

const select = (option: SearchableComboboxOption) => {
  selectedOption.value = option;
  emit('update:modelValue', option.value);
  open.value = false;
};

const create = () => {
  open.value = false;
  emit('create', searchQuery.value.trim());
};

watch(open, (value) => {
  if (value && isAsync.value) fetchOptions(searchQuery.value);
  if (!value) searchQuery.value = '';
});

watch(
  () => props.modelValue,
  (value) => {
    if (value === null || value === undefined || value === '') {
      selectedOption.value = null;
    }
  }
);
</script>

<template>
  <div v-bind="$attrs">
    <Popover v-model:open="open">
      <PopoverTrigger as-child>
        <Button
          variant="outline"
          role="combobox"
          :aria-expanded="open"
          :disabled="disabled"
          :class="['w-full justify-between text-left font-normal', triggerClass]"
        >
          <span class="flex items-center gap-2 truncate">
            <span
              v-if="selectedOption?.color"
              class="w-2 h-2 rounded-full shrink-0"
              :style="{ backgroundColor: selectedOption.color }"
            ></span>
            <span :class="['truncate', !selectedLabel && 'text-muted-foreground']">
              {{ selectedLabel || (loading ? 'Carregando...' : placeholder) }}
            </span>
          </span>
          <ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent :class="['p-0', contentClass]" align="start">
        <Command :filter-results="false">
          <CommandInput :placeholder="searchPlaceholder" @input="onSearch" />
          <div v-if="isBusy" class="flex items-center justify-center p-4">
            <Loader2 class="h-4 w-4 animate-spin text-muted-foreground" />
          </div>
          <CommandList v-else>
            <p v-if="items.length === 0" class="px-3 py-6 text-center text-sm text-muted-foreground">
              {{ emptyMessage }}
            </p>
            <CommandGroup v-else>
              <CommandItem
                v-for="option in items"
                :key="option.value"
                :value="String(option.value)"
                @select="() => select(option)"
              >
                <Check
                  :class="[
                    'mr-2 h-4 w-4 shrink-0',
                    String(modelValue) === String(option.value) ? 'opacity-100' : 'opacity-0',
                  ]"
                />
                <span
                  v-if="option.color"
                  class="w-2 h-2 rounded-full shrink-0 mr-2"
                  :style="{ backgroundColor: option.color }"
                ></span>
                <span class="min-w-0">
                  <span class="block truncate">{{ option.label }}</span>
                  <span v-if="option.description" class="block truncate text-xs text-muted-foreground">
                    {{ option.description }}
                  </span>
                </span>
              </CommandItem>
            </CommandGroup>
            <template v-if="createLabel">
              <CommandSeparator v-if="items.length" />
              <CommandGroup>
                <CommandItem value="__create__" class="text-primary" @select="create">
                  <Plus class="mr-2 h-4 w-4 shrink-0" />
                  {{ createLabel }}
                </CommandItem>
              </CommandGroup>
            </template>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  </div>
</template>
