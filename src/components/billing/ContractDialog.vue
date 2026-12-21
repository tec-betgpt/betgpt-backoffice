<template>
  <Dialog :open="open" @update:open="(value) => emit('update:open', value)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
      <DialogHeader>
        <DialogTitle>Contrato de {{ account?.name }}</DialogTitle>
        <DialogDescription>Valor fixo, consumo, vencimento e descontos. Vale para as próximas faturas da conta.</DialogDescription>
      </DialogHeader>

      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <form id="contract-form" class="grid content-start gap-4" @submit.prevent="save">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="grid gap-1.5">
              <Label for="contract-plan">Plano</Label>
              <SearchableCombobox
                id="contract-plan"
                :model-value="form.service_id"
                :options="planOptions"
                placeholder="Escolha um plano"
                search-placeholder="Buscar plano..."
                @update:model-value="choosePlan"
              />
              <p v-if="errorFor('service_id')" class="text-xs text-destructive">{{ errorFor("service_id") }}</p>
            </div>
            <div class="grid gap-1.5">
              <Label for="contract-fee">{{ prepaid ? "Recorrência a cada 30 dias (R$)" : "Valor fixo mensal (R$)" }}</Label>
              <Input id="contract-fee" v-model="form.monthly_fee" type="number" step="0.01" min="0" placeholder="0,00" />
              <p v-if="errorFor('monthly_fee')" class="text-xs text-destructive">{{ errorFor("monthly_fee") }}</p>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="grid content-start gap-1.5">
              <Label for="contract-cycle">Cobrança</Label>
              <Select id="contract-cycle" v-model="form.billing_cycle">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="monthly">Mensal, pelo mês fechado</SelectItem>
                  <SelectItem value="prepaid">Pré-paga, a cada 30 dias</SelectItem>
                </SelectContent>
              </Select>
              <p v-if="prepaid" class="text-xs text-muted-foreground">
                <template v-if="contract?.cycle_anchor_on">
                  Ciclo desde {{ formatDate(contract.cycle_anchor_on) }}<template v-if="contract.next_renewal_on">; próxima renovação em {{ formatDate(contract.next_renewal_on) }}</template>.
                </template>
                <template v-else>O ciclo começa quando o setup for pago.</template>
              </p>
              <p v-if="prepaid && contract?.saved_card" class="flex flex-wrap items-center gap-2 text-xs">
                <span>
                  Renovação automática no cartão {{ contract.saved_card.brand ?? "" }} final {{ contract.saved_card.last4 ?? "—" }}.
                </span>
                <Button type="button" variant="link" size="sm" class="h-auto p-0 text-xs text-destructive" :disabled="isSaving" @click="removeCard">
                  Remover cartão
                </Button>
              </p>
            </div>
            <div v-if="prepaid" class="grid content-start gap-1.5">
              <Label for="contract-setup">Setup (R$)</Label>
              <Input id="contract-setup" v-model="form.setup_fee" type="number" step="0.01" min="0" placeholder="0,00" />
              <p v-if="errorFor('setup_fee')" class="text-xs text-destructive">{{ errorFor("setup_fee") }}</p>
            </div>
          </div>

          <div class="rounded-md border p-3">
            <div class="flex items-start justify-between gap-3">
              <div>
                <Label for="contract-usage">Cobrar consumo</Label>
                <p class="text-xs text-muted-foreground">Soma o consumo pelos preços do plano e desconta a franquia.</p>
              </div>
              <Switch id="contract-usage" v-model="form.charge_usage" />
            </div>
            <div v-if="form.charge_usage" class="mt-3 grid gap-3 sm:grid-cols-2">
              <div class="grid content-start gap-1.5">
                <Label for="contract-allowance">Franquia inclusa (R$)</Label>
                <Input id="contract-allowance" v-model="form.included_usage" type="number" step="0.01" min="0" placeholder="0,00" />
                <p v-if="errorFor('included_usage')" class="text-xs text-destructive">{{ errorFor("included_usage") }}</p>
              </div>
              <div class="text-xs">
                <template v-if="selectedPlan">
                  <div class="mb-1 font-medium text-muted-foreground">Preços de {{ selectedPlan.name }}</div>
                  <dl class="grid grid-cols-[1fr_auto] gap-x-3 gap-y-0.5">
                    <template v-for="price in unitPrices" :key="price.label">
                      <dt class="text-muted-foreground">{{ price.label }}</dt>
                      <dd class="text-right tabular-nums">{{ price.value }}</dd>
                    </template>
                  </dl>
                </template>
                <p v-else class="text-amber-600 dark:text-amber-400">Escolha um plano para cobrar o consumo.</p>
              </div>
            </div>
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            <div class="grid content-start gap-1.5">
              <Label for="contract-starts">Início da cobrança</Label>
              <Input id="contract-starts" v-model="form.starts_on" type="date" />
              <p v-if="errorFor('starts_on')" class="text-xs text-destructive">{{ errorFor("starts_on") }}</p>
            </div>
            <div class="grid content-start gap-1.5">
              <Label for="contract-courtesy">Cortesia até <span class="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input id="contract-courtesy" v-model="form.courtesy_until" type="date" />
              <p v-if="errorFor('courtesy_until')" class="text-xs text-destructive">{{ errorFor("courtesy_until") }}</p>
            </div>
            <div class="grid content-start gap-1.5">
              <Label for="contract-due-day">Dia de vencimento</Label>
              <Input id="contract-due-day" v-model="form.due_day" type="number" min="1" max="28" step="1" />
              <p v-if="errorFor('due_day')" class="text-xs text-destructive">{{ errorFor("due_day") }}</p>
            </div>
          </div>
          <p v-if="!prepaid" class="-mt-2 text-xs text-muted-foreground">A fatura do mês sai no dia 1 e vence neste dia do mês seguinte.</p>
          <p v-else class="-mt-2 text-xs text-muted-foreground">A renovação sai 5 dias antes de cada ciclo e vence no primeiro dia dele. O dia de vencimento não vale aqui.</p>

          <div class="grid gap-3 rounded-md border p-3">
            <div class="grid gap-3 sm:grid-cols-2">
              <div class="grid content-start gap-1.5">
                <Label for="contract-discount">Desconto recorrente</Label>
                <Select v-model="form.discount_type">
                  <SelectTrigger id="contract-discount">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem :value="NO_DISCOUNT">Nenhum</SelectItem>
                    <SelectItem value="percent">Percentual</SelectItem>
                    <SelectItem value="fixed">Valor fixo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div v-if="form.discount_type !== NO_DISCOUNT" class="grid content-start gap-1.5">
                <Label for="contract-discount-value">{{ form.discount_type === "percent" ? "Percentual (%)" : "Valor (R$)" }}</Label>
                <Input
                  id="contract-discount-value"
                  v-model="form.discount_value"
                  type="number"
                  step="0.01"
                  min="0"
                  :max="form.discount_type === 'percent' ? 100 : undefined"
                />
                <p v-if="errorFor('discount_value')" class="text-xs text-destructive">{{ errorFor("discount_value") }}</p>
              </div>
            </div>
            <div v-if="form.discount_type !== NO_DISCOUNT" class="grid gap-3 sm:grid-cols-2">
              <div class="grid content-start gap-1.5">
                <Label for="contract-discount-until">Até <span class="font-normal text-muted-foreground">(opcional)</span></Label>
                <Input id="contract-discount-until" v-model="form.discount_until" type="date" />
                <p v-if="errorFor('discount_until')" class="text-xs text-destructive">{{ errorFor("discount_until") }}</p>
              </div>
              <div class="grid content-start gap-1.5">
                <Label for="contract-discount-reason">Motivo</Label>
                <Input id="contract-discount-reason" v-model="form.discount_reason" placeholder="Ex.: parceria" />
                <p v-if="errorFor('discount_reason')" class="text-xs text-destructive">{{ errorFor("discount_reason") }}</p>
              </div>
            </div>
            <p class="text-xs text-muted-foreground">Vale sobre o total depois da franquia. Sem data final, não acaba.</p>
          </div>

          <div class="grid gap-4 sm:grid-cols-3">
            <div class="grid content-start gap-1.5">
              <Label for="contract-ends">Encerramento <span class="font-normal text-muted-foreground">(opcional)</span></Label>
              <Input id="contract-ends" v-model="form.ends_on" type="date" />
              <p v-if="errorFor('ends_on')" class="text-xs text-destructive">{{ errorFor("ends_on") }}</p>
            </div>
            <div class="grid content-start gap-1.5 sm:col-span-2">
              <Label for="contract-notes">Observações</Label>
              <Textarea id="contract-notes" v-model="form.notes" rows="2" />
              <p v-if="errorFor('notes')" class="text-xs text-destructive">{{ errorFor("notes") }}</p>
            </div>
          </div>
        </form>

        <aside class="self-start rounded-lg border bg-muted/30 p-4 lg:sticky lg:top-0">
          <div class="mb-2 flex items-center justify-between gap-2">
            <h3 class="text-sm font-semibold">Prévia da fatura deste mês</h3>
            <Spinner v-if="previewLoading" class="size-4 text-muted-foreground" />
          </div>

          <p v-if="!previewReady" class="text-xs text-muted-foreground">
            Preencha valor fixo, início da cobrança e dia de vencimento para ver a prévia.
          </p>
          <p v-else-if="previewError" class="text-xs text-destructive">{{ previewError }}</p>
          <template v-else-if="preview">
            <p class="mb-2 text-xs text-muted-foreground">
              {{ formatDate(preview.period_start) }} a {{ formatDate(preview.period_end) }} · vence {{ formatDate(preview.due_at) }}
              <template v-if="preview.billable_days < preview.days_in_month">
                · {{ preview.billable_days }} de {{ preview.days_in_month }} dias cobrados
              </template>
            </p>
            <div class="rounded-md border bg-background" :class="previewLoading && 'opacity-60'">
              <InvoiceItemsTable
                :items="preview.items"
                :subtotal="preview.subtotal"
                :discount-total="preview.discount_total"
                :total="preview.total"
              />
            </div>
            <p v-if="preview.note" class="mt-2 text-xs text-muted-foreground">{{ preview.note }}</p>
          </template>
          <Skeleton v-else class="h-32 w-full" />
        </aside>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button type="submit" form="contract-form" :disabled="isSaving">
          <Spinner v-if="isSaving" class="size-4" />
          Salvar contrato
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { watchDebounced } from "@vueuse/core";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import InvoiceItemsTable from "@/components/billing/InvoiceItemsTable.vue";
import { useFormErrors } from "@/composables/useFormErrors";
import { extractFormErrors } from "@/lib/formErrors";
import {
  NO_DISCOUNT,
  NO_PLAN,
  applyPlanDefaults,
  contractToForm,
  formToContractInput,
  formatDate,
  planUnitPrices,
  previewInput,
  type ContractForm,
} from "@/lib/billing";
import Billing, { type BillingAccount, type BillingPlan, type BillingPreview } from "@/services/billing";

const props = defineProps<{
  open: boolean;
  account: BillingAccount | null;
  plans: BillingPlan[];
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  saved: [account: BillingAccount];
}>();

const { errorFor, handleError, clearErrors } = useFormErrors();

const form = ref<ContractForm>(contractToForm(null));
const isSaving = ref(false);
const preview = ref<BillingPreview | null>(null);
const previewLoading = ref(false);
const previewError = ref("");
let previewSeq = 0;

const contract = computed(() => props.account?.contract ?? null);
const prepaid = computed(() => form.value.billing_cycle === "prepaid");

const planOptions = computed(() => [
  { value: NO_PLAN, label: "Sem plano" },
  ...props.plans
    .filter((plan) => plan.is_active || String(plan.id) === form.value.service_id)
    .map((plan) => ({ value: String(plan.id), label: `${plan.name}${plan.is_active ? "" : " (inativo)"}` })),
]);
const selectedPlan = computed(() => props.plans.find((plan) => String(plan.id) === form.value.service_id) ?? null);
const unitPrices = computed(() => planUnitPrices(selectedPlan.value));
const previewReady = computed(() => previewInput(form.value) !== null);

const choosePlan = (value: unknown) => {
  const id = String(value ?? NO_PLAN);
  const plan = props.plans.find((item) => String(item.id) === id);
  form.value = plan ? applyPlanDefaults(form.value, plan) : { ...form.value, service_id: NO_PLAN };
};

const loadPreview = async () => {
  const account = props.account;
  const input = previewInput(form.value);
  if (!props.open || !account || !input) return;

  const seq = ++previewSeq;
  previewLoading.value = true;
  try {
    const result = await Billing.preview(account.id, input);
    if (seq !== previewSeq) return;
    preview.value = result;
    previewError.value = "";
  } catch (error) {
    if (seq !== previewSeq) return;
    const extracted = extractFormErrors(error);
    previewError.value = extracted
      ? Object.values(extracted.fieldErrors)[0] ?? extracted.generalMessage
      : "Não foi possível calcular a prévia agora.";
  } finally {
    if (seq === previewSeq) previewLoading.value = false;
  }
};

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = contractToForm(props.account?.contract ?? null);
    preview.value = null;
    previewError.value = "";
    clearErrors();
  },
);

watchDebounced(form, loadPreview, { debounce: 600, deep: true });

const removeCard = async () => {
  const account = props.account;
  if (!account) return;
  isSaving.value = true;
  try {
    const result = await Billing.forgetCard(account.id);
    toast.success(result.message);
    emit("saved", result.account);
  } catch {
    // o interceptor já avisa
  } finally {
    isSaving.value = false;
  }
};

const save = async () => {
  const account = props.account;
  if (!account) return;
  isSaving.value = true;
  clearErrors();
  try {
    const result = await Billing.saveContract(account.id, formToContractInput(form.value));
    toast("Sucesso", { description: result.message || "Contrato salvo." });
    emit("saved", result.account);
    emit("update:open", false);
  } catch (error) {
    handleError(error);
  } finally {
    isSaving.value = false;
  }
};
</script>
