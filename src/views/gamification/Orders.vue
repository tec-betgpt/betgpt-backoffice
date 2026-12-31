<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Check, Eye, RefreshCw, RotateCcw, X } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ConfirmAction from "@/components/gamification/shared/ConfirmAction.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ORDER_STATUS_META,
  orders as ordersService,
  type OrderAction,
  type OrderStatus,
  type ShopOrder,
} from "@/services/gamification/orders";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const orders = ref<ShopOrder[]>([]);
const status = ref<OrderStatus | "all">("all");
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);
const busy = ref<number | null>(null);

const detailOpen = ref(false);
const detail = ref<ShopOrder | null>(null);
const detailNotes = ref("");
const trackingCode = ref("");
const trackingUrl = ref("");

const confirmOpen = ref(false);
const confirmAction = ref<OrderAction | null>(null);
const confirmTarget = ref<ShopOrder | null>(null);
const retryAck = ref(false);

const retryRisk = computed(() => confirmAction.value === "retry"
  && Boolean(confirmTarget.value)
  && ["platform_credit", "real_balance"].includes(confirmTarget.value!.itemType));

const hasWorkspace = computed(() => Boolean(filterId.value));

const CONFIRM_META: Record<OrderAction, { title: string; description: string; label: string; destructive: boolean }> = {
  approve: {
    title: "Aprovar pedido",
    description: "A entrega será feita via API do provedor.",
    label: "Aprovar e entregar",
    destructive: false,
  },
  cancel: {
    title: "Cancelar pedido",
    description: "Os pontos voltam para o jogador.",
    label: "Cancelar pedido",
    destructive: true,
  },
  refund: {
    title: "Reembolsar pedido",
    description: "Os pontos voltam e o prêmio já entregue não é recuperado.",
    label: "Reembolsar",
    destructive: true,
  },
  retry: {
    title: "Tentar novamente",
    description: "A entrega via API será reprocessada.",
    label: "Tentar novamente",
    destructive: false,
  },
  ship: {
    title: "Marcar como enviado",
    description: "Informe o código de rastreio do pedido.",
    label: "Salvar envio",
    destructive: false,
  },
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("pt-BR").format(value);
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    const response = await ordersService.index({
      filterId: filterId.value as string,
      status: status.value,
      page: page.value,
    });
    orders.value = response.data;
    lastPage.value = response.last_page;
    total.value = response.total;
  } catch {
    error.value = "Não foi possível carregar os pedidos.";
  } finally {
    loading.value = false;
  }
}

function setStatus(value: string) {
  status.value = value as OrderStatus | "all";
  page.value = 1;
  void load();
}

function changePage(delta: number) {
  const next = page.value + delta;
  if (next < 1 || next > lastPage.value) return;
  page.value = next;
  void load();
}

async function openDetail(order: ShopOrder) {
  detail.value = order;
  detailNotes.value = order.adminNotes ?? "";
  trackingCode.value = order.trackingCode ?? "";
  trackingUrl.value = order.trackingUrl ?? "";
  detailOpen.value = true;

  try {
    const full = await ordersService.show(order.id);
    detail.value = full;
    detailNotes.value = full.adminNotes ?? "";
    trackingCode.value = full.trackingCode ?? "";
    trackingUrl.value = full.trackingUrl ?? "";
  } catch {
    // mantém a linha da listagem como fallback
  }
}

function askAction(order: ShopOrder, action: OrderAction) {
  confirmTarget.value = order;
  confirmAction.value = action;
  retryAck.value = false;
  confirmOpen.value = true;
}

async function runAction() {
  if (!confirmTarget.value || !confirmAction.value) return;

  const id = confirmTarget.value.id;
  const action = confirmAction.value;
  busy.value = id;
  try {
    if (action === "approve") await ordersService.approve(id);
    if (action === "cancel") await ordersService.cancel(id);
    if (action === "refund") await ordersService.refund(id);
    if (action === "retry") await ordersService.retry(id);
    if (action === "ship") {
      if (!trackingCode.value.trim()) {
        toast.error("Informe o código de rastreio.");
        return;
      }
      await ordersService.saveShipping(id, {
        trackingCode: trackingCode.value,
        trackingUrl: trackingUrl.value,
      });
    }

    toast.success("Pedido atualizado");
    confirmOpen.value = false;
    if (detail.value?.id === id) detailOpen.value = false;
    await load();
  } catch {
    toast.error("Não foi possível atualizar o pedido.");
  } finally {
    busy.value = null;
  }
}

async function saveNotes() {
  if (!detail.value) return;
  try {
    await ordersService.saveNotes(detail.value.id, detailNotes.value);
    toast.success("Observações salvas");
  } catch {
    toast.error("Não foi possível salvar as observações.");
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  detailOpen.value = false;
  confirmOpen.value = false;
  detail.value = null;
  confirmTarget.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Gestão de Pedidos" />

    <div class="flex flex-wrap items-center gap-2">
      <select
        :value="status"
        data-test="status-filter"
        class="h-9 rounded-md border border-input bg-background px-2 text-sm"
        @change="setStatus(($event.target as HTMLSelectElement).value)"
      >
        <option value="all">Todos os status</option>
        <option value="pending">Pendente</option>
        <option value="completed">Concluído</option>
        <option value="shipped">Enviado</option>
        <option value="cancelled">Cancelado</option>
        <option value="refunded">Reembolsado</option>
        <option value="failed">Falha</option>
      </select>
    </div>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="1" height="h-96" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div v-else class="space-y-3">
      <div v-if="!orders.length" class="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
        Nenhum pedido encontrado.
      </div>

      <div v-else class="overflow-x-auto rounded-xl border border-border">
        <table class="w-full text-sm">
          <thead class="bg-muted/40 text-xs text-muted-foreground">
            <tr>
              <th class="px-3 py-2 text-left">ID</th>
              <th class="px-3 py-2 text-left">Item</th>
              <th class="px-3 py-2 text-left">Usuário</th>
              <th class="px-3 py-2 text-left">Projeto</th>
              <th class="px-3 py-2 text-right">Pontos</th>
              <th class="px-3 py-2 text-left">Status</th>
              <th class="px-3 py-2 text-left">Data</th>
              <th class="px-3 py-2 text-right">Ações</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="order in orders" :key="order.id" class="border-t border-border">
              <td class="px-3 py-2 font-mono text-xs">#{{ order.id }}</td>
              <td class="px-3 py-2">
                <p class="font-medium">{{ order.itemName }}</p>
                <p class="text-[11px] text-muted-foreground">{{ order.itemType }}</p>
              </td>
              <td class="px-3 py-2">
                <p class="truncate">{{ order.recipientName }}</p>
                <p class="truncate text-[11px] text-muted-foreground">{{ order.recipientEmail }}</p>
              </td>
              <td class="max-w-32 truncate px-3 py-2 text-xs text-muted-foreground">{{ order.project.name }}</td>
              <td class="px-3 py-2 text-right">{{ formatNumber(order.price) }}</td>
              <td class="px-3 py-2">
                <span
                  class="rounded-md border px-2 py-0.5 text-[11px]"
                  :class="ORDER_STATUS_META[order.status].badgeClass"
                >
                  {{ ORDER_STATUS_META[order.status].label }}
                </span>
              </td>
              <td class="px-3 py-2 text-xs text-muted-foreground">{{ formatDate(order.createdAt) }}</td>
              <td class="px-3 py-2">
                <div class="flex items-center justify-end gap-1">
                  <Button variant="ghost" size="icon" class="h-7 w-7" data-test="view-order" @click="openDetail(order)">
                    <Eye class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="ORDER_STATUS_META[order.status].actions.includes('approve')"
                    variant="ghost"
                    size="icon"
                    class="h-7 w-7 text-emerald-400"
                    data-test="approve-order"
                    :disabled="!canManage"
                    @click="askAction(order, 'approve')"
                  >
                    <Check class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="order.status === 'pending' && order.apiError"
                    variant="ghost"
                    size="icon"
                    class="h-7 w-7"
                    data-test="retry-order"
                    title="Tentar novamente"
                    :disabled="!canManage"
                    @click="askAction(order, 'retry')"
                  >
                    <RefreshCw class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="ORDER_STATUS_META[order.status].actions.includes('retry')"
                    variant="ghost"
                    size="icon"
                    class="h-7 w-7"
                    :disabled="!canManage"
                    @click="askAction(order, 'retry')"
                  >
                    <RefreshCw class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="ORDER_STATUS_META[order.status].actions.includes('refund')"
                    variant="ghost"
                    size="icon"
                    class="h-7 w-7"
                    :disabled="!canManage"
                    @click="askAction(order, 'refund')"
                  >
                    <RotateCcw class="h-4 w-4" />
                  </Button>
                  <Button
                    v-if="ORDER_STATUS_META[order.status].actions.includes('cancel')"
                    variant="ghost"
                    size="icon"
                    class="h-7 w-7 text-destructive"
                    :disabled="!canManage"
                    @click="askAction(order, 'cancel')"
                  >
                    <X class="h-4 w-4" />
                  </Button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="flex items-center justify-between text-xs text-muted-foreground">
        <span>Página {{ page }} de {{ lastPage }} ({{ total }} pedidos)</span>
        <div class="flex gap-2">
          <Button variant="outline" size="sm" :disabled="page <= 1" @click="changePage(-1)">Anterior</Button>
          <Button variant="outline" size="sm" :disabled="page >= lastPage" @click="changePage(1)">Próxima</Button>
        </div>
      </div>
    </div>

    <Dialog v-model:open="detailOpen">
      <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Pedido #{{ detail?.id }}</DialogTitle>
          <DialogDescription>
            {{ detail ? ORDER_STATUS_META[detail.status].label : "" }} ·
            {{ detail ? formatDate(detail.createdAt) : "" }}
          </DialogDescription>
        </DialogHeader>

        <div v-if="detail" class="space-y-4 text-sm">
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="rounded-md border border-border p-3">
              <p class="text-xs text-muted-foreground">Item</p>
              <p class="font-medium">{{ detail.itemName }}</p>
              <p class="text-xs text-muted-foreground">{{ detail.itemType }} · {{ formatNumber(detail.price) }} pts</p>
            </div>
            <div class="rounded-md border border-border p-3">
              <p class="text-xs text-muted-foreground">Jogador</p>
              <p class="font-medium">{{ detail.recipientName }}</p>
              <p class="text-xs text-muted-foreground">{{ detail.recipientEmail }} · {{ detail.recipientPhone }}</p>
            </div>
          </div>

          <div v-if="detail.itemType === 'physical'" class="rounded-md border border-border p-3">
            <p class="text-xs text-muted-foreground">Entrega</p>
            <p>{{ detail.shippingAddress || "Sem endereço" }}</p>
            <p class="text-xs text-muted-foreground">
              {{ detail.shippingCity }} {{ detail.shippingState }} {{ detail.shippingZipCode }} {{ detail.shippingCountry }}
            </p>
            <div class="mt-2 grid gap-2 sm:grid-cols-2">
              <Input v-model="trackingCode" placeholder="Código de rastreio" />
              <Input v-model="trackingUrl" placeholder="URL de rastreio" />
            </div>
            <Button variant="outline" size="sm" class="mt-2" @click="askAction(detail, 'ship')">
              Marcar como enviado
            </Button>
          </div>

          <div v-if="detail.itemType === 'pix'" class="rounded-md border border-border p-3">
            <p class="text-xs text-muted-foreground">PIX</p>
            <p>Chave: {{ detail.pixKey || "—" }} ({{ detail.pixKeyType || "—" }})</p>
            <p>Valor: {{ detail.pixValue || "—" }}</p>
            <p class="truncate text-xs text-muted-foreground">{{ detail.pixProofUrl || "" }}</p>
          </div>

          <div
            v-if="['platform_credit', 'real_balance', 'freespin', 'coupon'].includes(detail.itemType)"
            class="space-y-1 rounded-md border border-border p-3"
          >
            <p class="text-xs text-muted-foreground">Prêmio</p>
            <p v-if="detail.itemType === 'platform_credit' || detail.itemType === 'real_balance'">
              Valor: R$ {{ detail.bonusAmount || "—" }}
              <span v-if="detail.bonusRollover"> · rollover {{ detail.bonusRollover }}x</span>
            </p>
            <p v-if="detail.itemType === 'freespin'">
              {{ detail.freespinCount ?? 0 }} giros
              <span v-if="detail.freespinGameCode"> em {{ detail.freespinGameCode }}</span>
              <span v-if="detail.freespinBetLevel !== null && detail.freespinBetLevel !== undefined"> · bet level {{ detail.freespinBetLevel }}</span>
              <span v-if="detail.freespinMinCashout !== null && detail.freespinMinCashout !== undefined"> · min. cashout {{ detail.freespinMinCashout }}</span>
              <span v-if="detail.freespinExpiresInDays"> · {{ detail.freespinExpiresInDays }} dias</span>
            </p>
            <p v-if="detail.itemType === 'coupon'">Cupom: {{ detail.couponCode || "—" }}</p>
            <p class="text-xs text-muted-foreground">
              Aplicado:
              {{ detail.bonusApplied || detail.freespinApplied || detail.couponApplied ? "sim" : "não" }}
              · tentativas: {{ detail.retryCount }}
            </p>
          </div>

          <div v-if="detail.apiError" class="rounded-md border border-destructive/40 bg-destructive/10 p-3">
            <p class="text-xs font-medium text-destructive">Erro da API</p>
            <p class="text-xs">{{ detail.apiError }}</p>
            <p
              v-if="['platform_credit', 'real_balance'].includes(detail.itemType)"
              class="mt-2 text-xs text-amber-400"
            >
              A plataforma não permite confirmar se o crédito já entrou. Confira no painel Itech antes de tentar novamente —
              repetir pode creditar em dobro.
            </p>
            <Button
              v-if="detail.status === 'pending'"
              variant="outline"
              size="sm"
              class="mt-2"
              data-test="retry-order-detail"
              :disabled="!canManage"
              @click="askAction(detail, 'retry')"
            >
              <RefreshCw class="mr-1 h-3.5 w-3.5" /> Tentar novamente
            </Button>
          </div>

          <div class="space-y-1.5">
            <Label>Observações do admin</Label>
            <Textarea v-model="detailNotes" rows="2" />
            <Button variant="outline" size="sm" @click="saveNotes">Salvar observações</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    <ConfirmAction
      :open="confirmOpen"
      :title="confirmAction ? CONFIRM_META[confirmAction].title : ''"
      :description="confirmAction ? CONFIRM_META[confirmAction].description : ''"
      :confirm-label="confirmAction ? CONFIRM_META[confirmAction].label : 'Confirmar'"
      :variant="confirmAction && CONFIRM_META[confirmAction].destructive ? 'destructive' : 'default'"
      :busy="busy === confirmTarget?.id"
      :disabled="retryRisk && !retryAck"
      @update:open="(value) => !value && (confirmOpen = false)"
      @confirm="runAction"
    >
      <div
        v-if="retryRisk"
        data-test="retry-risk-warning"
        class="space-y-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-400"
      >
        <p>
          A plataforma não permite confirmar se o crédito da tentativa anterior já entrou. Se a falha foi timeout, confira
          no painel da plataforma antes de continuar — repetir pode creditar em dobro.
        </p>
        <label class="flex items-start gap-2 text-foreground">
          <input v-model="retryAck" type="checkbox" class="mt-0.5" data-test="retry-ack" />
          <span>Estou ciente e quero tentar novamente.</span>
        </label>
      </div>
    </ConfirmAction>
  </div>
</template>
