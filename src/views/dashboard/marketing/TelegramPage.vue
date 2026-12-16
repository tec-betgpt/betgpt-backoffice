<template>
  <Tabs :model-value="activeTab" class="w-full" @update:modelValue="changeTab">
    <div class="space-y-5 p-10 pb-0 max-[450px]:p-2">
      <div>
        <h2 class="text-2xl font-bold tracking-tight">Telegram</h2>
        <p class="text-muted-foreground">Bots, grupos e templates para postar nos grupos e canais do Telegram.</p>
      </div>
      <TabsList v-if="projectId" class="flex w-full justify-start overflow-x-auto">
        <TabsTrigger value="bots">Bots</TabsTrigger>
        <TabsTrigger value="groups">Grupos</TabsTrigger>
        <TabsTrigger value="templates">Templates</TabsTrigger>
      </TabsList>
    </div>

    <div v-if="!projectId" class="px-10 pb-16 pt-6 max-[450px]:p-2">
      <Card>
        <CardContent class="py-10 text-center text-muted-foreground">
          Bots e grupos do Telegram são por projeto. Abra um projeto para configurar.
        </CardContent>
      </Card>
    </div>

    <template v-else>
      <Alert v-if="errorMessage" variant="destructive" class="mx-10 mt-6 w-auto">
        <AlertTitle>Falha ao carregar o Telegram</AlertTitle>
        <AlertDescription>{{ errorMessage }}</AlertDescription>
      </Alert>
      <TabsContent value="bots" class="px-10 pb-16 pt-6 max-[450px]:p-2">
        <TelegramBotsTab :project-id="projectId" :bots="bots" :loading="loading" @reload="load" />
      </TabsContent>
      <TabsContent value="groups" class="px-10 pb-16 pt-6 max-[450px]:p-2">
        <TelegramChatsTab :project-id="projectId" :bots="bots" :chats="chats" :loading="loading" @reload="load" />
      </TabsContent>
      <TabsContent value="templates" class="px-10 pb-16 pt-6 max-[450px]:p-2">
        <MarketingAssetsPage channel="telegram" embedded />
      </TabsContent>
    </template>
  </Tabs>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import MarketingAssetsPage from "@/components/marketing/MarketingAssetsPage.vue";
import TelegramBotsTab from "@/components/marketing/telegram/TelegramBotsTab.vue";
import TelegramChatsTab from "@/components/marketing/telegram/TelegramChatsTab.vue";
import type { TelegramBot, TelegramChat } from "@/contracts/telegram";
import { apiErrorMessage, listTelegramBots, listTelegramChats } from "@/services/telegram";
import { useWorkspaceStore } from "@/stores/workspace";

const TABS = ["bots", "groups", "templates"];
const route = useRoute();
const router = useRouter();
const workspace = useWorkspaceStore();

const projectId = computed(() => (workspace.isGroupWorkspace ? null : workspace.numericProjectId));
const activeTab = computed(() => {
  const tab = String(route.query.tab ?? "bots");
  return TABS.includes(tab) ? tab : "bots";
});

const bots = ref<TelegramBot[]>([]);
const chats = ref<TelegramChat[]>([]);
const loading = ref(false);
const errorMessage = ref("");

watch(projectId, load, { immediate: true });

async function load() {
  bots.value = [];
  chats.value = [];
  errorMessage.value = "";
  const id = projectId.value;
  if (!id) return;

  loading.value = true;
  try {
    const [botList, chatList] = await Promise.all([listTelegramBots(id), listTelegramChats(id)]);
    if (id !== projectId.value) return;
    bots.value = botList;
    chats.value = chatList;
  } catch (error) {
    errorMessage.value = apiErrorMessage(error, "Não foi possível carregar bots e grupos.");
  } finally {
    loading.value = false;
  }
}

function changeTab(value: unknown) {
  router.replace({ name: "marketing.telegram", query: { ...route.query, tab: String(value) } });
}
</script>
