<script setup lang="ts">
import { FolderOpen } from "lucide-vue-next";
import { Button } from "@/components/ui/button";

const emit = defineEmits<{ open: [] }>();
</script>

<template>
  <div class="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-border p-10 text-center">
    <FolderOpen class="h-8 w-8 text-muted-foreground" />
    <p class="text-sm text-muted-foreground">Selecione um projeto no workspace para continuar.</p>
    <Button variant="outline" @click="emit('open')">Abrir seletor</Button>
  </div>
</template>
