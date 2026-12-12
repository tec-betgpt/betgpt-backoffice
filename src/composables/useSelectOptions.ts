import { ref } from "vue";
import type { SearchableComboboxOption } from "@/components/custom/SearchableCombobox.vue";

/**
 * Opções de um seletor carregadas da API, com recarga depois de um cadastro feito ali mesmo.
 */
export function useSelectOptions(fetch: () => Promise<SearchableComboboxOption[]>) {
  const options = ref<SearchableComboboxOption[]>([]);
  const loading = ref(false);

  const reload = async () => {
    loading.value = true;
    try {
      options.value = await fetch();
    } catch {
      options.value = [];
    } finally {
      loading.value = false;
    }
  };

  // Para quando o cadastro não devolve o item criado: é o que não estava na lista antes.
  const reloadAndFindNew = async () => {
    const before = new Set(options.value.map((option) => String(option.value)));
    await reload();
    return options.value.find((option) => !before.has(String(option.value))) ?? null;
  };

  return { options, loading, reload, reloadAndFindNew };
}
