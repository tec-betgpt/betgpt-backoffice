<template>
  <div class="sms-funnel-page space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">SMS Insights</h2>
        <p class="text-muted-foreground">
          Relatórios de envio por SMS de um período específico.
        </p>
      </div>
      <div class="flex flex-col justify-end sm:flex-row gap-2 w-full">
        <CustomDatePicker v-model="selectedRange" />
      </div>
    </div>

    <div v-if="loading">
      <div class="grid gap-4 md:grid-cols-3 sm:grid-cols-1">
        <Card v-for="n in hasMemberAccess ? 5 : 3" :key="n">
          <div class="p-4 rounded shadow">
            <div class="flex justify-between items-center mb-2">
              <Skeleton class="h-4 w-1/3" />
              <Skeleton class="h-4 w-5" />
            </div>
            <Skeleton class="h-8 w-2/3 mb-2" />
          </div>
        </Card>
      </div>

      <div class="mt-4 grid gap-4 md:grid-cols-2 sm:grid-cols-1">
        <Card v-for="n in hasMemberAccess ? 6 : 5" :key="n">
          <div class="p-4 rounded shadow">
            <div class="flex justify-between items-center mb-2">
              <Skeleton class="h-4 w-1/3" />
              <Skeleton class="h-4 w-5" />
            </div>
            <Skeleton class="h-64 w-3/3 mb-2" />
          </div>
        </Card>
      </div>
    </div>

    <div v-else>
      <div class="grid gap-4 md:grid-cols-3 sm:grid-cols-1">
        <Card>
          <CardHeader
            class="flex flex-row items-center justify-between space-y-0 pb-2"
          >
            <div class="flex justify-between items-center">
              <Avatar
                class="wrapper-avatar mr-3 text-white border-gray-900 h-9 w-9 p-2"
                shape="square"
              >
                <Mail class="text-muted-foreground" />
              </Avatar>
              <CardTitle class="text-sm font-medium">SMS Contratado</CardTitle>
            </div>
            <GlossaryTooltipComponent
              :description="
                meta['sms.contracted'] ||
                'Quantidade total de SMS contratados no período selecionado.'
              "
            />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">
              +{{ formatNumber(last.sms.contracted) }}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            class="flex flex-row items-center justify-between space-y-0 pb-2"
          >
            <div class="flex justify-between items-center">
              <Avatar
                class="wrapper-avatar mr-3 text-white border-gray-900 h-9 w-9 p-2"
                shape="square"
              >
                <MailCheck class="text-muted-foreground" />
              </Avatar>
              <CardTitle class="text-sm font-medium">SMS Enviado</CardTitle>
            </div>
            <GlossaryTooltipComponent
              :description="
                meta['sms.sent'] ||
                'Quantidade total de SMS enviados no período selecionado.'
              "
            />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">
              +{{ formatNumber(last.sms.sent) }}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader
            class="flex flex-row items-center justify-between space-y-0 pb-2"
          >
            <div class="flex justify-between items-center">
              <Avatar
                class="wrapper-avatar mr-3 text-white border-gray-900 h-9 w-9 p-2"
                shape="square"
              >
                <MailPlus class="text-muted-foreground" />
              </Avatar>
              <CardTitle class="text-sm font-medium">SMS Disponivel</CardTitle>
            </div>
            <GlossaryTooltipComponent
              :description="
                meta['sms.available'] ||
                'Quantidade total de SMS disponíveis para envio no período selecionado.'
              "
            />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">
              +{{ formatNumber(last.sms.available) }}
            </div>
          </CardContent>
        </Card>

        <template v-if="hasMemberAccess">
          <Card>
            <CardHeader
              class="flex flex-row items-center justify-between space-y-0 pb-2"
            >
              <div class="flex justify-between items-center">
                <Avatar
                  class="wrapper-avatar mr-3 text-white border-gray-900 h-9 w-9 p-2"
                  shape="square"
                >
                  <ExternalLink class="text-muted-foreground" />
                </Avatar>
                <CardTitle class="text-sm font-medium">Total de Cliques</CardTitle>
              </div>
              <GlossaryTooltipComponent
                description="Quantidade total de cliques no período selecionado."
              />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">
                +{{ formatNumber(totals.clicks_total ?? 0) }}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader
              class="flex flex-row items-center justify-between space-y-0 pb-2"
            >
              <div class="flex justify-between items-center">
                <Avatar
                  class="wrapper-avatar mr-3 text-white border-gray-900 h-9 w-9 p-2"
                  shape="square"
                >
                  <CirclePercent class="text-muted-foreground" />
                </Avatar>
                <CardTitle class="text-sm font-medium">CTR Total</CardTitle>
              </div>
              <GlossaryTooltipComponent
                description="Taxa de cliques (cliques / SMS enviados) no período selecionado."
              />
            </CardHeader>
            <CardContent>
              <div class="text-2xl font-bold">
                {{ formatPercentage(totals.ctr_total ?? 0) }}
              </div>
            </CardContent>
          </Card>
        </template>

        <!-- Modal de Preview do SMS com Navegação -->
        <Dialog v-model:open="showSmsTemplateModal">
          <DialogContent
            class="sm:max-w-[600px] max-h-[90vh] grid-rows-[auto_minmax(0,1fr)_auto] p-0"
          >
            <DialogHeader class="p-6 pb-2">
              <DialogTitle>Preview do SMS</DialogTitle>
              <DialogDescription>
                Visualização do conteúdo do SMS: {{ selectedSmsCampaign?.name }}
                <span class="text-sm text-muted-foreground ml-2">
                  ({{ currentSmsIndex + 1 }} de
                  {{ currentTemplateItems.length }})
                </span>
              </DialogDescription>
            </DialogHeader>

            <div class="flex-1 overflow-hidden p-6 pb-0 pt-0">
              <!-- Loading state -->
              <div
                v-if="loadingSmsTemplate"
                class="flex items-center justify-center h-64"
              >
                <div class="flex flex-col items-center gap-2">
                  <LucideSpinner class="h-8 w-8 animate-spin" />
                  <p class="text-muted-foreground">Carregando preview...</p>
                </div>
              </div>

              <!-- Conteúdo do SMS -->
              <div v-else class="space-y-4">
                <div class="border rounded-lg p-4">
                  <p class="text-sm whitespace-pre-wrap">
                    {{
                      selectedSmsCampaign?.body || "Nenhum conteúdo disponível."
                    }}
                  </p>
                </div>

                <div
                  v-if="selectedSmsCampaign?.url"
                  class="flex items-center gap-2"
                >
                  <p class="text-sm font-medium">Link:</p>
                  <a
                    :href="selectedSmsCampaign.url"
                    target="_blank"
                    class="text-blue-600 hover:underline text-sm break-all"
                  >
                    {{ selectedSmsCampaign.url }}
                  </a>
                </div>
              </div>
            </div>

            <DialogFooter class="p-6 pt-0 flex justify-between">
              <div class="flex gap-2">
                <Button
                  variant="outline"
                  @click="navigateSms('prev')"
                  :disabled="currentSmsIndex === 0 || loadingSmsTemplate"
                >
                  <ArrowLeft class="h-4 w-4 mr-2" />
                  Anterior
                </Button>

                <Button
                  variant="outline"
                  @click="navigateSms('next')"
                  :disabled="
                    currentSmsIndex === currentTemplateItems.length - 1 ||
                    loadingSmsTemplate
                  "
                >
                  Próximo
                  <ArrowRight class="h-4 w-4 ml-2" />
                </Button>
              </div>

              <Button
                v-if="selectedSmsCampaign?.reference && hasMemberAccess"
                variant="secondary"
                @click="editTemplateModal(selectedSmsCampaign)"
              >
                Editar Template
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div
        class="grid gap-4 sm:grid-cols-1 mt-4"
        :class="hasMemberAccess ? 'md:grid-cols-2' : 'md:grid-cols-1'"
      >
        <PeriodComponent
          :period="sms"
          title="SMS Enviados"
          chart-name="smsfunnel-sent"
          chart-resource="SmsFunnel"
          :is-loading="loading"
          :glossary="meta['sms.sent'] || 'Dados de SMS Enviados'"
        />
        <PeriodComponent
          v-if="hasMemberAccess"
          :period="clicks"
          title="Cliques"
          chart-name="smsfunnel-clicks"
          chart-resource="SmsFunnel"
          :is-loading="loading"
          :glossary="meta['clicks'] || 'Dados de Cliques'"
        />
      </div>
    </div>

    <!-- Tabelas ficam montadas para preservar os campos de busca -->
    <Card class="w-full mt-4">
      <CardHeader>
        <CardTitle>Campanhas</CardTitle>
      </CardHeader>
      <CardContent>
        <CustomDataTable
          :data="campaigns"
          :columns="filteredCampaignColumns"
          :loading="loading || loadingCampaigns"
          :update-text="setSearchCampaigns"
          :find="applyCampaignFilter"
          :result="campaignsStats"
          :footer="true"
          :head="totalCampaigns"
          :formatters="formatters"
          :search-fields="[
            {
              key: 'name',
              placeholder: 'Buscar por nome da campanha...',
              label: 'Titulo da campanha',
            },
            {
              key: 'body',
              placeholder: 'Buscar por conteúdo da campanha...',
              label: 'Conteúdo da campanha',
            },
          ]"
        />
      </CardContent>
      <CardFooter class="py-4 w-full">
        <CustomPagination
          :pages="{
            current: campaignPages.current,
            last: campaignPages.last,
            total: campaignPages.total,
          }"
          :select-page="applyCampaignFilter"
          :per_pages="campaignPerPage"
          @update:perPages="(args) => (campaignPerPage = args)"
        />
      </CardFooter>
    </Card>

    <Card class="w-full mt-4">
      <CardHeader>
        <CardTitle>Broadcasts</CardTitle>
      </CardHeader>
      <CardContent>
        <CustomDataTable
          :data="broadcasts"
          :columns="filteredBroadcastColumns"
          :loading="loading || loadingBroadcasts"
          :update-text="setSearchBroadcasts"
          :find="applyBroadcastFilter"
          :result="broadcastsStats"
          :footer="true"
          :head="totalBroadcasts"
          :formatters="formatters"
          :search-fields="[
            {
              key: 'name',
              placeholder: 'Buscar por nome do broadcast...',
              label: 'Titulo do broadcast',
            },
            {
              key: 'body',
              label: 'Conteúdo do broadcast',
              placeholder: 'Buscar por conteúdo do broadcast...',
            },
            {
              key: 'last_send_date',
              type: 'date-range',
              label: 'Data do último envio',
              placeholder: 'Filtrar por última data de envio',
            },
          ]"
        />
      </CardContent>
      <CardFooter class="py-4 w-full">
        <CustomPagination
          :pages="{
            current: broadcastPages.current,
            last: broadcastPages.last,
            total: broadcastPages.total,
          }"
          :select-page="applyBroadcastFilter"
          :per_pages="broadcastPerPage"
          @update:perPages="(args) => (broadcastPerPage = args)"
        />
      </CardFooter>
    </Card>

    <Card v-if="canViewRecharges" class="w-full mt-4">
      <CardHeader>
        <CardTitle>Recargas</CardTitle>
      </CardHeader>

      <Separator />

      <CardContent>
        <div class="flex justify-end mb-2">
          <ColumnVisibilityToggle v-model="rechargesColumnVisibility" :columns="rechargesColumns" />
        </div>
        <Table class="min-w-full">
          <TableHeader>
            <TableRow>
              <TableHead v-if="rechargesColumnVisibility.data !== false">Data</TableHead>
              <TableHead v-if="rechargesColumnVisibility.descricao !== false">Descrição</TableHead>
              <TableHead v-if="rechargesColumnVisibility.servico !== false">Serviço</TableHead>
              <TableHead v-if="rechargesColumnVisibility.creditos !== false" class="text-right">Créditos</TableHead>
              <TableHead v-if="rechargesColumnVisibility.preco !== false" class="text-right">Preço</TableHead>
              <TableHead v-if="rechargesColumnVisibility.valor !== false" class="text-right">Valor</TableHead>
              <TableHead v-if="rechargesColumnVisibility.situacao !== false" class="text-right">Situação</TableHead>
              <TableHead v-if="rechargesColumnVisibility.notaFiscal !== false" class="text-right">Nota Fiscal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <template v-if="loading">
              <TableRow v-for="n in 5" :key="`loading-${n}`">
                <template v-for="col in rechargesColumns" :key="col.id">
                  <TableCell v-if="rechargesColumnVisibility[col.id] !== false">
                    <Skeleton class="h-4 w-full bg-gray-300" />
                  </TableCell>
                </template>
              </TableRow>
            </template>

            <template v-else>
              <TableRow v-if="recharges.length" class="font-bold">
                <TableCell v-if="rechargesColumnVisibility.data !== false"></TableCell>
                <TableCell v-if="rechargesColumnVisibility.descricao !== false"></TableCell>
                <TableCell v-if="rechargesColumnVisibility.servico !== false"></TableCell>
                <TableCell v-if="rechargesColumnVisibility.creditos !== false" class="text-right">{{
                  rechargesTotal.credits
                }}</TableCell>
                <TableCell v-if="rechargesColumnVisibility.preco !== false" class="text-right">{{
                  $toCurrency(rechargesTotal.price)
                }}</TableCell>
                <TableCell v-if="rechargesColumnVisibility.valor !== false" class="text-right">{{
                  $toCurrency(rechargesTotal.total)
                }}</TableCell>
                <TableCell v-if="rechargesColumnVisibility.situacao !== false" class="text-right"></TableCell>
                <TableCell v-if="rechargesColumnVisibility.notaFiscal !== false" class="text-right"></TableCell>
              </TableRow>
              <TableRow v-for="(recharge, index) in recharges" :key="index">
                <TableCell v-if="rechargesColumnVisibility.data !== false">{{
                  recharge.created_at
                    ? $moment(recharge.created_at).format(
                        "DD/MM/YYYY HH:mm:ss",
                      )
                    : ""
                }}</TableCell>
                <TableCell v-if="rechargesColumnVisibility.descricao !== false">{{ recharge.description }}</TableCell>
                <TableCell v-if="rechargesColumnVisibility.servico !== false">{{ recharge.service }}</TableCell>
                <TableCell v-if="rechargesColumnVisibility.creditos !== false" class="text-right">{{
                  recharge.credits
                }}</TableCell>
                <TableCell
                  v-if="rechargesColumnVisibility.preco !== false"
                  class="text-right"
                  :title="'R$ ' + recharge.total / recharge.credits"
                  >{{ $toCurrency(recharge.price) }}</TableCell
                >
                <TableCell v-if="rechargesColumnVisibility.valor !== false" class="text-right">{{
                  $toCurrency(recharge.total)
                }}</TableCell>
                <TableCell v-if="rechargesColumnVisibility.situacao !== false" class="text-right">
                  <span
                    class="text-green-600"
                    v-if="recharge.situation == 'APPROVED'"
                    >Confirmado</span
                  >
                  <span class="text-red-600" v-else>Pendente</span>
                </TableCell>
                <TableCell v-if="rechargesColumnVisibility.notaFiscal !== false" class="text-right">
                  <Button
                    v-if="recharge.invoice_url"
                    variant="outline"
                    @click="redirectToInvoiceUrl(recharge.invoice_url)"
                  >
                    <Download class="w-4 h-4" />
                  </Button>
                  <span v-else>-</span>
                </TableCell>
              </TableRow>
              <CustomTableEmpty v-if="!recharges.length" :colspan="visibleRechargesColumns.length" title="Nenhuma recarga encontrada" />
            </template>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  </div>
</template>

<script setup lang="ts">
import { ref, h, watch, computed } from "vue";
import { getLocalTimeZone, today } from "@internationalized/date";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { toast } from "vue-sonner";
import { createColumnHelper } from "@tanstack/vue-table";
import { useAuthStore } from "@/stores/auth";
import { useWorkspaceStore } from "@/stores/workspace";
import { useScreenContext } from "@/composables/useScreenContext";
import { Mail, MailCheck, MailPlus, Download, ArrowDown, ArrowUp, ArrowLeft, ArrowRight, ExternalLink, CirclePercent, Eye, MoreHorizontal, Loader2 as LucideSpinner, ChevronsUpDown } from 'lucide-vue-next'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import SmsFunnel from "@/services/smsFunnel";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import CustomDataTable from "@/components/custom/CustomDataTable.vue";
import CustomDatePicker from "@/components/custom/CustomDatePicker.vue";

import PeriodComponent from "@/components/google_analytics/PeriodComponent.vue";
import GlossaryTooltipComponent from "@/components/custom/GlossaryTooltipComponent.vue";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import ColumnVisibilityToggle from "@/components/custom/ColumnVisibilityToggle.vue";

const rechargesColumns = [
  { id: "data", label: "Data" },
  { id: "descricao", label: "Descrição" },
  { id: "servico", label: "Serviço" },
  { id: "creditos", label: "Créditos" },
  { id: "preco", label: "Preço" },
  { id: "valor", label: "Valor" },
  { id: "situacao", label: "Situação" },
  { id: "notaFiscal", label: "Nota Fiscal" },
];
const rechargesColumnVisibility = ref<Record<string, boolean>>({});
const visibleRechargesColumns = computed(() =>
  rechargesColumns.filter((c) => rechargesColumnVisibility.value[c.id] !== false)
);

const authStore = useAuthStore();

const hasMemberAccess = computed(() => {
  return authStore.user?.access_type === "member";
});

const hasPermission = (permissionName: string) =>
  Boolean(
    (authStore.user as any)?.roles?.some((role: any) =>
      role.permissions?.some(
        (permission: any) => permission.name === permissionName,
      ),
    ),
  );

const canViewSmsTemplates = computed(() =>
  hasPermission("view-sms-templates"),
);

const responsiveClass =
  "grid gap-4 min-[720px]:grid-cols-2 md:gap-8  lg:grid-cols-3 xl:grid-cols-3 mb-3";

const selectedRange = ref({ start: null, end: null });

const workspaceStore = useWorkspaceStore();

const loading = ref(true);
const loadingCampaigns = ref(false);
const loadingBroadcasts = ref(false);
const last = ref<any>({
  sms: { contracted: 0, sent: 0, available: 0 },
  whatsapp: { contracted: 0, sent: 0, available: 0 },
});
const daily = ref<any>([]);
const sms = ref<{ name: string; value: number[] }[]>([]);
const clicks = ref<{ name: string; value: number[] }[]>([]);
const recharges = ref([]);
const canViewRecharges = ref(false);
const campaigns = ref([]);
const broadcasts = ref([]);
const meta = ref<Record<string, string>>({});
const totals = ref<{ clicks_total: number; ctr_total: number }>({
  clicks_total: 0,
  ctr_total: 0,
});

const showSmsTemplateModal = ref(false);
const selectedSmsCampaign = ref<any>(null);
const currentSmsIndex = ref(0);
const loadingSmsTemplate = ref(false);
const currentTemplateItems = ref<any[]>([]);
const currentTemplateSource = ref<"campaigns" | "broadcasts" | null>(null);

const openSmsTemplate = (item: any, source: "campaigns" | "broadcasts") => {
  const items = source === "campaigns" ? campaigns.value : broadcasts.value;
  const index = items.findIndex((row) => row.id === item.id);

  currentTemplateSource.value = source;
  currentTemplateItems.value = items;

  if (index !== -1) {
    currentSmsIndex.value = index;
    selectedSmsCampaign.value = items[index];
  } else {
    currentSmsIndex.value = 0;
    selectedSmsCampaign.value = item;
  }

  showSmsTemplateModal.value = true;
};

const navigateSms = async (direction: "prev" | "next") => {
  if (loadingSmsTemplate.value) return;

  let newIndex = currentSmsIndex.value;

  if (direction === "prev" && currentSmsIndex.value > 0) {
    newIndex--;
  } else if (
    direction === "next" &&
    currentSmsIndex.value < currentTemplateItems.value.length - 1
  ) {
    newIndex++;
  } else {
    return;
  }

  currentSmsIndex.value = newIndex;
  selectedSmsCampaign.value = currentTemplateItems.value[newIndex];
};

const editTemplateModal = (selectedCampaign: any) => {
  if (!selectedCampaign?.reference) return;

  window.open(
    `https://app2.smsfunnel.com.br/#/campaigns/edit/${selectedCampaign.reference}`,
    "_blank",
  );
};

const campaignOrderId = ref();
const campaignOrder = ref(false);
const campaignPages = ref({
  current: 1,
  total: 0,
  last: 0,
});
const campaignPerPage = ref(10);
const totalCampaigns = ref();
const searchCampaignValues = ref<Record<string, string>>({});

const broadcastOrderId = ref();
const broadcastOrder = ref(false);
const broadcastPages = ref({
  current: 1,
  total: 0,
  last: 0,
});
const broadcastPerPage = ref(10);
const totalBroadcasts = ref();
const searchBroadcastValues = ref<Record<string, string>>({});

const localCampaignSearch = ref<Record<string, string>>({});
const localBroadcastSearch = ref<Record<string, string>>({});

const rechargesTotal = computed(() => {
  return recharges.value.reduce(
    (acc: any, recharge: any) => {
      acc.credits += Number(recharge.credits) || 0;
      acc.price += Number(recharge.price) || 0;
      acc.total += Number(recharge.total) || 0;
      return acc;
    },
    { credits: 0, price: 0, total: 0 },
  );
});

const campaignsStats = computed(() => {
  const totalStats = {
    message: "Total",
    blank: "",
    sms: 0,
    clicks: 0,
    ctr: "0.00",
  };

  campaigns.value.forEach((campaign: any) => {
    totalStats.sms += campaign.sms;
    totalStats.clicks += campaign.clicks;
  });

  totalStats.ctr =
    totalStats.sms > 0
      ? ((totalStats.clicks / totalStats.sms) * 100).toFixed(2)
      : "0.00";

  return totalStats;
});

const broadcastsStats = computed(() => {
  const totalStats = {
    message: "Total",
    blank: "",
    sms: 0,
    clicks: 0,
    ctr: "0.00",
  };

  broadcasts.value.forEach((broadcast: any) => {
    totalStats.sms += broadcast.sms;
    totalStats.clicks += broadcast.clicks;
  });

  totalStats.ctr =
    totalStats.sms > 0
      ? ((totalStats.clicks / totalStats.sms) * 100).toFixed(2)
      : "0.00";

  return totalStats;
});

const setSearchCampaigns = (values: Record<string, string>) => {
  localCampaignSearch.value = values;
};

const setSearchBroadcasts = (values: Record<string, string>) => {
  localBroadcastSearch.value = values;
};

const normalizeTableSearch = (values: Record<string, string>) => {
  const normalized: Record<string, string> = {};

  Object.entries(values).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;

    const match = key.match(/^search\[\d+\]\[([^\]]+)\]$/);
    if (match) {
      normalized[match[1]] = value;
      return;
    }

    normalized[key] = value;
  });

  return Object.keys(normalized).length > 0 ? [normalized] : [];
};

const applyCampaignFilter = async (page?: number) => {
  searchCampaignValues.value = { ...localCampaignSearch.value };
  campaignPages.value.current = page ?? 1;
  await loadData("campaigns");
};

const applyBroadcastFilter = async (page?: number) => {
  searchBroadcastValues.value = { ...localBroadcastSearch.value };
  broadcastPages.value.current = page ?? 1;
  await loadData("broadcasts");
};

const mapTableRows = (rows: any[] = []) =>
  rows.map((row: any) => ({
    ...row,
    ctr:
      row.sms && row.clicks
        ? ((row.clicks / row.sms) * 100).toFixed(2)
        : "0.00",
  }));

const loadData = async (
  section: "all" | "campaigns" | "broadcasts" = "all",
) => {
  const isFullLoad = section === "all";

  if (isFullLoad) {
    loading.value = true;
  } else if (section === "campaigns") {
    loadingCampaigns.value = true;
  } else {
    loadingBroadcasts.value = true;
  }

  if (!workspaceStore.activeGroupProject?.id) {
    toast.error("Erro", { description: "Selecione um grupo ou projeto antes de filtrar." });
    loading.value = false;
    loadingCampaigns.value = false;
    loadingBroadcasts.value = false;
    return;
  }

  try {
    const searchParams: Record<string, any> = {
      start_date: selectedRange.value.start?.toString(),
      end_date: selectedRange.value.end?.toString(),
      filter_id: workspaceStore.activeGroupProject.id,
      section,
    };

    if (section === "all" || section === "campaigns") {
      searchParams.campaign_page = campaignPages.value.current;
      searchParams.campaign_per_page = campaignPerPage.value;
      searchParams.campaign_order_by = campaignOrderId.value;
      searchParams.campaign_type_order = campaignOrder.value ? "asc" : "desc";
      searchParams.campaign_search = normalizeTableSearch(
        searchCampaignValues.value,
      );
    }

    if (section === "all" || section === "broadcasts") {
      searchParams.broadcast_page = broadcastPages.value.current;
      searchParams.broadcast_per_page = broadcastPerPage.value;
      searchParams.broadcast_order_by = broadcastOrderId.value;
      searchParams.broadcast_type_order = broadcastOrder.value
        ? "asc"
        : "desc";
      searchParams.broadcast_search = normalizeTableSearch(
        searchBroadcastValues.value,
      );
    }

    const { data } = await SmsFunnel.index(searchParams);

    if (data.permissions) {
      canViewRecharges.value = Boolean(data.permissions.view_recharges);
    }

    if (isFullLoad) {
      last.value = data.last;
      daily.value = data.daily;
      sms.value = [{ name: "Total SMS Enviado", value: data.daily.sms }];
      clicks.value = [{ name: "Total Cliques", value: data.daily.clicks }];
      recharges.value = canViewRecharges.value ? data.recharges ?? [] : [];
      meta.value = data.meta || {};
      totals.value = data.totals ?? {
        clicks_total: 0,
        ctr_total: 0,
      };
    }

    if (data.campaigns) {
      campaigns.value = mapTableRows(data.campaigns.data);
      totalCampaigns.value = data.campaigns.total;
      campaignPages.value = {
        current: data.campaigns.pagination.current_page,
        total: data.campaigns.pagination.total,
        last: data.campaigns.pagination.last_page,
      };
    }

    if (data.broadcasts) {
      broadcasts.value = mapTableRows(data.broadcasts.data);
      totalBroadcasts.value = data.broadcasts.total;
      broadcastPages.value = {
        current: data.broadcasts.pagination.current_page,
        total: data.broadcasts.pagination.total,
        last: data.broadcasts.pagination.last_page,
      };
    }
  } catch (error) {
    toast.error("Erro ao carregar dados", { description: "Não foi possível aplicar o filtro selecionado." });
  }

  if (isFullLoad) {
    loading.value = false;
  } else if (section === "campaigns") {
    loadingCampaigns.value = false;
  } else {
    loadingBroadcasts.value = false;
  }
};

function createHeaderButton(
  label: string,
  columnKey: string,
  type = "campaigns",
) {
  return h(
    Button,
    {
      variant:
        (type === "campaigns"
          ? campaignOrderId.value
          : broadcastOrderId.value) === columnKey
          ? "default"
          : "ghost",
      onClick: async () => {
        if (type === "campaigns") {
          campaignOrderId.value = columnKey;
          campaignOrder.value = !campaignOrder.value;
          campaignPages.value.current = 1;
          await loadData("campaigns");
          return;
        }

        broadcastOrderId.value = columnKey;
        broadcastOrder.value = !broadcastOrder.value;
        broadcastPages.value.current = 1;
        await loadData("broadcasts");
      },
      class: "h-fit text-pretty my-1 w-full justify-end",
    },
    () => [
      h("div", { class: "flex items-center justify-end w-full" }, [
        label,
        h(
          (type === "campaigns"
            ? campaignOrderId.value
            : broadcastOrderId.value) === columnKey
            ? (
                type === "campaigns"
                  ? campaignOrder.value
                  : broadcastOrder.value
              )
              ? ArrowDown
              : ArrowUp
            : ChevronsUpDown,
          { class: "ml-2" },
        ),
      ]),
    ],
  );
}

const formatPercentage = (value: any): string => {
  const numValue = typeof value === "number" ? value : parseFloat(value || 0);
  return `${(numValue || 0).toFixed(2)}%`;
};

const formatNumber = (value: number): string => {
  return new Intl.NumberFormat("pt-BR").format(value);
};

const formatters = {
  sms: formatNumber,
  clicks: formatNumber,
};

const columnHelper = createColumnHelper<any>();

const createActionsColumn = (source: "campaigns" | "broadcasts") =>
  columnHelper.accessor("id", {
    header: () => "Ações",
    cell: ({ row }) => {
      const item = row.original;

      return h(DropdownMenu, {}, [
        h(
          DropdownMenuTrigger,
          { asChild: true },
          h(Button, { size: "icon", variant: "ghost" }, [
            h(MoreHorizontal, { class: "h-4 w-4" }),
            h("span", { class: "sr-only" }, () => "Ações"),
          ]),
        ),
        h(DropdownMenuContent, { align: "end" }, [
          h(DropdownMenuLabel, {}, () => "Ações"),
          h(DropdownMenuSeparator, {}),
          h(
            DropdownMenuItem,
            {
              onClick: () => {
                openSmsTemplate(item, source);
              },
            },
            ["Ver Template"],
          ),
        ]),
      ]);
    },
  });

const actionsCampaignColumn = createActionsColumn("campaigns");
const actionsBroadcastColumn = createActionsColumn("broadcasts");

const baseCampaignColumns = [
  columnHelper.accessor("name", {
    header: () => "Nome da Campanha",
    cell: ({ row }) => h("div", { class: "capitalize" }, row.getValue("name")),
  }),
  columnHelper.accessor("sms", {
    header: () => createHeaderButton("Envios SMS", "sms", "campaigns"),
    footer: "sum",
    cell: ({ row }) =>
      h("div", { class: "text-right" }, formatNumber(row.getValue("sms") || 0)),
  }),
];

const clicksCampaignColumn = columnHelper.accessor("clicks", {
  header: () => createHeaderButton("Total de Cliques", "clicks", "campaigns"),
  footer: "sum",
  cell: ({ row }) =>
    h(
      "div",
      { class: "text-right" },
      formatNumber(row.getValue("clicks") || 0),
    ),
});

const ctrCampaignColumn = columnHelper.accessor("ctr", {
  header: () => createHeaderButton("CTR", "ctr", "campaigns"),
  footer: () => "avg",
  format: "percentage",
  cell: ({ row }) =>
    h(
      "div",
      { class: "text-right" },
      formatPercentage(row.getValue("ctr") || 0),
    ),
});

const filteredCampaignColumns = computed(() => {
  const cols = [...baseCampaignColumns];
  if (hasMemberAccess.value) {
    cols.push(clicksCampaignColumn, ctrCampaignColumn);
  }
  if (canViewSmsTemplates.value) {
    cols.push(actionsCampaignColumn);
  }
  return cols;
});

const baseBroadcastColumns = [
  columnHelper.accessor("name", {
    header: () => "Nome do Broadcast",
    cell: ({ row }) => h("div", { class: "capitalize" }, row.getValue("name")),
  }),
  columnHelper.accessor("sms", {
    header: () => createHeaderButton("Envios SMS", "sms", "broadcasts"),
    footer: "sum",
    cell: ({ row }) =>
      h("div", { class: "text-right" }, formatNumber(row.getValue("sms") || 0)),
  }),
];

const clicksBroadcastColumn = columnHelper.accessor("clicks", {
  header: () => createHeaderButton("Total de Cliques", "clicks", "broadcasts"),
  footer: "sum",
  cell: ({ row }) =>
    h(
      "div",
      { class: "text-right" },
      formatNumber(row.getValue("clicks") || 0),
    ),
});

const ctrBroadcastColumn = columnHelper.accessor("ctr", {
  header: () => createHeaderButton("CTR", "ctr", "broadcasts"),
  footer: () => "avg",
  format: "percentage",
  cell: ({ row }) =>
    h(
      "div",
      { class: "text-right" },
      formatPercentage(row.getValue("ctr") || 0),
    ),
});

const filteredBroadcastColumns = computed(() => {
  const cols = [...baseBroadcastColumns];
  if (hasMemberAccess.value) {
    cols.push(clicksBroadcastColumn, ctrBroadcastColumn);
  }
  if (canViewSmsTemplates.value) {
    cols.push(actionsBroadcastColumn);
  }
  return cols;
});

watch(campaignPerPage, () => {
  campaignPages.value.current = 1;
  loadData("campaigns");
});

watch(broadcastPerPage, () => {
  broadcastPages.value.current = 1;
  loadData("broadcasts");
});

watch(selectedRange, () => {
  campaignPages.value.current = 1;
  broadcastPages.value.current = 1;
  loadData("all");
});

useScreenContext(
  "Tela de funil de SMS - Gerencia campanhas e broadcasts de SMS",
  () => ({
    "filter_id": workspaceStore.activeGroupProject?.id ?? "",
    "start_date": selectedRange.value.start?.toString(),
    "end_date": selectedRange.value.end?.toString(),
    "campaign_page": campaignPages.value.current,
    "campaign_last_page": campaignPages.value.last,
    "campaign_per_page": campaignPerPage.value,
    "campaign_order_by": campaignOrderId.value || "",
    "campaign_type_order": campaignOrder.value ? "asc" : "desc",
    "campaign_total": totalCampaigns.value ?? 0,
    "broadcast_page": broadcastPages.value.current,
    "broadcast_last_page": broadcastPages.value.last,
    "broadcast_per_page": broadcastPerPage.value,
    "broadcast_order_by": broadcastOrderId.value || "",
    "broadcast_type_order": broadcastOrder.value ? "asc" : "desc",
    "broadcast_total": totalBroadcasts.value ?? 0,
    "campaign_sms_total": campaignsStats.value.sms,
    "campaign_clicks_total": campaignsStats.value.clicks,
    "campaign_ctr": campaignsStats.value.ctr,
    "broadcast_sms_total": broadcastsStats.value.sms,
    "broadcast_clicks_total": broadcastsStats.value.clicks,
    "broadcast_ctr": broadcastsStats.value.ctr,
    "clicks_total": totals.value.clicks_total,
    "ctr_total": totals.value.ctr_total,
    "campaign_search": JSON.stringify(searchCampaignValues.value),
    "broadcast_search": JSON.stringify(searchBroadcastValues.value),
  }),
  "/v1/sms-funnel"
);
</script>
