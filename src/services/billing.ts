import api from "./base";

export type AccountStatus = "no_contract" | "awaiting_setup" | "scheduled" | "courtesy" | "active" | "suspended" | "ended";
export type InvoiceState = "open" | "overdue" | "paid" | "canceled";
export type InvoiceItemKind = "monthly_fee" | "setup_fee" | "usage" | "allowance" | "discount" | "adjustment";
export type ManualPaymentMethod = "pix" | "transfer" | "boleto" | "card" | "cash" | "other";
export type PaymentMethod = ManualPaymentMethod | "asaas";
export type DiscountType = "percent" | "fixed";

export interface BillingProjectRef {
  id: number;
  name: string;
}

export type BillingCycle = "monthly" | "prepaid";

export interface BillingContract {
  id: number;
  service_id: number | null;
  service_name: string | null;
  monthly_fee: number;
  setup_fee?: number;
  billing_cycle?: BillingCycle;
  cycle_anchor_on?: string | null;
  next_renewal_on?: string | null;
  saved_card?: { brand: string | null; last4: string | null; saved_at: string | null } | null;
  charge_usage: boolean;
  included_usage: number | null;
  starts_on: string;
  courtesy_until: string | null;
  due_day: number;
  discount_type: DiscountType | null;
  discount_value: number | null;
  discount_until: string | null;
  discount_reason: string | null;
  ends_on: string | null;
  notes: string | null;
  suspended_at: string | null;
  suspension_reason: string | null;
}

export interface ContractInput {
  service_id: number | null;
  monthly_fee: number | null;
  setup_fee?: number | null;
  billing_cycle?: BillingCycle;
  charge_usage: boolean;
  included_usage: number | null;
  starts_on: string | null;
  courtesy_until: string | null;
  due_day: number | null;
  discount_type: DiscountType | null;
  discount_value: number | null;
  discount_until: string | null;
  discount_reason: string | null;
  ends_on: string | null;
  notes: string | null;
}

export interface BillingAccount {
  id: number;
  name: string;
  email: string;
  is_member: boolean;
  document_number: string | null;
  has_asaas_customer: boolean;
  projects: BillingProjectRef[];
  contract: BillingContract | null;
  status: AccountStatus;
  open_amount: number;
  overdue_amount: number;
  next_due_at: string | null;
}

export interface BillingPlan {
  id: number;
  name: string;
  is_active: boolean | number;
  monthly_fee: number | null;
  setup_fee?: number | null;
  billing_cycle?: BillingCycle;
  included_usage: number | null;
  price_user_project: number | null;
  price_project: number | null;
  price_ai_token: number | null;
  price_email: number | null;
  price_sync_google_analytics: number | null;
  price_sms_funnel: number | null;
  price_percent_by_deposit: number | null;
}

export interface InvoiceItem {
  id?: number;
  kind: InvoiceItemKind;
  description: string;
  resource: string | null;
  quantity: number | null;
  unit_price: number | null;
  amount: number;
  manual?: boolean;
  created_by_name?: string | null;
}

export interface InvoiceAccountRef {
  id: number;
  name: string;
  email: string;
}

export interface InvoiceListItem {
  id: number;
  hash: string;
  name: string;
  kind: string;
  account: InvoiceAccountRef | null;
  period_started_at: string | null;
  period_ended_at: string | null;
  issued_at: string | null;
  due_at: string | null;
  amount: number;
  subtotal: number;
  discount_total: number;
  status: string;
  state: InvoiceState;
  days_overdue: number;
  paid_at: string | null;
  payment_method: PaymentMethod | null;
  canceled_at: string | null;
}

export interface InvoiceHistoryEntry {
  at: string;
  description: string;
  causer_name: string | null;
  properties: Record<string, unknown>;
}

export interface InvoiceDetail extends InvoiceListItem {
  items: InvoiceItem[];
  payment_note: string | null;
  paid_by_name: string | null;
  cancel_reason: string | null;
  trust_released_at: string | null;
  editable: boolean;
  history: InvoiceHistoryEntry[];
}

/** Fatura vista pelo cliente (`/invoices`). */
export interface ClientInvoice extends InvoiceListItem {
  items?: InvoiceItem[];
  can_trust_release?: boolean;
  is_paid?: boolean;
  trust_released_at?: string | null;
}

export interface BillingPreview {
  period_start: string;
  period_end: string;
  due_at: string;
  billable_days: number;
  days_in_month: number;
  items: InvoiceItem[];
  subtotal: number;
  discount_total: number;
  total: number;
  note: string | null;
}

export interface PageMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface Paginated<T> {
  data: T[];
  meta: PageMeta;
}

export interface InvoiceSummary {
  open_amount: number;
  overdue_amount: number;
  received_this_month: number;
}

export interface OwnerCandidate {
  id: number;
  name: string;
  email: string;
}

export interface ProjectOwner {
  project_id: number;
  project_name: string;
  owner: (OwnerCandidate & { is_member: boolean }) | null;
}

export interface AccountFilters {
  search?: string;
  status?: AccountStatus;
  page?: number;
  per_page?: number;
}

export interface InvoiceFilters {
  state?: InvoiceState;
  user_id?: number;
  search?: string;
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
}

export interface ManualInvoiceInput {
  due_at: string;
  name?: string;
  items: { description: string; amount: number }[];
}

export interface InvoiceItemInput {
  kind: "discount" | "adjustment";
  description: string;
  amount: number;
}

export interface MarkPaidInput {
  paid_at: string;
  method: ManualPaymentMethod;
  note?: string;
}

const EMPTY_META: PageMeta = { current_page: 1, last_page: 1, per_page: 0, total: 0 };

const invoiceResult = (data: any) => ({ message: data.message as string, invoice: data.data as InvoiceDetail });
const accountResult = (data: any) => ({ message: data.message as string, account: data.data as BillingAccount });

export default {
  async accounts(params: AccountFilters = {}): Promise<Paginated<BillingAccount>> {
    const { data } = await api.get("/admin/billing/accounts", { params });
    return { data: data.data ?? [], meta: data.meta ?? EMPTY_META };
  },

  async plans(): Promise<BillingPlan[]> {
    const { data } = await api.get("/admin/billing/plans");
    return data.data ?? [];
  },

  async saveContract(userId: number, body: ContractInput) {
    const { data } = await api.put(`/admin/billing/accounts/${userId}/contract`, body);
    return accountResult(data);
  },

  /** Simula a fatura sem salvar. Sem toast global: a prévia mostra o próprio erro. */
  async preview(userId: number, body: ContractInput | null = null, month?: string): Promise<BillingPreview> {
    const { data } = await api.post(`/admin/billing/accounts/${userId}/preview`, body ?? {}, {
      params: month ? { month } : {},
      silent: true,
    });
    return data.data;
  },

  async generate(userId: number): Promise<{ message: string; created: number }> {
    const { data } = await api.post(`/admin/billing/accounts/${userId}/generate`);
    return { message: data.message, created: Number(data.data?.created ?? 0) };
  },

  async suspend(userId: number, reason?: string) {
    const { data } = await api.post(`/admin/billing/accounts/${userId}/suspend`, reason ? { reason } : {});
    return accountResult(data);
  },

  async forgetCard(userId: number) {
    const { data } = await api.delete(`/admin/billing/accounts/${userId}/card`);
    return accountResult(data);
  },

  async reactivate(userId: number) {
    const { data } = await api.post(`/admin/billing/accounts/${userId}/reactivate`);
    return accountResult(data);
  },

  async createInvoice(userId: number, body: ManualInvoiceInput) {
    const { data } = await api.post(`/admin/billing/accounts/${userId}/invoices`, body);
    return invoiceResult(data);
  },

  async invoices(params: InvoiceFilters = {}): Promise<Paginated<InvoiceListItem> & { summary: InvoiceSummary | null }> {
    const { data } = await api.get("/admin/billing/invoices", { params });
    return { data: data.data ?? [], meta: data.meta ?? EMPTY_META, summary: data.summary ?? null };
  },

  async invoice(id: number | string): Promise<InvoiceDetail> {
    const { data } = await api.get(`/admin/billing/invoices/${id}`);
    return data.data;
  },

  async addItem(id: number, body: InvoiceItemInput) {
    const { data } = await api.post(`/admin/billing/invoices/${id}/items`, body);
    return invoiceResult(data);
  },

  async removeItem(id: number, itemId: number) {
    const { data } = await api.delete(`/admin/billing/invoices/${id}/items/${itemId}`);
    return invoiceResult(data);
  },

  async changeDueDate(id: number, dueAt: string) {
    const { data } = await api.patch(`/admin/billing/invoices/${id}/due-date`, { due_at: dueAt });
    return invoiceResult(data);
  },

  async markPaid(id: number, body: MarkPaidInput) {
    const { data } = await api.post(`/admin/billing/invoices/${id}/mark-paid`, body);
    return invoiceResult(data);
  },

  async cancel(id: number, reason: string) {
    const { data } = await api.post(`/admin/billing/invoices/${id}/cancel`, { reason });
    return invoiceResult(data);
  },

  async resend(id: number): Promise<string> {
    const { data } = await api.post(`/admin/billing/invoices/${id}/resend`);
    return data.message;
  },

  async ownerCandidates(search = ""): Promise<OwnerCandidate[]> {
    const { data } = await api.get("/admin/billing/owner-candidates", { params: search ? { search } : {} });
    return data.data ?? [];
  },

  async projectOwner(projectId: number): Promise<ProjectOwner> {
    const { data } = await api.get(`/admin/billing/projects/${projectId}/owner`);
    return data.data;
  },

  async setProjectOwner(projectId: number, userId: number): Promise<{ message: string; owner: ProjectOwner }> {
    const { data } = await api.patch(`/admin/billing/projects/${projectId}/owner`, { user_id: userId });
    return { message: data.message, owner: data.data };
  },
};
