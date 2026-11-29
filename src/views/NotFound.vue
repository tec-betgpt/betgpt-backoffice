<template>
  <div
    class="flex items-center justify-center p-4"
    :class="standalone ? 'min-h-screen bg-muted/40' : 'min-h-[70vh]'"
  >
    <div class="w-full max-w-md text-center">
      <p class="text-6xl font-bold tracking-tight text-muted-foreground/40">404</p>
      <h1 class="mt-4 text-xl font-semibold">Página não encontrada</h1>
      <p class="mt-2 text-sm text-muted-foreground">
        O endereço
        <code class="break-all rounded bg-muted px-1.5 py-0.5 text-xs">{{ route.path }}</code>
        não existe ou mudou de lugar.
      </p>

      <div class="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <Button v-if="canGoBack" variant="outline" @click="router.back()">
          <ArrowLeft />
          Voltar
        </Button>
        <Button @click="goHome">
          <Home />
          {{ authStore.user ? "Ir para o início" : "Ir para o login" }}
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { ArrowLeft, Home } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth";

defineProps<{
  /** Fora da casca do app (versão atual ou sem login): ocupa a tela toda. */
  standalone?: boolean;
}>();

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const canGoBack = computed(() => typeof window !== "undefined" && window.history.state?.back != null);

const goHome = () => router.push({ name: authStore.user ? "home" : "login" });
</script>
