<script setup lang="ts">
import { ref } from "vue";
import { Download, Upload } from "lucide-vue-next";
import { Button } from "@/components/ui/button";

defineProps<{ disabled?: boolean }>();
const emit = defineEmits<{ import: [file: File]; export: [] }>();

const input = ref<HTMLInputElement | null>(null);

function onChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file) emit("import", file);
  (event.target as HTMLInputElement).value = "";
}
</script>

<template>
  <div class="flex items-center gap-2">
    <Button
      variant="outline"
      size="sm"
      type="button"
      data-test="import-json"
      :disabled="disabled"
      @click="input?.click()"
    >
      <Upload class="mr-1.5 h-3.5 w-3.5" />
      Importar JSON
    </Button>
    <Button
      variant="outline"
      size="sm"
      type="button"
      data-test="export-json"
      :disabled="disabled"
      @click="emit('export')"
    >
      <Download class="mr-1.5 h-3.5 w-3.5" />
      Exportar
    </Button>
    <input ref="input" type="file" accept="application/json,.json" class="hidden" @change="onChange" />
  </div>
</template>
