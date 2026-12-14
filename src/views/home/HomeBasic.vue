<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { ChevronRight } from "lucide-vue-next";
import { Card } from "@/components/ui/card";
import InvoiceDueNoticeComponent from "@/components/invoices/InvoiceDueNoticeComponent.vue";
import { useAuthStore } from "@/stores/auth";
import { useWorkspaceStore } from "@/stores/workspace";
import { useNavAccess } from "@/navigation/access";
import { WORKSPACE_NAV } from "@/navigation/registry";

defineProps<{ isShowValues?: boolean }>();

const router = useRouter();
const auth = useAuthStore();
const workspace = useWorkspaceStore();
const { visibleGroups, resolveTo } = useNavAccess();

const firstName = computed(() => (auth.user as any)?.first_name ?? "");

const greeting = computed(() => {
  const hour = new Date().getHours();
  if (hour < 12) return "Bom dia";
  if (hour < 18) return "Boa tarde";
  return "Boa noite";
});

// Mesmos itens do menu do workspace, sem o próprio Dashboard; na versão atual só entram as rotas que existem nela.
const sections = computed(() =>
  visibleGroups(WORKSPACE_NAV, "workspace")
    .map((group) => ({
      ...group,
      items: group.items
        .map((item) => ({ item, to: resolveTo(item) }))
        .filter(({ to }) => to && to.name !== "workspace.home" && router.hasRoute(to.name as string)),
    }))
    .filter((group) => group.items.length > 0),
);
</script>

<template>
  <div class="mx-auto w-full max-w-7xl pb-12">
    <InvoiceDueNoticeComponent class="relative z-30 mt-5 mb-4" @released="auth.fetchUser()" />

    <div class="pb-6 pt-2">
      <h1 class="text-2xl font-semibold tracking-tight">{{ greeting }}{{ firstName ? `, ${firstName}` : "" }}</h1>
      <p class="mt-1 text-sm text-muted-foreground">
        {{ workspace.activeGroupProject?.name }}
      </p>
    </div>

    <template v-if="sections.length">
      <p class="pb-4 text-sm text-muted-foreground">Estas são as áreas liberadas para você.</p>

      <div class="space-y-6">
        <section v-for="section in sections" :key="section.id">
          <h2 v-if="section.label" class="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
            {{ section.label }}
          </h2>
          <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <router-link v-for="{ item, to } in section.items" :key="item.id" :to="to!" class="group">
              <Card class="flex items-center gap-3 p-4 transition-colors group-hover:border-primary/40 group-hover:bg-accent/40">
                <span class="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <component :is="item.icon" class="size-4" />
                </span>
                <span class="min-w-0 flex-1 truncate text-sm font-medium">{{ item.label }}</span>
                <ChevronRight class="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
              </Card>
            </router-link>
          </div>
        </section>
      </div>
    </template>

    <Card v-else class="p-6 text-sm text-muted-foreground">
      Seu perfil ainda não tem nenhuma área liberada neste projeto. Fale com o administrador da conta.
    </Card>
  </div>
</template>
