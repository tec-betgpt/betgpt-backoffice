<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <router-link
      :to="{ name: 'billing.invoices' }"
      class="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft class="size-4" />
      Faturas
    </router-link>

    <template v-if="isLoading">
      <div class="space-y-2">
        <Skeleton class="h-8 w-72" />
        <Skeleton class="h-4 w-96 max-w-full" />
      </div>
      <div class="flex flex-wrap gap-2">
        <Skeleton v-for="i in 5" :key="i" class="h-8 w-28" />
      </div>
      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <CardSkeleton :description="false" :rows="4" />
        <div class="space-y-6">
          <CardSkeleton :description="false" :rows="2" />
          <CardSkeleton :description="false" :rows="3" />
        </div>
      </div>
    </template>

    <Card v-else-if="!invoice">
      <CardContent class="flex flex-col items-center gap-3 p-10 text-center">
        <FileText class="size-8 text-muted-foreground" />
        <p class="text-sm text-muted-foreground">Fatura não encontrada.</p>
      </CardContent>
    </Card>

    <template v-else>
      <div class="flex flex-col gap-4">
        <div class="space-y-1">
          <div class="flex flex-wrap items-center gap-2">
            <h2 class="text-2xl font-bold tracking-tight">{{ invoice.name }}</h2>
            <Badge variant="outline" :class="INVOICE_STATUS_CLASSES[stateInfo.tone]">{{ stateInfo.label }}</Badge>
            <span v-if="invoice.state === 'overdue' && overdueLabel(invoice.days_overdue)" class="text-sm text-red-600 dark:text-red-400">
              {{ overdueLabel(invoice.days_overdue) }}
            </span>
          </div>
          <p class="text-sm text-muted-foreground">
            <router-link
              v-if="invoice.account"
              :to="{ name: 'billing.invoices', query: { user_id: String(invoice.account.id) } }"
              class="font-medium text-foreground hover:underline"
            >
              {{ invoice.account.name }}
            </router-link>
            <template v-if="invoice.account"> · {{ invoice.account.email }}</template>
          </p>
          <p class="text-sm text-muted-foreground">
            <template v-if="invoice.period_started_at">
              Período {{ formatDate(invoice.period_started_at) }} a {{ formatDate(invoice.period_ended_at) }} ·
            </template>
            Vence {{ formatDate(invoice.due_at) }}
            <template v-if="invoice.issued_at"> · Emitida em {{ formatDate(invoice.issued_at) }}</template>
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" :disabled="!invoice.editable" @click="openItem('discount')">
            <BadgePercent />
            Adicionar desconto
          </Button>
          <Button variant="outline" size="sm" :disabled="!invoice.editable" @click="openItem('adjustment')">
            <CirclePlus />
            Adicionar cobrança extra
          </Button>
          <Button variant="outline" size="sm" :disabled="!invoice.editable" @click="openDue">
            <CalendarClock />
            Alterar vencimento
          </Button>
          <Button size="sm" :disabled="!invoice.editable" @click="openPaid">
            <CircleCheck />
            Dar baixa manual
          </Button>
          <Button variant="outline" size="sm" :disabled="invoice.state === 'canceled' || isResending" @click="resend">
            <Spinner v-if="isResending" class="size-4" />
            <Mail v-else />
            Reenviar e-mail
          </Button>
          <Button
            variant="outline"
            size="sm"
            class="text-red-600 hover:text-red-700"
            :disabled="!invoice.editable"
            @click="openCancel"
          >
            <Ban />
            Cancelar fatura
          </Button>
        </div>
      </div>

      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card>
          <CardHeader class="pb-2">
            <CardTitle class="text-base">Itens</CardTitle>
          </CardHeader>
          <CardContent>
            <InvoiceItemsTable
              :items="invoice.items"
              :subtotal="invoice.subtotal"
              :discount-total="invoice.discount_total"
              :total="invoice.amount"
              :removable="invoice.editable"
              :removing-id="removingId"
              @remove="askRemove"
            />
          </CardContent>
        </Card>

        <div class="space-y-6">
          <Card>
            <CardHeader class="pb-2">
              <CardTitle class="text-base">Pagamento</CardTitle>
            </CardHeader>
            <CardContent class="text-sm">
              <dl v-if="invoice.state === 'paid'" class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                <dt class="text-muted-foreground">Pago em</dt>
                <dd>{{ formatDate(invoice.paid_at) }}</dd>
                <dt class="text-muted-foreground">Forma</dt>
                <dd>{{ paymentMethodLabel(invoice.payment_method) }}</dd>
                <template v-if="invoice.paid_by_name">
                  <dt class="text-muted-foreground">Baixa por</dt>
                  <dd>{{ invoice.paid_by_name }}</dd>
                </template>
                <template v-if="invoice.payment_note">
                  <dt class="text-muted-foreground">Observação</dt>
                  <dd class="whitespace-pre-line">{{ invoice.payment_note }}</dd>
                </template>
              </dl>
              <dl v-else-if="invoice.state === 'canceled'" class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
                <dt class="text-muted-foreground">Cancelada em</dt>
                <dd>{{ formatDate(invoice.canceled_at) }}</dd>
                <template v-if="invoice.cancel_reason">
                  <dt class="text-muted-foreground">Motivo</dt>
                  <dd class="whitespace-pre-line">{{ invoice.cancel_reason }}</dd>
                </template>
              </dl>
              <p v-else class="text-muted-foreground">Ainda não paga.</p>
              <p v-if="invoice.trust_released_at" class="mt-3 text-xs text-muted-foreground">
                Liberada na confiança em {{ formatDateTime(invoice.trust_released_at) }}.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader class="pb-2">
              <CardTitle class="text-base">Histórico</CardTitle>
            </CardHeader>
            <CardContent>
              <ol v-if="invoice.history.length" class="space-y-3">
                <li v-for="(entry, index) in invoice.history" :key="index" class="border-l-2 pl-3 text-sm">
                  <div>{{ entry.description }}</div>
                  <div class="text-xs text-muted-foreground">
                    {{ formatDateTime(entry.at) }}<template v-if="entry.causer_name"> · {{ entry.causer_name }}</template>
                  </div>
                </li>
              </ol>
              <p v-else class="text-sm text-muted-foreground">Nada registrado ainda.</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </template>

    <Dialog v-model:open="itemOpen">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{{ itemForm.kind === "discount" ? "Adicionar desconto" : "Adicionar cobrança extra" }}</DialogTitle>
          <DialogDescription>
            {{ itemForm.kind === "discount" ? "Abate o valor do total desta fatura." : "Soma o valor ao total desta fatura." }}
          </DialogDescription>
        </DialogHeader>
        <form id="invoice-item-form" class="grid gap-4" @submit.prevent="saveItem">
          <div class="grid gap-1.5">
            <Label for="item-description">Descrição</Label>
            <Input id="item-description" v-model="itemForm.description" />
            <p v-if="errorFor('description')" class="text-xs text-destructive">{{ errorFor("description") }}</p>
          </div>
          <div class="grid gap-1.5">
            <Label for="item-amount">Valor (R$)</Label>
            <Input id="item-amount" v-model="itemForm.amount" type="number" step="0.01" min="0.01" />
            <p v-if="errorFor('amount')" class="text-xs text-destructive">{{ errorFor("amount") }}</p>
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" @click="itemOpen = false">Cancelar</Button>
          <Button type="submit" form="invoice-item-form" :disabled="isSaving">
            <Spinner v-if="isSaving" class="size-4" />
            Adicionar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="dueOpen">
      <DialogContent class="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Alterar vencimento</DialogTitle>
          <DialogDescription>A régua de cobrança passa a contar a partir da nova data.</DialogDescription>
        </DialogHeader>
        <form id="invoice-due-form" class="grid gap-1.5" @submit.prevent="saveDue">
          <Label for="invoice-due">Vencimento</Label>
          <Input id="invoice-due" v-model="dueAt" type="date" />
          <p v-if="errorFor('due_at')" class="text-xs text-destructive">{{ errorFor("due_at") }}</p>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" @click="dueOpen = false">Cancelar</Button>
          <Button type="submit" form="invoice-due-form" :disabled="isSaving">
            <Spinner v-if="isSaving" class="size-4" />
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="paidOpen">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dar baixa manual</DialogTitle>
          <DialogDescription>Para pagamentos recebidos fora do Asaas.</DialogDescription>
        </DialogHeader>
        <form id="invoice-paid-form" class="grid gap-4" @submit.prevent="savePaid">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="grid content-start gap-1.5">
              <Label for="paid-at">Pago em</Label>
              <Input id="paid-at" v-model="paidForm.paid_at" type="date" />
              <p v-if="errorFor('paid_at')" class="text-xs text-destructive">{{ errorFor("paid_at") }}</p>
            </div>
            <div class="grid content-start gap-1.5">
              <Label for="paid-method">Forma de pagamento</Label>
              <Select v-model="paidForm.method">
                <SelectTrigger id="paid-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="option in PAYMENT_METHOD_OPTIONS" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <p v-if="errorFor('method')" class="text-xs text-destructive">{{ errorFor("method") }}</p>
            </div>
          </div>
          <div class="grid gap-1.5">
            <Label for="paid-note">Observação <span class="font-normal text-muted-foreground">(opcional)</span></Label>
            <Textarea id="paid-note" v-model="paidForm.note" rows="2" />
            <p v-if="errorFor('note')" class="text-xs text-destructive">{{ errorFor("note") }}</p>
          </div>
        </form>
        <DialogFooter>
          <Button type="button" variant="outline" @click="paidOpen = false">Cancelar</Button>
          <Button type="submit" form="invoice-paid-form" :disabled="isSaving">
            <Spinner v-if="isSaving" class="size-4" />
            Dar baixa
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog v-model:open="cancelOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Cancelar esta fatura?</AlertDialogTitle>
          <AlertDialogDescription>A fatura deixa de ser cobrada e não pode ser reaberta.</AlertDialogDescription>
        </AlertDialogHeader>
        <div class="grid gap-1.5">
          <Label for="cancel-reason">Motivo</Label>
          <Textarea id="cancel-reason" v-model="cancelReason" rows="2" />
          <p v-if="errorFor('reason')" class="text-xs text-destructive">{{ errorFor("reason") }}</p>
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <Button class="bg-red-600 hover:bg-red-700" :disabled="isSaving || !cancelReason.trim()" @click="confirmCancel">
            <Spinner v-if="isSaving" class="size-4" />
            Cancelar fatura
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog v-model:open="removeOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover "{{ removing?.description }}"?</AlertDialogTitle>
          <AlertDialogDescription>O total da fatura é recalculado.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Voltar</AlertDialogCancel>
          <AlertDialogAction class="bg-red-600 hover:bg-red-700" @click="confirmRemove">Remover</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { toast } from "vue-sonner";
import {
  ArrowLeft,
  BadgePercent,
  Ban,
  CalendarClock,
  CircleCheck,
  CirclePlus,
  FileText,
  Mail,
} from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import CardSkeleton from "@/components/custom/skeletons/CardSkeleton.vue";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import InvoiceItemsTable from "@/components/billing/InvoiceItemsTable.vue";
import { useFormErrors } from "@/composables/useFormErrors";
import { useScreenContext } from "@/composables/useScreenContext";
import { INVOICE_STATUS_CLASSES, invoiceStateInfo, overdueLabel } from "@/lib/invoiceStatus";
import {
  PAYMENT_METHOD_OPTIONS,
  formatDate,
  formatDateTime,
  paymentMethodLabel,
  toNumber,
  todayIso,
} from "@/lib/billing";
import Billing, { type InvoiceDetail, type InvoiceItem, type ManualPaymentMethod } from "@/services/billing";

const route = useRoute();
const { errorFor, handleError, clearErrors } = useFormErrors();

const invoice = ref<InvoiceDetail | null>(null);
const isLoading = ref(true);
const isSaving = ref(false);
const isResending = ref(false);
const removingId = ref<number | null>(null);

const itemOpen = ref(false);
const itemForm = ref<{ kind: "discount" | "adjustment"; description: string; amount: string }>({
  kind: "discount",
  description: "",
  amount: "",
});
const dueOpen = ref(false);
const dueAt = ref("");
const paidOpen = ref(false);
const paidForm = ref<{ paid_at: string; method: ManualPaymentMethod; note: string }>({
  paid_at: todayIso(),
  method: "pix",
  note: "",
});
const cancelOpen = ref(false);
const cancelReason = ref("");
const removeOpen = ref(false);
const removing = ref<InvoiceItem | null>(null);

const invoiceId = computed(() => String(route.params.id ?? ""));
const stateInfo = computed(() => invoiceStateInfo(invoice.value ?? {}));

const load = async () => {
  if (!invoiceId.value) return;
  isLoading.value = true;
  try {
    invoice.value = await Billing.invoice(invoiceId.value);
  } catch (error) {
    console.error(error);
    invoice.value = null;
  } finally {
    isLoading.value = false;
  }
};

/** Roda uma ação que devolve a fatura atualizada. */
const run = async (action: () => Promise<{ message: string; invoice: InvoiceDetail }>, close: () => void) => {
  isSaving.value = true;
  clearErrors();
  try {
    const result = await action();
    invoice.value = result.invoice;
    close();
    if (result.message) toast("Sucesso", { description: result.message });
  } catch (error) {
    handleError(error);
  } finally {
    isSaving.value = false;
  }
};

const openItem = (kind: "discount" | "adjustment") => {
  itemForm.value = { kind, description: "", amount: "" };
  clearErrors();
  itemOpen.value = true;
};

const saveItem = () => {
  const current = invoice.value;
  if (!current) return;
  run(
    () =>
      Billing.addItem(current.id, {
        kind: itemForm.value.kind,
        description: itemForm.value.description.trim(),
        amount: toNumber(itemForm.value.amount) ?? 0,
      }),
    () => (itemOpen.value = false),
  );
};

const openDue = () => {
  dueAt.value = invoice.value?.due_at ?? "";
  clearErrors();
  dueOpen.value = true;
};

const saveDue = () => {
  const current = invoice.value;
  if (!current) return;
  run(() => Billing.changeDueDate(current.id, dueAt.value), () => (dueOpen.value = false));
};

const openPaid = () => {
  paidForm.value = { paid_at: todayIso(), method: "pix", note: "" };
  clearErrors();
  paidOpen.value = true;
};

const savePaid = () => {
  const current = invoice.value;
  if (!current) return;
  run(
    () =>
      Billing.markPaid(current.id, {
        paid_at: paidForm.value.paid_at,
        method: paidForm.value.method,
        note: paidForm.value.note.trim() || undefined,
      }),
    () => (paidOpen.value = false),
  );
};

const openCancel = () => {
  cancelReason.value = "";
  clearErrors();
  cancelOpen.value = true;
};

const confirmCancel = () => {
  const current = invoice.value;
  if (!current || !cancelReason.value.trim()) return;
  run(() => Billing.cancel(current.id, cancelReason.value.trim()), () => (cancelOpen.value = false));
};

const askRemove = (item: InvoiceItem) => {
  removing.value = item;
  removeOpen.value = true;
};

const confirmRemove = async () => {
  const current = invoice.value;
  const item = removing.value;
  if (!current || !item?.id) return;
  removingId.value = item.id;
  try {
    const result = await Billing.removeItem(current.id, item.id);
    invoice.value = result.invoice;
    toast("Sucesso", { description: result.message || "Item removido." });
  } catch (error) {
    console.error(error);
  } finally {
    removingId.value = null;
  }
};

const resend = async () => {
  const current = invoice.value;
  if (!current) return;
  isResending.value = true;
  try {
    const message = await Billing.resend(current.id);
    toast("E-mail", { description: message || "Fatura reenviada." });
  } catch (error) {
    console.error(error);
  } finally {
    isResending.value = false;
  }
};

watch(invoiceId, load, { immediate: true });

useScreenContext(
  "Detalhe da fatura (Admin)",
  () => ({ invoice_id: invoiceId.value, state: invoice.value?.state ?? "" }),
  "/v1/admin/billing/invoices/{id}",
);
</script>
