<template>
  <div class="space-y-4 md:space-y-6 p-4 md:p-10 pb-16 w-full bg-slate-50/30 dark:bg-transparent min-h-screen transition-colors">
    <!-- Header com Navegação -->
    <div class="flex items-center gap-3 md:gap-4">
      <Button variant="outline" size="icon" @click="$router.push({ name: 'clients' })" class="h-8 w-8 md:h-10 md:w-10">
        <ChevronLeft class="h-4 w-4" />
      </Button>
      <div>
        <h2 class="text-xl md:text-3xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">Perfil do Cliente</h2>
        <p class="text-xs md:text-sm text-muted-foreground line-clamp-1">Gerenciamento detalhado e histórico de atividade.</p>
      </div>

      <div class="ml-auto flex items-center gap-2">
        <DropdownMenu v-if="showProjectSelector">
          <DropdownMenuTrigger as-child>
            <Button variant="outline" class="gap-2 max-w-[220px]">
              <ProjectAvatar
                v-if="currentScopeProject"
                :name="currentScopeProject.name"
                :logo-url="currentScopeProject.logo_url"
                class="h-5 w-5"
              />
              <span class="truncate">{{ currentScopeProject?.name ?? 'Todos os projetos' }}</span>
              <ChevronsUpDown class="h-4 w-4 shrink-0 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-56">
            <DropdownMenuLabel class="text-xs text-muted-foreground">
              Projeto das métricas
            </DropdownMenuLabel>
            <DropdownMenuItem class="gap-2" @click="clearProjectScope">
              <ProjectAvatar
                :name="workspaceStore.activeGroupProject?.name ?? ''"
                :logo-url="null"
                class="h-5 w-5"
              />
              <span class="flex-1 truncate">Todos os projetos</span>
              <Check v-if="selectedProjectScopeId == null" class="h-4 w-4" />
            </DropdownMenuItem>
            <DropdownMenuItem
              v-for="project in playerProjects"
              :key="project.id"
              class="gap-2"
              @click="selectProjectScope(project)"
            >
              <ProjectAvatar :name="project.name" :logo-url="project.logo_url" class="h-5 w-5" />
              <span class="flex-1 truncate">{{ project.name }}</span>
              <Check v-if="project.id === selectedProjectScopeId" class="h-4 w-4" />
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <div ref="playerSearchRef" class="relative w-full max-w-xs md:max-w-sm">
        <div class="relative">
          <SearchIcon class="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            v-model="playerSearchQuery"
            type="text"
            placeholder="Pesquisar outro cliente..."
            class="pl-8 pr-8"
            @input="onPlayerSearchInput"
            @focus="onPlayerSearchFocus"
          />
          <span class="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
            <Loader2Icon
              v-show="isSearchingPlayers"
              class="h-4 w-4 shrink-0 animate-spin text-slate-400"
            />
          </span>
        </div>

        <div
          v-if="playerSearchOpen"
          class="absolute z-50 mt-1 w-full rounded-md border bg-background shadow-md overflow-hidden"
        >
          <template v-if="!isSearchingPlayers">
            <p v-if="!playerSearchQuery.trim()" class="p-3 text-sm text-muted-foreground text-center">Digite para pesquisar...</p>
            <p v-else-if="!playerSearchResults.length" class="p-3 text-sm text-muted-foreground text-center">Nenhum cliente encontrado.</p>
            <ul v-else class="max-h-72 overflow-y-auto py-1">
              <li
                v-for="result in playerSearchResults"
                :key="result.id"
                @click="selectPlayer(result)"
                class="flex cursor-pointer items-center justify-between gap-2 px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <span class="truncate font-medium">{{ result.name || 'Não Informado' }}</span>
                <span class="truncate text-xs text-muted-foreground">{{ result.email }}</span>
              </li>
            </ul>
          </template>
        </div>
        </div>
      </div>
    </div>

    <div v-if="isLoading && !player" class="space-y-6">
      <Skeleton class="h-32 w-full rounded-xl" />
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <Skeleton v-for="i in 5" :key="i" class="h-28 w-full rounded-xl" />
      </div>
      <Skeleton class="h-96 w-full rounded-xl" />
    </div>

    <div v-else-if="player" class="space-y-4 md:space-y-6 animate-in fade-in duration-500">
      <!-- Perfil Principal -->
      <PlayerProfileHeader 
        :player="player" 
        :reload="() => fetchHistory(1)" 
        :filter-id="currentFilterId" 
      />

      <!-- KPIs Financeiros -->
      <PlayerFinancialStats :stats="financialStats" />

      <PlayerSmarticoInsights
        :player-id="player.id"
        :project-id="currentFilterId"
      />

      <!-- Conteúdo em Grade -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Coluna Esquerda: Perfil e Tags -->
        <div class="lg:col-span-4 space-y-6">
          <!-- Informações Pessoais -->
          <Card class="shadow-sm border-none md:border">
            <CardHeader>
              <CardTitle class="text-lg">Informações Pessoais</CardTitle>
            </CardHeader>
            <CardContent class="grid grid-cols-1 sm:grid-cols-2 gap-y-4 md:gap-y-6 gap-x-4">
              <div class="space-y-1">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">CPF / Documento</p>
                <p class="text-sm font-medium">{{ player.document || player.cpf || 'Não informado' }}</p>
              </div>
              <div class="space-y-1">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">EXTERNAL_ID</p>
                <p class="text-sm font-medium">{{ player.external_id || 'Não informado' }}</p>
              </div>
              <div class="space-y-1 sm:col-span-2">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">REFERRER_ID</p>
                <p class="text-sm font-medium">
                  <template v-if="player.referrer_id">
                    <router-link
                      v-if="canAccessClientManagement && player.referrer_player"
                      :to="{ name: 'clients.show', params: { id: String(player.referrer_player.id) } }"
                      class="text-primary hover:underline"
                    >
                      {{ player.referrer_id }}
                    </router-link>
                    <span v-else>{{ player.referrer_id }}</span>
                  </template>
                  <span v-else>Não informado</span>
                </p>
              </div>
            </CardContent>
          </Card>

          <!-- Endereço -->
          <Card class="shadow-sm border-none md:border">
            <CardHeader>
              <CardTitle class="text-lg">Endereço</CardTitle>
            </CardHeader>
            <CardContent class="grid grid-cols-1 sm:grid-cols-2 gap-y-4 md:gap-y-6 gap-x-4">
              <div class="space-y-1">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">CEP</p>
                <p class="text-sm font-medium">{{ player.zip_code || player.zip || player.cep || 'Não informado' }}</p>
              </div>
              <div class="space-y-1">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Rua</p>
                <p class="text-sm font-medium">{{ player.street || player.address || 'Não informado' }}</p>
              </div>
              <div class="space-y-1">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Número</p>
                <p class="text-sm font-medium">{{ player.address_number || player.number || '---' }}</p>
              </div>
              <div class="space-y-1">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Bairro</p>
                <p class="text-sm font-medium">{{ player.neighborhood || player.district || 'Não informado' }}</p>
              </div>
              <div class="space-y-1">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Cidade</p>
                <p class="text-sm font-medium">{{ player.city || 'Não informado' }}</p>
              </div>
              <div class="space-y-1">
                <p class="text-[10px] font-bold text-slate-400 uppercase tracking-tight">Estado</p>
                <p class="text-sm font-medium">{{ player.state || '---' }}</p>
              </div>
            </CardContent>
          </Card>

          <!-- Conectividade -->
          <Card class="shadow-sm border-none md:border">
            <CardHeader>
              <CardTitle class="text-lg">Conectividade</CardTitle>
            </CardHeader>
            <CardContent class="space-y-3 md:space-y-4">
              <div class="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50">
                <MapPinIcon class="h-4 w-4 md:h-5 md:w-5 text-slate-400" />
                <div>
                  <p class="text-[10px] text-slate-500 uppercase font-bold">Último IP</p>
                  <p class="text-xs md:text-sm font-mono">{{ player.last_ip || '---.---.---.---' }}</p>
                </div>
              </div>
              <div class="flex items-center gap-3 p-3 rounded-lg bg-slate-50 dark:bg-slate-900/50">
                <SmartphoneIcon class="h-4 w-4 md:h-5 md:w-5 text-slate-400" />
                <div>
                  <p class="text-[10px] text-slate-500 uppercase font-bold">Dispositivo</p>
                  <p class="text-xs md:text-sm font-medium">{{ player.last_device || 'Desconhecido' }}</p>
                  <p v-if="player.last_device_detail" class="text-xs text-muted-foreground">{{ player.last_device_detail }}</p>
                </div>
              </div>
              <p v-if="player.connectivity_source" class="text-xs text-muted-foreground">
                {{ player.connectivity_source === 'pulse' ? 'Pelo Elevate Pulse' : 'Pelo postback de login' }}
                · {{ formatDateTime(player.connectivity_at) }}
              </p>
            </CardContent>
          </Card>

          <!-- Tags -->
          <Card class="shadow-sm border-none md:border">
            <CardHeader>
              <CardTitle class="flex items-center gap-2 text-lg">
                <TagIcon class="h-5 w-5 text-slate-400" />
                Tags do Jogador
              </CardTitle>
              <CardDescription class="text-xs">Gerencie rótulos para segmentação e automação.</CardDescription>
            </CardHeader>
            <CardContent>
              <TagManager
                model-type="player"
                :model-id="player.id"
                :project-id="currentFilterId" 
              />
            </CardContent>
          </Card>

          <!-- Segmentos -->
          <Card class="shadow-sm border-none md:border">
            <CardHeader>
              <CardTitle class="flex items-center gap-2 text-lg">
                <FilterIcon class="h-5 w-5 text-slate-400" />
                Segmentos do Jogador
              </CardTitle>
              <CardDescription class="text-xs">Segmentos automática ou manualmente atribuídos.</CardDescription>
            </CardHeader>
            <CardContent>
              <SegmentManager :player="player" />
            </CardContent>
          </Card>
        </div>

        <!-- Coluna Direita: Histórico (Linha do Tempo) -->
        <div class="lg:col-span-8 space-y-6">
          <Card class="shadow-sm border-none md:border">
            <CardHeader class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4">
              <div>
                <CardTitle class="text-lg md:text-xl">Linha do Tempo</CardTitle>
                <CardDescription class="text-xs">Eventos registrados no sistema.</CardDescription>
              </div>
              <div class="w-full sm:w-auto">
                <Select v-model="selectedEventType">
                  <SelectTrigger class="w-full sm:w-[180px] h-9 text-xs">
                    <SelectValue placeholder="Filtrar tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Eventos</SelectItem>
                    <SelectItem v-for="opt in filterOptions" :key="opt.value" :value="opt.value">
                      {{ opt.label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent class="p-2 md:p-6">
              <div ref="timelineContainer" @scroll="handleScroll" class="max-h-[70vh] md:max-h-[800px] overflow-y-auto px-2 md:px-4">
                <PlayerTimeline :history="filteredHistory" @view-details="showHistoryEventDetails" />
                
                <div v-if="isHistoryLoading" class="flex justify-center py-6">
                  <Loader2Icon class="h-6 w-6 animate-spin text-slate-400" />
                </div>
                
                <div v-if="hasMoreHistory && !isHistoryLoading" class="flex justify-center py-4">
                  <Button variant="ghost" size="sm" class="text-xs" @click="fetchHistory(currentPage + 1)">
                    Carregar mais registros
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <PlayerPulseCard v-if="projectIdForTimeline && player?.id" :project-id="projectIdForTimeline" :player-id="Number(player.id)" />

          <Card v-if="playerContact" class="shadow-sm border-none md:border">
            <CardHeader class="pb-4">
              <CardTitle class="text-lg md:text-xl">Timeline de Comunicação</CardTitle>
              <CardDescription class="text-xs">
                Eventos canônicos consolidados por contato (telefone ou e-mail).
              </CardDescription>
            </CardHeader>
            <CardContent class="p-2 md:p-6 pt-0">
              <ContactTimeline :contact="playerContact" :project-id="projectIdForTimeline" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>

    <!-- Dialog de Detalhes do Evento (Responsivo) -->
    <Dialog :open="isHistoryDetailDialogOpen" @update:open="isHistoryDetailDialogOpen = false">
      <DialogContent v-if="selectedHistoryEvent" class="w-[95vw] sm:max-w-4xl max-h-[90vh] overflow-y-auto p-4 md:p-6">
        <DialogHeader>
          <DialogTitle class="text-lg md:text-xl">{{ selectedHistoryEvent.title }}</DialogTitle>
          <DialogDescription class="text-xs">
            Registrado em {{ formatDateTime(selectedHistoryEvent.date) }}
          </DialogDescription>
        </DialogHeader>
        
        <div class="space-y-4 py-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div class="p-3 rounded-lg border dark:border-slate-800">
              <p class="text-[10px] text-slate-500 uppercase font-bold mb-1">Tipo de Evento</p>
              <Badge variant="outline" class="text-xs">{{ eventTypeLabels[selectedHistoryEvent.type] || selectedHistoryEvent.type }}</Badge>
            </div>
            <div class="p-3 rounded-lg border dark:border-slate-800">
              <p class="text-[10px] text-slate-500 uppercase font-bold mb-1">Descrição</p>
              <p class="text-xs leading-relaxed">{{ selectedHistoryEvent.description }}</p>
            </div>
          </div>

          <div v-if="selectedHistoryEvent.payload">
            <div class="flex items-center justify-between mb-2">
              <p class="text-[10px] text-slate-500 uppercase font-bold">Payload (JSON)</p>
              <Button variant="ghost" size="sm" @click="copyPayload" class="h-7 text-[10px]">
                Copiar
              </Button>
            </div>
            <pre class="bg-slate-950 text-slate-100 p-3 md:p-4 rounded-xl text-[10px] md:text-xs overflow-x-hidden overflow-y-auto whitespace-pre-wrap break-words max-h-96 md:max-h-[500px] border border-slate-800 shadow-inner"><code>{{ JSON.stringify(selectedHistoryEvent.payload, null, 2) }}</code></pre>
          </div>
        </div>

        <DialogFooter class="flex-col sm:flex-row gap-2">
          <Button variant="outline" @click="isHistoryDetailDialogOpen = false" class="w-full sm:w-auto">Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useScreenContext } from "@/composables/useScreenContext";
import { useRoute, useRouter } from "vue-router";
import { 
  ChevronLeft, ChevronsUpDown, Check, Loader2Icon, MapPinIcon, 
  SmartphoneIcon, TagIcon, FilterIcon, SearchIcon 
} from "lucide-vue-next";
import { onClickOutside } from "@vueuse/core";
import Players from "@/services/players";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import moment from "moment";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TagManager from "@/components/custom/TagManager.vue";
import SegmentManager from "@/components/custom/SegmentManager.vue";
import PlayerProfileHeader from "@/components/players/PlayerProfileHeader.vue";
import PlayerFinancialStats from "@/components/players/PlayerFinancialStats.vue";
import PlayerSmarticoInsights from "@/components/players/PlayerSmarticoInsights.vue";
import PlayerTimeline from "@/components/players/PlayerTimeline.vue";
import ContactTimeline from "@/components/observability/ContactTimeline.vue";
import PlayerPulseCard from "@/components/players/PlayerPulseCard.vue";
import { useWorkspaceStore } from "@/stores/workspace";
import { Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import ProjectAvatar from "@/components/custom/ProjectAvatar.vue";
import type { PlayerProjectSummary } from "@/contracts/playerProjectSummary";
import { Input } from "@/components/ui/input";

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();
const hasPermission = (permissionName: string) =>
  Boolean((authStore.user as any)?.roles?.some((role: any) =>
    role.permissions?.some((permission: any) => permission.name === permissionName),
  ));
const canAccessClientManagement = computed(() =>
  hasPermission("access-to-client-management"),
);
const player = ref();
const history = ref<any[]>([]);
const isLoading = ref(true);
const isHistoryLoading = ref(false);
const currentPage = ref(1);
const lastPage = ref(1);
const timelineContainer = ref(null);
const activeTab = ref('activity');

const workspaceStore = useWorkspaceStore();
const activeGroupProjectId = computed(() => workspaceStore.activeGroupProject?.id ?? null);

const selectedProjectScopeId = ref<number | null>(null);
const currentFilterId = computed(() =>
  selectedProjectScopeId.value != null
    ? `project_${selectedProjectScopeId.value}`
    : activeGroupProjectId.value,
);
const availableProjects = ref<PlayerProjectSummary[]>([]);
const playerProjects = computed<PlayerProjectSummary[]>(() => availableProjects.value);
const currentScopeProject = computed(
  () => playerProjects.value.find((p) => p.id === selectedProjectScopeId.value) ?? null,
);
const showProjectSelector = computed(() => playerProjects.value.length > 1);

const playerContact = computed(() => {
  if (!player.value) return null;
  const phone = String(player.value.phone ?? "").trim();
  if (phone) return phone;
  const email = String(player.value.email ?? "").trim();
  return email || null;
});

const projectIdForTimeline = computed(() =>
  Number(workspaceStore.activeGroupProject?.project_id ?? 0),
);

const playerSearchQuery = ref('');
const playerSearchResults = ref<any[]>([]);
const isSearchingPlayers = ref(false);
const playerSearchOpen = ref(false);
const playerSearchRef = ref<HTMLElement | null>(null);
let playerSearchTimeout: any = null;

const fetchPlayerSearch = async (query: string) => {
  const q = String(query ?? '').trim();
  if (!q) {
    playerSearchResults.value = [];
    isSearchingPlayers.value = false;
    return;
  }

  isSearchingPlayers.value = true;
  try {
    const response = await Players.index({
      search: q,
      filter_id: activeGroupProjectId.value,
      per_page: 10,
    });
    playerSearchResults.value = response.data ?? [];
  } catch (error) {
    console.error(error);
    playerSearchResults.value = [];
  } finally {
    isSearchingPlayers.value = false;
  }
};

const onPlayerSearchInput = () => {
  playerSearchOpen.value = true;
  clearTimeout(playerSearchTimeout);
  playerSearchTimeout = setTimeout(() => {
    fetchPlayerSearch(playerSearchQuery.value);
  }, 400);
};

const onPlayerSearchFocus = () => {
  playerSearchOpen.value = true;
  if (!playerSearchQuery.value.trim()) return;
  clearTimeout(playerSearchTimeout);
  fetchPlayerSearch(playerSearchQuery.value);
};

const selectPlayer = (result: any) => {
  playerSearchQuery.value = '';
  playerSearchResults.value = [];
  playerSearchOpen.value = false;
  router.push({ name: 'clients.show', params: { id: String(result.id) } });
};

onClickOutside(playerSearchRef, () => {
  playerSearchOpen.value = false;
});

// Screen Context
useScreenContext("Perfil do Cliente", () => ({
  player_id: player.value?.id,
  player_name: player.value ? `${player.value.first_name} ${player.value.last_name}` : ''
}), "/v1/players/{id}");

// KPIs financeiros (Idealmente viriam do backend, senão calculamos do histórico se houver tudo lá)
const financialStats = computed(() => {
  if (!player.value) {
    return {
      total_deposits: 0,
      total_withdrawals: 0,
      deposits_count: 0,
      withdrawals_count: 0,
      ggr: 0,
      total_logins: 0,
      last_login_at: null,
      is_online: false,
      last_presence_at: null,
      first_deposit_at: null,
      first_deposit_value: 0,
      last_deposit_at: null,
      last_withdrawal_at: null,
    };
  }

  return {
    total_deposits: player.value.total_deposits || 0,
    total_withdrawals: player.value.total_withdrawals || 0,
    deposits_count: player.value.deposits_count || 0,
    withdrawals_count: player.value.withdrawals_count || 0,
    ggr: (player.value.total_deposits || 0) - (player.value.total_withdrawals || 0),
    total_logins: player.value.total_logins || 0,
    last_login_at: player.value.last_login_at || null,
    is_online: Boolean(player.value.is_online),
    last_presence_at: player.value.last_presence_at || null,
    first_deposit_at: player.value.first_deposit_at || null,
    first_deposit_value: player.value.first_deposit_value || 0,
    last_deposit_at: player.value.last_deposit_at || null,
    last_withdrawal_at: player.value.last_withdrawal_at || null,
  };
});

const isHistoryDetailDialogOpen = ref(false);
const selectedHistoryEvent = ref(null);

const showHistoryEventDetails = (event) => {
  selectedHistoryEvent.value = event;
  isHistoryDetailDialogOpen.value = true;
};

const selectedEventType = ref('all');

const eventTypeLabels: Record<string, string> = {
  call: 'Ligação',
  deposit: 'Depósito',
  withdrawal: 'Saque',
  login: 'Login',
  presence: 'Presença',
  segment: 'Segmento',
  protection_list: 'Lista de proteção',
  profile_update: 'Perfil',
  tag: 'Tag',
};

const filterOptions = computed(() => {
  const uniqueTypes = new Set(history.value.map(event => event.type));
  return Array.from(uniqueTypes).map(type => ({
    value: type,
    label: eventTypeLabels[type] || type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' '),
  }));
});

const filteredHistory = computed(() => {
  if (selectedEventType.value === 'all') return history.value;
  return history.value.filter(event => event.type === selectedEventType.value);
});

const hasMoreHistory = computed(() => currentPage.value < lastPage.value);

const fetchHistory = async (page = 1) => {
  if (page > 1 && (isHistoryLoading.value || !hasMoreHistory.value)) return;

  if (page > 1) isHistoryLoading.value = true;
  else isLoading.value = true;

  try {
    const params = {
      filter_id: currentFilterId.value,
      include: 'history',
      page: page,
    };
    const data = await Players.show(route.params.id as string, params);

    if (page === 1) {
      player.value = data;
      history.value = data.history.data;
      if (Array.isArray(data.projects)) {
        const merged = new Map(availableProjects.value.map((p) => [p.id, p]));
        for (const p of data.projects) merged.set(p.id, p);
        availableProjects.value = [...merged.values()];
      }
    } else {
      history.value.push(...data.history.data);
    }

    currentPage.value = data.history.current_page;
    lastPage.value = data.history.last_page;
  } catch (e: any) {
    console.error(e);
    if (e?.response?.status === 404) {
      toast.error("Cliente não encontrado", {
        description: "Este cliente não pertence ao projeto ou grupo selecionado.",
      });
      router.push({ name: "clients" });
      return;
    }
    toast.error("Erro", { description: "Falha ao carregar dados do cliente." });
  } finally {
    isLoading.value = false;
    isHistoryLoading.value = false;
  }
};

const handleScroll = () => {
  const el = timelineContainer.value;
  if (el) {
    const bottomOfWindow = el.scrollTop + el.clientHeight >= el.scrollHeight - 50;
    if (bottomOfWindow && hasMoreHistory.value && !isHistoryLoading.value) {
      fetchHistory(currentPage.value + 1);
    }
  }
};

function resetProfileStateForNewClient() {
  currentPage.value = 1;
  lastPage.value = 1;
  history.value = [];
  player.value = undefined;
  selectedEventType.value = "all";
  isHistoryDetailDialogOpen.value = false;
  selectedHistoryEvent.value = null;
  selectedProjectScopeId.value = null;
  availableProjects.value = [];
}

const selectProjectScope = (project: PlayerProjectSummary) => {
  if (project.id === selectedProjectScopeId.value) return;

  selectedProjectScopeId.value = project.id;
  currentPage.value = 1;
  lastPage.value = 1;
  history.value = [];
  selectedEventType.value = "all";
  fetchHistory(1);
};

const clearProjectScope = () => {
  if (selectedProjectScopeId.value == null) return;

  selectedProjectScopeId.value = null;
  currentPage.value = 1;
  lastPage.value = 1;
  history.value = [];
  selectedEventType.value = "all";
  fetchHistory(1);
};

watch(
  [() => route.params.id, activeGroupProjectId],
  ([newId]) => {
    if (newId === undefined || newId === "") return;
    resetProfileStateForNewClient();
    fetchHistory(1);
  },
  { immediate: true },
);

const formatDateTime = (date: any) => {
  if (!date) return '---';
  const parsed = moment(date);
  return parsed.isValid() ? parsed.format('DD/MM/YYYY HH:mm') : '---';
};

const copyPayload = () => {
  if (selectedHistoryEvent.value?.payload) {
    navigator.clipboard.writeText(JSON.stringify(selectedHistoryEvent.value.payload, null, 2));
    toast("Copiado!", { description: "Payload copiado para a área de transferência." });
  }
};
</script>

<style scoped>
.overflow-y-auto::-webkit-scrollbar {
  width: 4px;
}
.overflow-y-auto::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 20px;
}
.dark .overflow-y-auto::-webkit-scrollbar-thumb {
  background-color: #334155;
}
</style>
