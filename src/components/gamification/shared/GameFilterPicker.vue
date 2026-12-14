<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { Search, X } from "lucide-vue-next";
import { Input } from "@/components/ui/input";
import { catalog } from "@/services/gamification/catalog";
import type { GameRef } from "@/contracts/gamification";

const props = defineProps<{
  modelValue: GameRef[];
  projectId: string | number;
}>();

const emit = defineEmits<{ "update:modelValue": [value: GameRef[]] }>();

const loading = ref(false);
const search = ref("");
const games = ref<GameRef[]>([]);
const providers = ref<GameRef[]>([]);

const results = computed(() => {
  const term = search.value.trim().toLowerCase();
  const all = [...games.value, ...providers.value];
  if (!term) return all.slice(0, 8);
  return all.filter((item) => item.name.toLowerCase().includes(term)).slice(0, 8);
});

onMounted(async () => {
  loading.value = true;
  try {
    const loaded = await catalog.games(String(props.projectId));
    games.value = loaded.games;
    providers.value = loaded.providers;
  } finally {
    loading.value = false;
  }
});

function add(item: GameRef) {
  if (props.modelValue.some((selected) => selected.code === item.code)) return;
  emit("update:modelValue", [...props.modelValue, item]);
  search.value = "";
}

function remove(code: string) {
  emit(
    "update:modelValue",
    props.modelValue.filter((item) => item.code !== code),
  );
}
</script>

<template>
  <div class="space-y-2">
    <div v-if="modelValue.length" class="flex flex-wrap gap-1.5">
      <span
        v-for="item in modelValue"
        :key="item.code"
        class="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-1 text-xs"
      >
        {{ item.name }}
        <button
          type="button"
          :data-test="`remove-${item.code}`"
          class="text-muted-foreground hover:text-foreground"
          :aria-label="`Remover ${item.name}`"
          @click="remove(item.code)"
        >
          <X class="h-3 w-3" />
        </button>
      </span>
    </div>

    <div class="rounded-md border border-border">
      <div class="flex items-center gap-2 border-b border-border px-2 py-1.5">
        <Search class="h-4 w-4 shrink-0 text-muted-foreground" />
        <Input
          v-model="search"
          data-test="search"
          placeholder="Buscar jogo ou provedor no catálogo..."
          class="h-7 border-0 bg-transparent px-0 text-sm focus-visible:ring-0"
        />
      </div>

      <div class="max-h-40 overflow-y-auto p-1">
        <p v-if="loading" class="px-2 py-2 text-center text-xs text-muted-foreground">
          Carregando catálogo...
        </p>
        <template v-else>
          <button
            v-for="item in results"
            :key="item.code"
            type="button"
            :data-test="`result-${item.code}`"
            class="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
            @click="add(item)"
          >
            <span>{{ item.name }}</span>
            <span class="text-xs text-muted-foreground">{{ item.code }}</span>
          </button>
          <p v-if="!results.length" class="px-2 py-3 text-center text-xs text-muted-foreground">
            Nenhum item. Clique em Adicionar para incluir.
          </p>
        </template>
      </div>
    </div>
  </div>
</template>
