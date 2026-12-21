import moment from "moment";
import currencyFilter from "@/filters/currencyFilter";
import { INVOICE_STATUS_CLASSES, type InvoiceStatusTone } from "@/lib/invoiceStatus";
import type {
  AccountStatus,
  BillingAccount,
  BillingContract,
  BillingCycle,
  BillingPlan,
  ContractInput,
  DiscountType,
  InvoiceItem,
  InvoiceItemKind,
  ManualPaymentMethod,
} from "@/services/billing";

export type BillingTone = InvoiceStatusTone | "blue";

export const BILLING_TONE_CLASSES: Record<BillingTone, string> = {
  ...INVOICE_STATUS_CLASSES,
  blue: "border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-400",
};

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

export const formatMoney = (value: unknown): string => currencyFilter(Number(value ?? 0) || 0);

export const formatUnitPrice = (value: unknown): string =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 6,
  }).format(Number(value ?? 0) || 0);

export const formatQuantity = (value: unknown): string =>
  new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 }).format(Number(value ?? 0) || 0);

export function formatDate(value?: string | null, format = "DD/MM/YYYY"): string {
  if (!value) return "—";
  const date = DATE_ONLY.test(value) ? moment(value, "YYYY-MM-DD", true) : moment(value);
  return date.isValid() ? date.format(format) : "—";
}

export const formatShortDate = (value?: string | null) => formatDate(value, "DD/MM");
export const formatDateTime = (value?: string | null) => formatDate(value, "DD/MM/YYYY [às] HH:mm");

export const todayIso = (now: Date = new Date()) => moment(now).format("YYYY-MM-DD");

export const ACCOUNT_STATUS_OPTIONS: { value: AccountStatus; label: string }[] = [
  { value: "active", label: "Ativa" },
  { value: "courtesy", label: "Em cortesia" },
  { value: "scheduled", label: "Agendada" },
  { value: "awaiting_setup", label: "Aguardando setup" },
  { value: "suspended", label: "Suspensa" },
  { value: "ended", label: "Encerrada" },
  { value: "no_contract", label: "Sem contrato" },
];

export function accountStatusInfo(
  account: Pick<BillingAccount, "status" | "contract">,
): { label: string; tone: BillingTone } {
  const contract = account.contract;
  switch (account.status) {
    case "active":
      return { label: "Ativa", tone: "green" };
    case "courtesy":
      return {
        label: contract?.courtesy_until ? `Cortesia até ${formatShortDate(contract.courtesy_until)}` : "Em cortesia",
        tone: "blue",
      };
    case "scheduled":
      return {
        label: contract?.starts_on ? `Começa em ${formatShortDate(contract.starts_on)}` : "Agendada",
        tone: "blue",
      };
    case "awaiting_setup":
      return { label: "Aguardando setup", tone: "amber" };
    case "suspended":
      return { label: "Suspensa", tone: "red" };
    case "ended":
      return { label: "Encerrada", tone: "muted" };
    default:
      return { label: "Sem contrato", tone: "muted" };
  }
}

export const PAYMENT_METHOD_OPTIONS: { value: ManualPaymentMethod; label: string }[] = [
  { value: "pix", label: "PIX" },
  { value: "transfer", label: "Transferência" },
  { value: "boleto", label: "Boleto" },
  { value: "card", label: "Cartão" },
  { value: "cash", label: "Dinheiro" },
  { value: "other", label: "Outro" },
];

export function paymentMethodLabel(method?: string | null): string {
  if (!method) return "—";
  if (method === "asaas") return "Asaas";
  return PAYMENT_METHOD_OPTIONS.find((option) => option.value === method)?.label ?? method;
}

export const ITEM_KIND_LABELS: Record<InvoiceItemKind, string> = {
  monthly_fee: "Mensalidade",
  setup_fee: "Setup",
  usage: "Consumo",
  allowance: "Franquia",
  discount: "Desconto",
  adjustment: "Ajuste",
};

/** "1.250 × R$ 0,0035" para itens de consumo. */
export function itemDetail(item: Pick<InvoiceItem, "quantity" | "unit_price">): string | null {
  if (item.quantity === null || item.quantity === undefined) return null;
  if (item.unit_price === null || item.unit_price === undefined) return null;
  return `${formatQuantity(item.quantity)} × ${formatUnitPrice(item.unit_price)}`;
}

export const PLAN_PRICE_FIELDS: { key: keyof BillingPlan; label: string; percent?: boolean }[] = [
  { key: "price_project", label: "Projeto" },
  { key: "price_user_project", label: "Usuário por projeto" },
  { key: "price_ai_token", label: "Token de IA" },
  { key: "price_email", label: "E-mail" },
  { key: "price_sync_google_analytics", label: "Sincronização Google Analytics" },
  { key: "price_sms_funnel", label: "SMS Funnel" },
  { key: "price_percent_by_deposit", label: "Sobre entradas", percent: true },
];

export function planUnitPrices(plan: BillingPlan | null | undefined): { label: string; value: string }[] {
  if (!plan) return [];
  return PLAN_PRICE_FIELDS.map((field) => {
    const raw = Number(plan[field.key] ?? 0) || 0;
    const value = field.percent
      ? `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 }).format(raw)}%`
      : formatUnitPrice(raw);
    return { label: field.label, value };
  });
}

export const NO_PLAN = "none";
export const NO_DISCOUNT = "none";

export interface ContractForm {
  service_id: string;
  billing_cycle: BillingCycle;
  setup_fee: string;
  monthly_fee: string;
  charge_usage: boolean;
  included_usage: string;
  starts_on: string;
  courtesy_until: string;
  due_day: string;
  discount_type: DiscountType | typeof NO_DISCOUNT;
  discount_value: string;
  discount_until: string;
  discount_reason: string;
  ends_on: string;
  notes: string;
}

const text = (value: unknown) => (value === null || value === undefined ? "" : String(value));

export function contractToForm(contract: BillingContract | null, now: Date = new Date()): ContractForm {
  if (!contract) {
    return {
      service_id: NO_PLAN,
      billing_cycle: "monthly",
      setup_fee: "",
      monthly_fee: "",
      charge_usage: false,
      included_usage: "",
      starts_on: todayIso(now),
      courtesy_until: "",
      due_day: "10",
      discount_type: NO_DISCOUNT,
      discount_value: "",
      discount_until: "",
      discount_reason: "",
      ends_on: "",
      notes: "",
    };
  }

  return {
    service_id: contract.service_id ? String(contract.service_id) : NO_PLAN,
    billing_cycle: contract.billing_cycle ?? "monthly",
    setup_fee: text(contract.setup_fee),
    monthly_fee: text(contract.monthly_fee),
    charge_usage: Boolean(contract.charge_usage),
    included_usage: text(contract.included_usage),
    starts_on: text(contract.starts_on),
    courtesy_until: text(contract.courtesy_until),
    due_day: text(contract.due_day),
    discount_type: contract.discount_type ?? NO_DISCOUNT,
    discount_value: text(contract.discount_value),
    discount_until: text(contract.discount_until),
    discount_reason: text(contract.discount_reason),
    ends_on: text(contract.ends_on),
    notes: text(contract.notes),
  };
}

export function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim().replace(",", ".");
  if (normalized === "") return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

const orNull = (value: string) => value.trim() || null;

export function formToContractInput(form: ContractForm): ContractInput {
  const hasDiscount = form.discount_type !== NO_DISCOUNT;
  const dueDay = toNumber(form.due_day);

  return {
    service_id: form.service_id && form.service_id !== NO_PLAN ? Number(form.service_id) : null,
    billing_cycle: form.billing_cycle,
    setup_fee: form.billing_cycle === "prepaid" ? toNumber(form.setup_fee) ?? 0 : 0,
    monthly_fee: toNumber(form.monthly_fee),
    charge_usage: form.charge_usage,
    included_usage: toNumber(form.included_usage),
    starts_on: orNull(form.starts_on),
    courtesy_until: orNull(form.courtesy_until),
    due_day: dueDay === null ? null : Math.trunc(dueDay),
    discount_type: hasDiscount ? (form.discount_type as DiscountType) : null,
    discount_value: hasDiscount ? toNumber(form.discount_value) : null,
    discount_until: hasDiscount ? orNull(form.discount_until) : null,
    discount_reason: hasDiscount ? orNull(form.discount_reason) : null,
    ends_on: orNull(form.ends_on),
    notes: orNull(form.notes),
  };
}

/** Escolher um plano só preenche valor fixo e franquia que ainda estão vazios ou zerados. */
export function applyPlanDefaults(form: ContractForm, plan: BillingPlan): ContractForm {
  const blank = (value: string) => !toNumber(value);
  const suggested = (value: number | null) => (value === null || value === undefined ? null : String(value));

  return {
    ...form,
    service_id: String(plan.id),
    monthly_fee: blank(form.monthly_fee) ? suggested(plan.monthly_fee) ?? form.monthly_fee : form.monthly_fee,
    setup_fee: blank(form.setup_fee) ? suggested(plan.setup_fee ?? null) ?? form.setup_fee : form.setup_fee,
    billing_cycle: plan.billing_cycle ?? form.billing_cycle,
    included_usage: blank(form.included_usage) ? suggested(plan.included_usage) ?? form.included_usage : form.included_usage,
  };
}

/** Corpo da prévia, ou null enquanto faltar o mínimo para simular. */
export function previewInput(form: ContractForm): ContractInput | null {
  const input = formToContractInput(form);
  if (input.monthly_fee === null || input.monthly_fee < 0) return null;
  if (!input.starts_on) return null;
  if (input.due_day === null || input.due_day < 1 || input.due_day > 28) return null;
  if (input.charge_usage && !input.service_id) return null;
  if (input.discount_type && input.discount_value === null) return null;
  return input;
}

export function contractSummary(contract: BillingContract | null): { fee: string; usage: boolean; plan: string | null } | null {
  if (!contract) return null;
  return {
    fee: `${formatMoney(contract.monthly_fee)}/mês`,
    usage: Boolean(contract.charge_usage),
    plan: contract.service_name,
  };
}
