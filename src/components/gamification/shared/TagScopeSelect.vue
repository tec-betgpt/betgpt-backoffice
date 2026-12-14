<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Check, ChevronsUpDown, Search } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import tagsService from "@/services/tags";
import { cn } from "@/lib/utils";
import type { TagRef } from "@/contracts/gamification";

const props = defineProps<{
  modelValue: number[];
  projectId: string | number;
  tags?: TagRef[];
  placeholder?: string;
  disabled?: boolean;
}>();

const emit = defineEmits<{ "update:modelValue": [value: number[]] }>();

const open = ref(false);
const loading = ref(false);
const search = ref("");
const loaded = ref<TagRef[]>(props.tags ?? []);

const available = computed(() => (props.tags ?? loaded.value));

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase();
  if (!term) return available.value;
  return available.value.filter((tag) => tag.name.toLowerCase().includes(term));
});

const summary = computed(() => {
  if (!props.modelValue.length) return props.placeholder ?? "Todas as tags";
  const names = available.value
    .filter((tag) => props.modelValue.includes(tag.id))
    .map((tag) => tag.name);
  return names.length ? names.join(", ") : `${props.modelValue.length} tags`;
});

async function loadTags() {
  if (props.tags?.length) return;
  loading.value = true;
  try {
    loaded.value = await tagsService.list({ filter_id: props.projectId });
  } catch {
    loaded.value = [];
  } finally {
    loading.value = false;
  }
}

watch(open, (value) => {
  if (value) void loadTags();
});

function toggle(id: number) {
  const next = props.modelValue.includes(id)
    ? props.modelValue.filter((tagId) => tagId !== id)
    : [...props.modelValue, id].sort((a, b) => a - b);

  emit("update:modelValue", next);
}
</script>

<template>
  <div class="relative">
    <Button
      type="button"
      variant="outline"
      data-test="trigger"
      :disabled="disabled"
      :class="cn('w-full justify-between font-normal', !modelValue.length && 'text-muted-foreground')"
      @click="open = !open"
    >
      <span class="truncate">{{ summary }}</span>
      <ChevronsUpDown class="ml-2 h-4 w-4 shrink-0 opacity-50" />
    </Button>

    <div
      v-if="open"
      class="absolute z-50 mt-1 w-full rounded-md border border-border bg-popover shadow-md"
    >
      <div class="flex items-center gap-2 border-b border-border px-2 py-1.5">
        <Search class="h-4 w-4 shrink-0 text-muted-foreground" />
        <Input
          v-model="search"
          data-test="search"
          placeholder="Buscar tag..."
          class="h-7 border-0 bg-transparent px-0 text-sm focus-visible:ring-0"
        />
      </div>

      <div class="max-h-56 overflow-y-auto p-1">
        <p v-if="loading" class="px-2 py-3 text-center text-xs text-muted-foreground">
          Carregando...
        </p>
        <template v-else>
          <button
            v-for="tag in filtered"
            :key="tag.id"
            type="button"
            :data-test="`tag-${tag.id}`"
            class="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
            @click="toggle(tag.id)"
          >
            <Check
              :class="cn('h-4 w-4', modelValue.includes(tag.id) ? 'opacity-100' : 'opacity-0')"
            />
            <span class="truncate">{{ tag.name }}</span>
          </button>
          <p v-if="!filtered.length" class="px-2 py-3 text-center text-xs text-muted-foreground">
            Nenhuma tag encontrada.
          </p>
        </template>
      </div>
    </div>
  </div>
</template>
