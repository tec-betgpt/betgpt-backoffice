<script setup lang="ts">
import { ref } from "vue";
import { ImagePlus, Loader2, Upload, X } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadGamificationMedia } from "@/services/gamification/media";
import { toast } from "vue-sonner";
import { cn } from "@/lib/utils";

const props = defineProps<{
  modelValue: string | null;
  hint?: string;
  ratio?: string;
  class?: string;
}>();

const emit = defineEmits<{ "update:modelValue": [value: string | null] }>();

const uploading = ref(false);
const dragging = ref(false);
const showUrl = ref(false);
const url = ref("");

function applyUrl(value: string) {
  const trimmed = value.trim();
  emit("update:modelValue", trimmed.length ? trimmed : null);
}

async function upload(file: File | undefined | null) {
  if (!file) return;
  uploading.value = true;
  try {
    const { url: uploaded } = await uploadGamificationMedia(file);
    emit("update:modelValue", uploaded);
  } catch {
    toast.error("Não foi possível enviar a imagem.");
  } finally {
    uploading.value = false;
  }
}

function onFileChange(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0];
  void upload(file);
}

function onDrop(event: DragEvent) {
  dragging.value = false;
  void upload(event.dataTransfer?.files?.[0]);
}
</script>

<template>
  <div :class="cn('space-y-2', props.class)">
    <div
      v-if="modelValue"
      class="flex items-center gap-3 rounded-lg border border-border bg-muted/20 p-3"
    >
      <img
        :src="modelValue"
        alt=""
        class="h-16 w-16 rounded-md border border-border object-contain bg-background"
      />
      <div class="flex flex-1 flex-col gap-1 text-xs text-muted-foreground">
        <span class="truncate">{{ modelValue }}</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          class="w-fit"
          :disabled="uploading"
          @click="($refs.file as HTMLInputElement)?.click()"
        >
          <Loader2 v-if="uploading" class="mr-2 h-3.5 w-3.5 animate-spin" />
          <Upload v-else class="mr-2 h-3.5 w-3.5" />
          Trocar imagem
        </Button>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        data-test="remove"
        class="text-destructive hover:text-destructive"
        @click="emit('update:modelValue', null)"
      >
        <X class="mr-1 h-3.5 w-3.5" />
        Remover
      </Button>
    </div>

    <div
      v-else
      role="button"
      tabindex="0"
      :class="
        cn(
          'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-muted/10 p-6 text-center transition-colors',
          dragging ? 'border-primary bg-primary/5' : 'hover:border-primary/60',
        )
      "
      @click="($refs.file as HTMLInputElement)?.click()"
      @keydown.enter="($refs.file as HTMLInputElement)?.click()"
      @dragover.prevent="dragging = true"
      @dragleave.prevent="dragging = false"
      @drop.prevent="onDrop"
    >
      <Loader2 v-if="uploading" class="h-6 w-6 animate-spin text-muted-foreground" />
      <ImagePlus v-else class="h-6 w-6 text-muted-foreground" />
      <p class="text-sm font-medium text-primary">Clique para fazer upload</p>
      <p class="text-xs text-muted-foreground">ou arraste e solte aqui</p>
    </div>

    <input ref="file" type="file" accept="image/*" class="hidden" @change="onFileChange" />

    <button
      type="button"
      data-test="url-toggle"
      class="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      @click="showUrl = !showUrl"
    >
      Ou inserir URL manualmente
    </button>

    <Input
      v-if="showUrl"
      v-model="url"
      data-test="url-input"
      type="text"
      placeholder="https://..."
      class="h-9"
      @blur="applyUrl(url)"
      @keydown.enter.prevent="applyUrl(url)"
    />

    <p v-if="hint" class="text-xs text-amber-500">{{ hint }}</p>
  </div>
</template>
