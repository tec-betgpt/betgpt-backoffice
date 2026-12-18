<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Monitoramento</h2>
        <p class="text-muted-foreground">
          Monitoramento operacional de cliques, fila, redirects e links degradados.
        </p>
      </div>

      <div class="flex items-center gap-2">
        <Badge v-if="lastUpdatedAt" variant="outline">
          Atualizado {{ formatDateTime(lastUpdatedAt) }}
        </Badge>
        <Button variant="outline" size="sm" :disabled="isFetching" @click="fetchMonitor(true)">
          <RefreshCw :class="['mr-2 h-4 w-4', isFetching ? 'animate-spin' : '']" />
          Atualizar
        </Button>
      </div>
    </div>

    <Alert v-if="hasFetchError" variant="destructive">
      <AlertTriangle class="h-4 w-4" />
      <AlertTitle>Falha ao carregar monitoramento</AlertTitle>
      <AlertDescription class="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <span>{{ errorMessage }}</span>
        <Button variant="outline" size="sm" :disabled="isFetching" @click="fetchMonitor(true)">
          Tentar novamente
        </Button>
      </AlertDescription>
    </Alert>

    <Alert v-if="monitor && monitor.redirect_errors['5xx'] > 0" variant="destructive">
      <AlertTriangle class="h-4 w-4" />
      <AlertTitle>Degradacao em redirects</AlertTitle>
      <AlertDescription>
        Foram registrados {{ formatInteger(monitor.redirect_errors["5xx"]) }} erros 5xx nas ultimas 24h.
      </AlertDescription>
    </Alert>

    <Alert v-if="monitor && !hasExpectedChartHours">
      <AlertTriangle class="h-4 w-4" />
      <AlertTitle>Serie temporal incompleta</AlertTitle>
      <AlertDescription>
        O endpoint retornou {{ formatInteger(chartHourCount) }} horas. O esperado e 24 horas.
      </AlertDescription>
    </Alert>

    <div class="grid gap-4 xl:grid-cols-3">
      <Card>
        <CardHeader class="pb-2">
          <CardTitle>Cliques por dia — últimos 30 dias</CardTitle>
          <p class="text-sm text-muted-foreground">Total diário de cliques no período.</p>
        </CardHeader>
        <CardContent>
          <apexchart
            v-if="dailyChartSeries[0]?.data?.length"
            type="bar"
            height="220"
            :options="dailyChartOptions"
            :series="dailyChartSeries"
          />
          <div v-else class="flex h-[220px] items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
            Sem dados no período
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="pb-2">
          <CardTitle>Acumulado semanal — últimas 8 semanas</CardTitle>
          <p class="text-sm text-muted-foreground">
            Cliques por semana (domingo a sábado) e acumulado das últimas 8 semanas. Clique em uma semana para ver os dias.
          </p>
        </CardHeader>
        <CardContent>
          <apexchart
            v-if="history"
            type="line"
            height="220"
            :options="weeklyChartOptions"
            :series="weeklyChartSeries"
          />
          <div v-else class="flex h-[220px] items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
            Sem dados no período
          </div>

          <div v-if="selectedWeek" class="mt-4 space-y-2 border-t pt-3">
            <div class="flex items-start justify-between gap-2">
              <div>
                <p class="text-xs font-medium">
                  Dias da semana — {{ formatShortDate(selectedWeek.startDate) }} a {{ formatShortDate(selectedWeek.endDate) }}
                </p>
                <p class="text-xs text-muted-foreground">
                  Cliques por dia e acumulado da semana.
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                class="h-7 px-2 text-xs"
                @click="selectedWeekStart = null"
              >
                Fechar
              </Button>
            </div>
            <apexchart
              type="line"
              height="180"
              :options="selectedWeekChartOptions"
              :series="selectedWeekChartSeries"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="pb-2">
          <CardTitle>Acumulado mensal</CardTitle>
          <p class="text-sm text-muted-foreground">
            Total por mês e acumulado desde o início do projeto.
          </p>
        </CardHeader>
        <CardContent>
          <apexchart
            v-if="monthlyChartSeries[0]?.data?.length"
            type="line"
            height="220"
            :options="monthlyChartOptions"
            :series="monthlyChartSeries"
          />
          <div v-else class="flex h-[220px] items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground">
            Sem dados no período
          </div>
        </CardContent>
      </Card>
    </div>

    <template v-if="isInitialLoading">
      <div class="grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-8">
        <Skeleton v-for="item in 8" :key="item" class="h-20 w-full" />
      </div>
      <Skeleton class="h-[420px] w-full" />
      <Skeleton class="h-[320px] w-full" />
    </template>

    <template v-else-if="monitor">
      <div class="compact-grid grid grid-cols-2 gap-3 md:grid-cols-4 2xl:grid-cols-8">
        <Card>
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-sm font-medium">Total de Cliques</CardTitle>
            <MousePointerClick class="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">{{ formatNullableInteger(totalClicks) }}</div>
            <p class="text-xs text-muted-foreground">
              {{ totalClicks === null ? "Aguardando dados da API" : "Histórico completo" }}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-sm font-medium">Cliques 24h</CardTitle>
            <Clock3 class="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">{{ formatInteger(clicks24h) }}</div>
            <p class="text-xs text-muted-foreground">Últimas 24 horas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-sm font-medium">Cliques 1h</CardTitle>
            <Clock3 class="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">{{ formatInteger(clicks1h) }}</div>
            <p class="text-xs text-muted-foreground">Última hora</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-sm font-medium">Último clique</CardTitle>
            <MousePointerClick class="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <template v-if="lastClick">
              <div class="truncate text-2xl font-bold" :title="lastClick.code">{{ lastClick.code }}</div>
              <p class="text-xs text-muted-foreground">{{ formatDateTime(lastClick.lastClickAt) }}</p>
            </template>
            <template v-else>
              <div class="text-2xl font-bold">—</div>
              <p class="text-xs text-muted-foreground">Nenhum clique nas últimas 24h</p>
            </template>
          </CardContent>
        </Card>

        <Card>
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-sm font-medium">Cliques em 5 min</CardTitle>
            <MousePointerClick class="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">{{ formatInteger(monitor.clicks_last_5min) }}</div>
            <p class="text-xs text-muted-foreground">Janela movel mais recente</p>
          </CardContent>
        </Card>

        <Card :class="queuePendingCritical ? 'border-destructive bg-destructive/5' : ''">
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-sm font-medium">Fila pendente</CardTitle>
            <ListChecks class="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div :class="['text-2xl font-bold', queuePendingCritical ? 'text-destructive' : '']">
              {{ formatInteger(monitor.queue_pending) }}
            </div>
            <p class="text-xs text-muted-foreground">Itens aguardando processamento</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-sm font-medium">Delay medio</CardTitle>
            <Clock3 class="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">{{ formatMilliseconds(monitor.avg_processing_delay_ms) }}</div>
            <p class="text-xs text-muted-foreground">Processamento da fila</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle class="text-sm font-medium">Amostras de redirect</CardTitle>
            <Gauge class="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div class="text-2xl font-bold">{{ formatInteger(monitor.redirect_latency.sample_size) }}</div>
            <p class="text-xs text-muted-foreground">Base dos percentis atuais</p>
          </CardContent>
        </Card>
      </div>

      <div class="grid gap-4 lg:grid-cols-5">
        <Card class="lg:col-span-3">
          <CardHeader>
            <CardTitle>Latencia de redirect</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="grid gap-4 md:grid-cols-3">
              <div v-for="item in latencyItems" :key="item.label" class="rounded-md border p-4">
                <p class="text-sm text-muted-foreground">{{ item.label }}</p>
                <p class="mt-2 text-2xl font-bold">{{ item.value }}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card class="lg:col-span-2">
          <CardHeader>
            <CardTitle>Erros de redirect</CardTitle>
          </CardHeader>
          <CardContent>
            <div class="grid gap-4 sm:grid-cols-2">
              <div class="rounded-md border p-4">
                <p class="text-sm text-muted-foreground">4xx nas ultimas 24h</p>
                <p class="mt-2 text-2xl font-bold">{{ formatInteger(monitor.redirect_errors["4xx"]) }}</p>
              </div>
              <div class="rounded-md border p-4">
                <p class="text-sm text-muted-foreground">5xx nas ultimas 24h</p>
                <p :class="['mt-2 text-2xl font-bold', monitor.redirect_errors['5xx'] > 0 ? 'text-destructive' : '']">
                  {{ formatInteger(monitor.redirect_errors["5xx"]) }}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Cliques por hora nas ultimas 24h</CardTitle>
            <p class="text-sm text-muted-foreground">
              {{ formatInteger(chartHourCount) }} horas retornadas · cliques empilhados por link
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <Popover v-model:open="isLinkFilterOpen">
              <PopoverTrigger as-child>
                <Button variant="outline" size="sm">
                  <Filter class="mr-2 h-4 w-4" />
                  Links ({{ selectedLinkIds.length }}/{{ chartLinks.length }})
                  <ChevronDown class="ml-2 h-3 w-3" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" class="w-[300px] p-3">
                <Input v-model="linkSearch" placeholder="Buscar link..." class="mb-2" />
                <div class="flex items-center justify-between pb-2">
                  <Button variant="ghost" size="sm" @click="selectAllLinks">Todos</Button>
                  <Button variant="ghost" size="sm" @click="clearLinkSelection">Nenhum</Button>
                </div>
                <div class="max-h-[240px] space-y-1 overflow-y-auto">
                  <button
                    v-for="link in filteredChartLinks"
                    :key="link.id"
                    type="button"
                    class="flex w-full items-center rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
                    @click="toggleLink(link.id)"
                  >
                    <Check
                      :class="[
                        'mr-2 h-4 w-4 shrink-0',
                        isLinkSelected(link.id) ? 'opacity-100' : 'opacity-0',
                      ]"
                    />
                    <span class="truncate">{{ link.name }}</span>
                    <span class="ml-auto text-xs text-muted-foreground">{{ formatInteger(link.total) }}</span>
                  </button>
                  <p v-if="filteredChartLinks.length === 0" class="py-4 text-center text-sm text-muted-foreground">
                    Nenhum link encontrado.
                  </p>
                </div>
              </PopoverContent>
            </Popover>
            <Badge variant="outline">24 horas</Badge>
            <Badge v-if="!hasExpectedChartHours" variant="destructive">Esperado: 24</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <apexchart
            v-if="hasChartData"
            type="area"
            height="360"
            :options="chartOptions"
            :series="chartSeries"
          />
          <div
            v-else
            class="flex h-[360px] items-center justify-center rounded-md border border-dashed text-sm text-muted-foreground"
          >
            {{ selectedLinkIds.length === 0 ? "Selecione pelo menos um link" : "Sem dados no periodo" }}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Links e últimos cliques</CardTitle>
            <p class="text-sm text-muted-foreground">
              Ordenado pelo clique mais recente.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <Badge variant="outline">{{ formatInteger(lastClicksPages.total) }} links</Badge>
            <ColumnVisibilityToggle
              v-model="lastClicksColumnVisibility"
              :columns="lastClicksColumns"
              table="link-last-clicks"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead v-if="lastClicksColumnVisibility.status !== false">Status</TableHead>
                  <TableHead v-if="lastClicksColumnVisibility.codigo !== false">Código</TableHead>
                  <TableHead v-if="lastClicksColumnVisibility.total !== false" class="text-right">Total de Cliques</TableHead>
                  <TableHead v-if="lastClicksColumnVisibility.cliques24h !== false" class="text-right">Cliques 24h</TableHead>
                  <TableHead v-if="lastClicksColumnVisibility.ultimoClique !== false">Último clique</TableHead>
                  <TableHead v-if="lastClicksColumnVisibility.encurtador !== false">Encurtador</TableHead>
                  <TableHead v-if="lastClicksColumnVisibility.destino !== false">Destino</TableHead>
                  <TableHead v-if="lastClicksColumnVisibility.tracking !== false">Trackeamento</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="link in lastClicksLinks" :key="link.id">
                  <TableCell v-if="lastClicksColumnVisibility.status !== false">
                    <LinkStatusIndicator :status="link.status" />
                  </TableCell>
                  <TableCell v-if="lastClicksColumnVisibility.codigo !== false">
                    <button
                      type="button"
                      class="font-medium hover:underline"
                      title="Abrir detalhes do link"
                      @click="openLinkDetails(link.id)"
                    >
                      {{ link.code }}
                    </button>
                  </TableCell>
                  <TableCell v-if="lastClicksColumnVisibility.total !== false" class="text-right font-medium">
                    {{ formatClickCount(getLinkClickMetrics(link).total) }}
                  </TableCell>
                  <TableCell v-if="lastClicksColumnVisibility.cliques24h !== false" class="text-right font-medium">
                    {{ formatClickCount(getLinkClickMetrics(link).last24h) }}
                  </TableCell>
                  <TableCell v-if="lastClicksColumnVisibility.ultimoClique !== false" class="whitespace-nowrap text-sm">
                    {{ formatDateTime(link.last_click_at) }}
                  </TableCell>
                  <TableCell v-if="lastClicksColumnVisibility.encurtador !== false" class="max-w-[280px]">
                    <CopyableCell :value="link.short_url" label="Encurtador" class="max-w-[280px]">
                      <span class="truncate">{{ link.short_url || "—" }}</span>
                    </CopyableCell>
                  </TableCell>
                  <TableCell v-if="lastClicksColumnVisibility.destino !== false" class="max-w-[280px]">
                    <CopyableCell :value="getDestinationUrl(link)" label="Destino" class="max-w-[280px]">
                      <span class="truncate">{{ getDestinationUrl(link) }}</span>
                    </CopyableCell>
                  </TableCell>
                  <TableCell v-if="lastClicksColumnVisibility.tracking !== false">
                    <LinkTrackingBadge :tracking="link.tracking" />
                  </TableCell>
                </TableRow>
                <CustomTableEmpty v-if="!isLoadingLastClicks && lastClicksLinks.length === 0" :colspan="visibleLastClicksColumns.length" title="Nenhum link com cliques encontrado" />
                <TableRow v-if="isLoadingLastClicks && lastClicksLinks.length === 0">
                  <TableCell :colspan="visibleLastClicksColumns.length" class="py-8 text-center text-muted-foreground">
                    Carregando links...
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          <CustomPagination
            class="mt-4"
            :select-page="fetchLastClicks"
            :pages="lastClicksPages"
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Cliques canonicos por campanha</CardTitle>
            <p class="text-sm text-muted-foreground">
              {{ formatInteger(monitor.canonical_clicks.total) }} cliques desde
              {{ formatNullableDateTime(monitor.canonical_clicks.since) }}
            </p>
          </div>
          <div class="flex items-center gap-2">
            <Badge variant="outline">{{ formatInteger(monitor.canonical_clicks.by_campaign.length) }} campanhas</Badge>
            <ColumnVisibilityToggle v-model="campaignsColumnVisibility" :columns="campaignsColumns" table="campaigns" />
          </div>
        </CardHeader>
        <CardContent>
          <div class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead v-if="campaignsColumnVisibility.campanha !== false">Campanha</TableHead>
                  <TableHead v-if="campaignsColumnVisibility.link !== false">Link</TableHead>
                  <TableHead v-if="campaignsColumnVisibility.cliques !== false" class="text-right">Cliques</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="item in monitor.canonical_clicks.by_campaign" :key="`${item.campaign_id}-${item.link_id}`">
                  <TableCell v-if="campaignsColumnVisibility.campanha !== false" class="font-mono text-xs">{{ shortUuid(item.campaign_id) }}</TableCell>
                  <TableCell v-if="campaignsColumnVisibility.link !== false">#{{ item.link_id }}</TableCell>
                  <TableCell v-if="campaignsColumnVisibility.cliques !== false" class="text-right font-medium">{{ formatInteger(item.clicks) }}</TableCell>
                </TableRow>
                <CustomTableEmpty v-if="monitor.canonical_clicks.by_campaign.length === 0" :colspan="visibleCampaignsColumns.length" title="Nenhum clique canônico registrado" />
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader class="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle>Links com falha</CardTitle>
            <p class="text-sm text-muted-foreground">
              Destinos que retornaram timeout, erro ou indisponibilidade.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <Badge :variant="monitor.unhealthy_links.length > 0 ? 'destructive' : 'outline'">
              {{ formatInteger(monitor.unhealthy_links.length) }} links
            </Badge>
            <ColumnVisibilityToggle v-model="unhealthyColumnVisibility" :columns="unhealthyColumns" table="unhealthy" />
          </div>
        </CardHeader>
        <CardContent>
          <div class="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead v-if="unhealthyColumnVisibility.link !== false">Link</TableHead>
                  <TableHead v-if="unhealthyColumnVisibility.destino !== false">Destino</TableHead>
                  <TableHead v-if="unhealthyColumnVisibility.url !== false">URL</TableHead>
                  <TableHead v-if="unhealthyColumnVisibility.status !== false">Status</TableHead>
                  <TableHead v-if="unhealthyColumnVisibility.http !== false">HTTP</TableHead>
                  <TableHead v-if="unhealthyColumnVisibility.tempo !== false">Tempo</TableHead>
                  <TableHead v-if="unhealthyColumnVisibility.erro !== false">Erro</TableHead>
                  <TableHead v-if="unhealthyColumnVisibility.checadoEm !== false" class="text-right">Checado em</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="link in monitor.unhealthy_links" :key="`${link.link_id}-${link.link_destination_id}`">
                  <TableCell v-if="unhealthyColumnVisibility.link !== false" class="font-medium">#{{ link.link_id }}</TableCell>
                  <TableCell v-if="unhealthyColumnVisibility.destino !== false">#{{ link.link_destination_id }}</TableCell>
                  <TableCell v-if="unhealthyColumnVisibility.url !== false" class="max-w-[320px] truncate" :title="link.url">
                    {{ link.url }}
                  </TableCell>
                  <TableCell v-if="unhealthyColumnVisibility.status !== false">
                    <Badge :variant="isCriticalLinkStatus(link.status) ? 'destructive' : 'outline'">
                      {{ link.status || "—" }}
                    </Badge>
                  </TableCell>
                  <TableCell v-if="unhealthyColumnVisibility.http !== false">{{ link.http_status ?? "—" }}</TableCell>
                  <TableCell v-if="unhealthyColumnVisibility.tempo !== false">{{ formatMilliseconds(link.response_time_ms) }}</TableCell>
                  <TableCell v-if="unhealthyColumnVisibility.erro !== false" class="max-w-[260px] truncate" :title="link.error_message || ''">
                    {{ link.error_message || "—" }}
                  </TableCell>
                  <TableCell v-if="unhealthyColumnVisibility.checadoEm !== false" class="text-right text-nowrap">
                    {{ formatNullableDateTime(link.checked_at) }}
                  </TableCell>
                </TableRow>
                <CustomTableEmpty v-if="monitor.unhealthy_links.length === 0" :colspan="visibleUnhealthyColumns.length" title="Nenhum link degradado encontrado" />
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </template>

    <Card v-else>
      <CardContent class="flex min-h-[240px] flex-col items-center justify-center gap-3 text-center">
        <AlertTriangle class="h-8 w-8 text-muted-foreground" />
        <div>
          <p class="font-medium">Sem snapshot valido</p>
          <p class="text-sm text-muted-foreground">Nao foi possivel carregar o monitoramento.</p>
        </div>
        <Button :disabled="isFetching" @click="fetchMonitor(true)">Tentar novamente</Button>
      </CardContent>
    </Card>

    <LinkDetailsSheet
      v-model:open="isLinkDetailsOpen"
      :link-id="selectedLinkId"
      :refresh-list="fetchLastClicks"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useDark } from "@vueuse/core";
import type { ApexOptions } from "apexcharts";
import VueApexCharts from "vue3-apexcharts";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Clock3,
  Filter,
  Gauge,
  ListChecks,
  MousePointerClick,
  RefreshCw,
} from "lucide-vue-next";
import LinkEngineService from "@/services/linkEngine";
import type {
  LinkEngineMonitorHistoryResponse,
  LinkEngineMonitorResponse,
} from "@/services/linkEngine";
import linksService from "@/services/links";
import type { LinkListItem } from "@/contracts/link";
import { useWorkspaceStore } from "@/stores/workspace";
import { useScreenContext } from "@/composables/useScreenContext";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import ColumnVisibilityToggle from "@/components/custom/ColumnVisibilityToggle.vue";
import CopyableCell from "@/components/custom/CopyableCell.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import LinkDetailsSheet from "@/components/links/LinkDetailsSheet.vue";
import LinkStatusIndicator from "@/components/links/LinkStatusIndicator.vue";
import LinkTrackingBadge from "@/components/links/LinkTrackingBadge.vue";
import { formatClickCount, getLinkClickMetrics } from "@/components/links/linkClicks";
import { getDestinationUrl } from "@/components/links/linkForm";
import {
  WEEKLY_CHART_DAYS,
  buildWeekDailyClicks,
  buildWeeklyCumulativeClicks,
} from "@/components/link-engine/historyChart";
import {
  ALL_CLICKS_SERIES_NAME,
  buildHourlyClicksByLinkSeries,
  getChartLinks,
  getLinkLastClicks,
  getTooltipRows,
  getVisibleClicksMax,
  sortClickMinutePoints,
  sumClicksSince,
} from "@/components/link-engine/clicksChart";

const apexchart = VueApexCharts;
const workspaceStore = useWorkspaceStore();
const isDark = useDark();

const POLLING_INTERVAL_MS = 30_000;
const EXPECTED_HOURS = 24;
const HOUR_MS = 60 * 60 * 1000;

const monitor = ref<LinkEngineMonitorResponse | null>(null);
const history = ref<LinkEngineMonitorHistoryResponse | null>(null);
const isFetching = ref(false);

const lastClicksLinks = ref<LinkListItem[]>([]);
const isLoadingLastClicks = ref(false);
const lastClicksPages = ref({ current: 1, total: 0, last: 0 });
const selectedLinkId = ref<number | null>(null);
const isLinkDetailsOpen = ref(false);

const campaignsColumns = [
  { id: "campanha", label: "Campanha" },
  { id: "link", label: "Link" },
  { id: "cliques", label: "Cliques" },
];
const campaignsColumnVisibility = ref<Record<string, boolean>>({});
const visibleCampaignsColumns = computed(() =>
  campaignsColumns.filter((c) => campaignsColumnVisibility.value[c.id] !== false),
);

const unhealthyColumns = [
  { id: "link", label: "Link" },
  { id: "destino", label: "Destino" },
  { id: "url", label: "URL" },
  { id: "status", label: "Status" },
  { id: "http", label: "HTTP" },
  { id: "tempo", label: "Tempo" },
  { id: "erro", label: "Erro" },
  { id: "checadoEm", label: "Checado em" },
];
const unhealthyColumnVisibility = ref<Record<string, boolean>>({});
const visibleUnhealthyColumns = computed(() =>
  unhealthyColumns.filter((c) => unhealthyColumnVisibility.value[c.id] !== false),
);

const lastClicksColumns = [
  { id: "status", label: "Status" },
  { id: "codigo", label: "Código" },
  { id: "total", label: "Total de Cliques" },
  { id: "cliques24h", label: "Cliques 24h" },
  { id: "ultimoClique", label: "Último clique" },
  { id: "encurtador", label: "Encurtador" },
  { id: "destino", label: "Destino" },
  { id: "tracking", label: "Trackeamento" },
];
const lastClicksColumnVisibility = ref<Record<string, boolean>>({});
const visibleLastClicksColumns = computed(() =>
  lastClicksColumns.filter((c) => lastClicksColumnVisibility.value[c.id] !== false),
);
const hasFetchError = ref(false);
const errorMessage = ref("");
const lastUpdatedAt = ref<Date | null>(null);
const pollingId = ref<number | null>(null);

const integerFormatter = new Intl.NumberFormat("pt-BR");

const isInitialLoading = computed(() => isFetching.value && !monitor.value);
const queuePendingCritical = computed(() => (monitor.value?.queue_pending ?? 0) > 1000);
const totalClicks = computed(() => monitor.value?.total_clicks ?? null);
const clicks24h = computed(() =>
  monitor.value?.clicks_last_24h ??
  chartPoints.value.reduce((sum, point) => sum + (Number(point.clicks) || 0), 0),
);
const clicks1h = computed(
  () => monitor.value?.clicks_last_1h ?? sumClicksSince(chartPoints.value, Date.now() - HOUR_MS),
);

const latencyItems = computed(() => {
  const latency = monitor.value?.redirect_latency;
  const noSamples = !latency || latency.sample_size === 0;

  return [
    { label: "p50", value: noSamples ? "Sem dados" : formatMilliseconds(latency.p50_ms) },
    { label: "p95", value: noSamples ? "Sem dados" : formatMilliseconds(latency.p95_ms) },
    { label: "p99", value: noSamples ? "Sem dados" : formatMilliseconds(latency.p99_ms) },
  ];
});

const chartPoints = computed(() =>
  sortClickMinutePoints(monitor.value?.clicks_per_minute_24h ?? []),
);
const chartLinks = computed(() => getChartLinks(chartPoints.value));
const selectedLinkIds = ref<number[]>([]);
const knownLinkIds = ref<Set<number>>(new Set());
const isLinkFilterOpen = ref(false);
const linkSearch = ref("");
const legendSelected = ref<Record<string, boolean>>({});

const filteredChartLinks = computed(() => {
  const query = linkSearch.value.trim().toLowerCase();
  if (!query) return chartLinks.value;
  return chartLinks.value.filter(
    (link) =>
      link.name.toLowerCase().includes(query) ||
      link.shortUrl.toLowerCase().includes(query),
  );
});

const chartSeries = computed(() =>
  buildHourlyClicksByLinkSeries(chartPoints.value, {
    selectedLinkIds: new Set(selectedLinkIds.value),
  }),
);
const chartHourCount = computed(() => {
  if (chartSeries.value.length > 0) {
    return chartSeries.value[0]?.data.length ?? 0;
  }

  return buildHourlyClicksByLinkSeries(chartPoints.value)[0]?.data.length ?? 0;
});
const hasExpectedChartHours = computed(
  () => chartPoints.value.length === 0 || chartHourCount.value === EXPECTED_HOURS,
);
const lastClicks = computed(() => getLinkLastClicks(chartPoints.value));
const lastClick = computed(() => {
  const first = lastClicksLinks.value[0];
  if (first?.last_click_at) {
    return { code: first.code, lastClickAt: first.last_click_at };
  }

  return lastClicks.value.lastClick;
});

const chartColors = [
  "#3b82f6",
  "#f59e0b",
  "#ec4899",
  "#8b5cf6",
  "#06b6d4",
  "#84cc16",
  "#f97316",
  "#14b8a6",
  "#a855f7",
  "#ef4444",
];
const chartSeriesColors = computed(() =>
  chartSeries.value.map((item, index) =>
    item.name === ALL_CLICKS_SERIES_NAME
      ? "#22c55e"
      : chartColors[index % chartColors.length],
  ),
);
const yAxisMax = computed(() => {
  const max = getVisibleClicksMax(chartSeries.value, legendSelected.value);
  return max > 0 ? Math.ceil(max * 1.1) : undefined;
});

const dailyChartSeries = computed(() => [
  {
    name: "Cliques",
    data: (history.value?.clicks_per_day_30d ?? []).map((item) => item.clicks),
  },
]);
const dailyChartCategories = computed(() =>
  (history.value?.clicks_per_day_30d ?? []).map((item) => formatShortDate(item.date)),
);
const dailyChartOptions = computed<ApexOptions>(() => ({
  chart: {
    animations: { enabled: false },
    toolbar: { show: false },
    zoom: { enabled: false },
  },
  theme: { mode: isDark.value ? "dark" : "light" },
  colors: ["#3b82f6"],
  dataLabels: { enabled: false },
  plotOptions: {
    bar: { borderRadius: 4, columnWidth: "55%" },
  },
  grid: { borderColor: "hsl(var(--border))", strokeDashArray: 4 },
  legend: { show: false },
  tooltip: { shared: false, intersect: false },
  xaxis: {
    categories: dailyChartCategories.value,
    labels: {
      rotate: -45,
      style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
    },
    axisBorder: { color: "hsl(var(--border))" },
    axisTicks: { color: "hsl(var(--border))" },
  },
  yaxis: {
    labels: {
      formatter: (value) => formatInteger(Number(value)),
      style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
    },
    min: 0,
    forceNiceScale: true,
  },
}));

const monthlyChartSeries = computed(() => [
  {
    name: "Cliques no mês",
    type: "bar",
    data: (history.value?.monthly_clicks ?? []).map((item) => item.clicks),
  },
  {
    name: "Acumulado",
    type: "line",
    data: (history.value?.monthly_clicks ?? []).map((item) => item.cumulative),
  },
]);
const monthlyChartCategories = computed(() =>
  (history.value?.monthly_clicks ?? []).map((item) => formatMonth(item.month)),
);
const monthlyChartOptions = computed<ApexOptions>(() => ({
  chart: {
    animations: { enabled: false },
    toolbar: { show: false },
    zoom: { enabled: false },
  },
  theme: { mode: isDark.value ? "dark" : "light" },
  colors: ["#3b82f6", "#22c55e"],
  dataLabels: { enabled: false },
  plotOptions: {
    bar: { borderRadius: 4, columnWidth: "45%" },
  },
  grid: { borderColor: "hsl(var(--border))", strokeDashArray: 4 },
  legend: {
    position: "top",
    horizontalAlign: "left",
    fontSize: "11px",
    labels: { colors: "hsl(var(--muted-foreground))" },
  },
  stroke: { width: [0, 3], curve: "smooth" },
  tooltip: { shared: true, intersect: false },
  xaxis: {
    categories: monthlyChartCategories.value,
    labels: {
      style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
    },
    axisBorder: { color: "hsl(var(--border))" },
    axisTicks: { color: "hsl(var(--border))" },
  },
  yaxis: [
    {
      seriesName: "Cliques no mês",
      labels: {
        formatter: (value) => formatInteger(Number(value)),
        style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
      },
      min: 0,
      forceNiceScale: true,
    },
    {
      seriesName: "Acumulado",
      opposite: true,
      labels: {
        formatter: (value) => formatInteger(Number(value)),
        style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
      },
      min: 0,
      forceNiceScale: true,
    },
  ],
}));

const weeklyClicks = computed(() =>
  buildWeeklyCumulativeClicks(
    history.value?.clicks_per_day ?? history.value?.clicks_per_day_30d ?? [],
  ),
);
const selectedWeekStart = ref<string | null>(null);
const selectedWeek = computed(() =>
  weeklyClicks.value.find((item) => item.startDate === selectedWeekStart.value) ?? null,
);
const selectedWeekDailyClicks = computed(() =>
  selectedWeek.value
    ? buildWeekDailyClicks(
        history.value?.clicks_per_day ?? history.value?.clicks_per_day_30d ?? [],
        selectedWeek.value.startDate,
      )
    : [],
);
const selectedWeekChartSeries = computed(() => [
  {
    name: "Cliques no dia",
    type: "bar",
    data: selectedWeekDailyClicks.value.map((item) => item.clicks),
  },
  {
    name: "Acumulado",
    type: "line",
    data: selectedWeekDailyClicks.value.map((item) => item.cumulative),
  },
]);
const selectedWeekChartOptions = computed<ApexOptions>(() => {
  const today = selectedWeekDailyClicks.value.find((item) => item.isToday);

  return {
    chart: {
      animations: { enabled: false },
      toolbar: { show: false },
      zoom: { enabled: false },
    },
    theme: { mode: isDark.value ? "dark" : "light" },
    colors: ["#3b82f6", "#22c55e"],
    dataLabels: { enabled: false },
    plotOptions: {
      bar: { borderRadius: 4, columnWidth: "50%" },
    },
    grid: { borderColor: "hsl(var(--border))", strokeDashArray: 4 },
    legend: {
      position: "top",
      horizontalAlign: "left",
      fontSize: "11px",
      labels: { colors: "hsl(var(--muted-foreground))" },
    },
    stroke: { width: [0, 3], curve: "smooth" },
    tooltip: { shared: true, intersect: false },
    annotations: {
      xaxis: today
        ? [
            {
              x: today.label,
              borderColor: "#22c55e",
              strokeDashArray: 4,
              label: {
                text: "Hoje",
                style: { background: "#22c55e", color: "#052e16" },
              },
            },
          ]
        : [],
    },
    xaxis: {
      categories: selectedWeekDailyClicks.value.map((item) => item.label),
      labels: {
        style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
      },
      axisBorder: { color: "hsl(var(--border))" },
      axisTicks: { color: "hsl(var(--border))" },
    },
    yaxis: [
      {
        seriesName: "Cliques no dia",
        labels: {
          formatter: (value) => formatInteger(Number(value)),
          style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
        },
        min: 0,
        forceNiceScale: true,
      },
      {
        seriesName: "Acumulado",
        opposite: true,
        labels: {
          formatter: (value) => formatInteger(Number(value)),
          style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
        },
        min: 0,
        forceNiceScale: true,
      },
    ],
  };
});
const weeklyChartSeries = computed(() => [
  {
    name: "Cliques na semana",
    type: "bar",
    data: weeklyClicks.value.map((item) => item.clicks),
  },
  {
    name: "Acumulado",
    type: "line",
    data: weeklyClicks.value.map((item) => item.cumulative),
  },
]);
const weeklyChartCategories = computed(() =>
  weeklyClicks.value.map((item) => item.label),
);
const weeklyChartOptions = computed<ApexOptions>(() => {
  const currentWeek = weeklyClicks.value.find((item) => item.isCurrentWeek);

  return {
    chart: {
      animations: { enabled: false },
      toolbar: { show: false },
      zoom: { enabled: false },
      events: {
        dataPointSelection: (_event: unknown, _chartContext: unknown, config: any) => {
          const index = config?.dataPointIndex;
          if (typeof index === "number") {
            selectWeekByIndex(index);
          }
        },
      },
    },
    theme: { mode: isDark.value ? "dark" : "light" },
    colors: ["#3b82f6", "#22c55e"],
    dataLabels: { enabled: false },
    plotOptions: {
      bar: { borderRadius: 4, columnWidth: "50%" },
    },
    grid: { borderColor: "hsl(var(--border))", strokeDashArray: 4 },
    legend: {
      position: "top",
      horizontalAlign: "left",
      fontSize: "11px",
      labels: { colors: "hsl(var(--muted-foreground))" },
    },
    stroke: { width: [0, 3], curve: "smooth" },
    tooltip: { shared: true, intersect: false },
    annotations: {
      xaxis: currentWeek
        ? [
            {
              x: currentWeek.label,
              borderColor: "#22c55e",
              strokeDashArray: 4,
              label: {
                text: "Atual",
                style: { background: "#22c55e", color: "#052e16" },
              },
            },
          ]
        : [],
    },
    xaxis: {
      categories: weeklyChartCategories.value,
      labels: {
        rotate: -45,
        style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
      },
      axisBorder: { color: "hsl(var(--border))" },
      axisTicks: { color: "hsl(var(--border))" },
    },
    yaxis: [
      {
        seriesName: "Cliques na semana",
        labels: {
          formatter: (value) => formatInteger(Number(value)),
          style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
        },
        min: 0,
        forceNiceScale: true,
      },
      {
        seriesName: "Acumulado",
        opposite: true,
        labels: {
          formatter: (value) => formatInteger(Number(value)),
          style: { colors: "hsl(var(--muted-foreground))", fontSize: "10px" },
        },
        min: 0,
        forceNiceScale: true,
      },
    ],
  };
});

const hasChartData = computed(() => chartSeries.value.length > 0);

function selectWeekByIndex(index: number) {
  const week = weeklyClicks.value[index];
  if (!week) return;

  selectedWeekStart.value =
    selectedWeekStart.value === week.startDate ? null : week.startDate;
}

function isLinkSelected(linkId: number) {
  return selectedLinkIds.value.includes(linkId);
}

function toggleLink(linkId: number) {
  selectedLinkIds.value = isLinkSelected(linkId)
    ? selectedLinkIds.value.filter((id) => id !== linkId)
    : [...selectedLinkIds.value, linkId];
}

function selectAllLinks() {
  selectedLinkIds.value = chartLinks.value.map((link) => link.id);
}

function clearLinkSelection() {
  selectedLinkIds.value = [];
}

watch(
  chartLinks,
  (links) => {
    const allIds = links.map((link) => link.id);
    const nextKnown = new Set(allIds);
    const added = allIds.filter((id) => !knownLinkIds.value.has(id));
    selectedLinkIds.value = [
      ...selectedLinkIds.value.filter((id) => nextKnown.has(id)),
      ...added,
    ];
    knownLinkIds.value = nextKnown;
  },
  { immediate: true },
);

watch(
  chartSeries,
  (series) => {
    const next = { ...legendSelected.value };
    series.forEach((item) => {
      if (!(item.name in next)) {
        next[item.name] = item.name !== ALL_CLICKS_SERIES_NAME;
      }
    });
    legendSelected.value = next;
  },
  { immediate: true },
);

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character] ?? character,
  );
}

function buildTooltipContent({ series, dataPointIndex, w }: any): string {
  const rows = getTooltipRows({
    series: Array.isArray(series) ? series : [],
    seriesNames: w?.globals?.seriesNames ?? [],
    colors: w?.globals?.colors ?? [],
    dataPointIndex,
  });
  const hour = chartSeries.value[0]?.data[dataPointIndex]?.x;
  const title = hour ? escapeHtml(formatHour(hour)) : "";
  const foreground = "hsl(var(--popover-foreground))";
  const muted = "hsl(var(--muted-foreground))";

  const body = rows.length
    ? rows
        .map(
          (row) =>
            `<div style="display:flex;align-items:center;gap:8px;padding:1px 0;">` +
            `<span style="width:8px;height:8px;border-radius:9999px;flex:none;background:${row.color};"></span>` +
            `<span style="flex:1;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:${foreground};">${escapeHtml(row.name)}</span>` +
            `<span style="font-weight:600;font-variant-numeric:tabular-nums;color:${foreground};">${formatInteger(row.value)}</span>` +
            `</div>`,
        )
        .join("")
    : `<div style="color:${muted};">Sem cliques nesta hora</div>`;

  return (
    `<div style="min-width:180px;font-size:12px;">` +
    (title ? `<div style="color:${muted};font-size:11px;margin-bottom:6px;">${title}</div>` : "") +
    body +
    `</div>`
  );
}

const chartOptions = computed<ApexOptions>(() => ({
  chart: {
    animations: { enabled: false },
    toolbar: { show: false },
    zoom: { enabled: false },
    stacked: true,
    events: {
      legendClick: (_chart: unknown, seriesIndex: number) => {
        const name = chartSeries.value[seriesIndex]?.name;
        if (!name) return;
        legendSelected.value = {
          ...legendSelected.value,
          [name]: !(legendSelected.value[name] ?? true),
        };
      },
    },
  },
  theme: { mode: isDark.value ? "dark" : "light" },
  colors: chartSeriesColors.value,
  dataLabels: { enabled: false },
  fill: {
    type: "gradient",
    gradient: {
      opacityFrom: 0.28,
      opacityTo: 0.04,
      stops: [0, 90, 100],
    },
  },
  grid: {
    borderColor: "hsl(var(--border))",
    strokeDashArray: 4,
  },
  legend: {
    show: true,
    position: "bottom",
    horizontalAlign: "left",
    fontSize: "11px",
    labels: { colors: "hsl(var(--muted-foreground))", useSeriesColors: true },
    markers: { size: 6 },
    itemMargin: { horizontal: 8, vertical: 2 },
    selected: legendSelected.value,
  },
  stroke: {
    curve: "smooth",
    width: 2,
  },
  tooltip: {
    shared: true,
    intersect: false,
    cssClass: "link-engine-tooltip",
    custom: buildTooltipContent,
  },
  xaxis: {
    type: "datetime",
    labels: {
      datetimeUTC: false,
      format: "HH:mm",
      rotate: 0,
      hideOverlappingLabels: true,
      trim: true,
      style: {
        colors: "hsl(var(--muted-foreground))",
        fontSize: "11px",
      },
    },
    tickAmount: 12,
    axisBorder: { color: "hsl(var(--border))" },
    axisTicks: { color: "hsl(var(--border))" },
  },
  yaxis: {
    labels: {
      formatter: (value) => formatInteger(Number(value)),
      style: {
        colors: "hsl(var(--muted-foreground))",
        fontSize: "11px",
      },
    },
    min: 0,
    max: yAxisMax.value,
    forceNiceScale: true,
  },
}));

function getRequestParams() {
  const filterId = workspaceStore.activeGroupProject?.id;
  const projectId = workspaceStore.numericProjectId;

  const params: Record<string, string | number> = {};

  if (filterId) params.filter_id = filterId;
  if (projectId) params.project_id = projectId;

  return params;
}

function getRequestErrorMessage(error: any) {
  if (error?.response?.status === 403) {
    return "Voce nao tem permissao para acessar o monitoramento.";
  }

  if (!error?.response) {
    return "Nao foi possivel conectar ao servidor. O ultimo snapshot valido sera mantido quando existir.";
  }

  return "Nao foi possivel carregar os dados do Link Engine. O ultimo snapshot valido sera mantido quando existir.";
}

async function fetchMonitor(force = false) {
  if (isFetching.value && !force) {
    return;
  }

  isFetching.value = true;
  hasFetchError.value = false;

  try {
    monitor.value = await LinkEngineService.monitor(getRequestParams());
    lastUpdatedAt.value = new Date();
    errorMessage.value = "";
  } catch (error) {
    hasFetchError.value = true;
    errorMessage.value = getRequestErrorMessage(error);
  } finally {
    isFetching.value = false;
  }
}

async function fetchHistory() {
  try {
    history.value = await LinkEngineService.history({
      ...getRequestParams(),
      days: WEEKLY_CHART_DAYS,
    });
  } catch (error) {
    console.error("Erro ao carregar histórico de cliques:", error);
    history.value = null;
  }
}

async function fetchLastClicks(page = 1) {
  isLoadingLastClicks.value = true;

  try {
    const response = await linksService.index({
      page,
      per_page: 25,
      ...getRequestParams(),
      sort: "last_click_at",
      direction: "desc",
      has_clicks: 1,
    });

    lastClicksLinks.value = response.data || [];
    lastClicksPages.value = {
      current: Number(response.current_page || 1),
      total: Number(response.total || 0),
      last: Number(response.last_page || 0),
    };
  } catch (error) {
    console.error("Erro ao carregar últimos cliques:", error);
  } finally {
    isLoadingLastClicks.value = false;
  }
}

function openLinkDetails(linkId: number) {
  selectedLinkId.value = linkId;
  isLinkDetailsOpen.value = true;
}

function startPolling() {
  stopPolling();
  pollingId.value = window.setInterval(() => {
    fetchMonitor();
    fetchLastClicks(lastClicksPages.value.current);
  }, POLLING_INTERVAL_MS);
}

function stopPolling() {
  if (pollingId.value) {
    window.clearInterval(pollingId.value);
    pollingId.value = null;
  }
}

function formatInteger(value: number) {
  return integerFormatter.format(Number.isFinite(value) ? value : 0);
}

function formatNullableInteger(value: number | null) {
  return value === null ? "—" : formatInteger(value);
}

function formatHour(value: number | string | Date) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatShortDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  }).format(date);
}

function formatMonth(value: string) {
  const date = new Date(`${value}-01T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("pt-BR", {
    month: "short",
    year: "2-digit",
  }).format(date);
}

function formatMilliseconds(value: number | null) {
  return value === null ? "—" : `${formatInteger(value)} ms`;
}

function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";

  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).format(date);
}

function formatNullableDateTime(value: string | null) {
  return value ? formatDateTime(value) : "—";
}

function shortUuid(value: string) {
  return value.length > 16 ? `${value.slice(0, 8)}…${value.slice(-6)}` : value;
}

function isCriticalLinkStatus(status: string) {
  return ["timeout", "error", "unreachable"].includes(status);
}

watch(
  () => workspaceStore.activeGroupProject?.id,
  () => {
    selectedWeekStart.value = null;
    fetchMonitor(true);
    fetchHistory();
    fetchLastClicks(1);
  },
);

onMounted(() => {
  fetchMonitor(true);
  fetchHistory();
  fetchLastClicks(1);
  startPolling();
});

onBeforeUnmount(() => {
  stopPolling();
});

useScreenContext(
  "Monitoramento operacional do Link Engine",
  () => ({
    has_snapshot: Boolean(monitor.value),
    queue_pending: monitor.value?.queue_pending,
    unhealthy_links: monitor.value?.unhealthy_links.length,
    redirect_5xx: monitor.value?.redirect_errors["5xx"],
    last_updated_at: lastUpdatedAt.value?.toISOString(),
  }),
  "/v1/link-engine/monitor",
);
</script>

<style>
.compact-grid > div > div:first-child {
  padding: 0.75rem 0.75rem 0.25rem;
  gap: 0.25rem;
}

.compact-grid > div > div:last-child {
  padding: 0 0.75rem 0.75rem;
}

.compact-grid .text-2xl {
  font-size: 1.125rem;
  line-height: 1.5rem;
}

.compact-grid p.text-xs {
  font-size: 0.65rem;
  line-height: 0.9rem;
}

.apexcharts-tooltip.link-engine-tooltip {
  background: hsl(var(--popover)) !important;
  border: 1px solid hsl(var(--border)) !important;
  border-radius: 8px !important;
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.15) !important;
  color: hsl(var(--popover-foreground)) !important;
  padding: 10px 12px !important;
}
</style>
