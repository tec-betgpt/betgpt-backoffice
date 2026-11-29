export const PAID_INVOICE_STATUSES = ["RECEIVED", "CONFIRMED", "RECEIVED_IN_CASH", "PAID_MANUALLY"];
export const UNPAID_INVOICE_STATUSES = ["PENDING", "OVERDUE"];

export const DUE_NOTICE_WINDOW_DAYS = 7;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export type InvoiceStatusTone = "amber" | "red" | "green" | "muted";

export const INVOICE_STATUS_CLASSES: Record<InvoiceStatusTone, string> = {
  amber: "border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-400",
  red: "border-red-500/40 bg-red-500/15 text-red-600 dark:text-red-400",
  green: "border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  muted: "text-muted-foreground",
};

export type InvoiceState = "open" | "overdue" | "paid" | "canceled";

const STATE_INFO: Record<InvoiceState, { label: string; tone: InvoiceStatusTone }> = {
  open: { label: "Em aberto", tone: "amber" },
  overdue: { label: "Vencida", tone: "red" },
  paid: { label: "Paga", tone: "green" },
  canceled: { label: "Cancelada", tone: "muted" },
};

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Vencimento só com data vale até o fim do dia, no horário local. */
export function dueTime(dueAt: string): number {
  const match = DATE_ONLY.exec(dueAt);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 23, 59, 59, 999).getTime();
  }
  return new Date(dueAt).getTime();
}

export function isInvoicePaid(status?: string | null): boolean {
  return PAID_INVOICE_STATUSES.includes(status ?? "");
}

export function isInvoiceOverdue(
  invoice: { status?: string | null; due_at?: string | null },
  now: Date = new Date(),
): boolean {
  if (!UNPAID_INVOICE_STATUSES.includes(invoice.status ?? "")) return false;
  if (invoice.status === "OVERDUE") return true;

  return !!invoice.due_at && dueTime(invoice.due_at) <= now.getTime();
}

export function invoiceStatusInfo(
  invoice: { status?: string | null; due_at?: string | null },
  now: Date = new Date(),
): { label: string; tone: InvoiceStatusTone } {
  if (isInvoicePaid(invoice.status)) return { label: "Paga", tone: "green" };
  if (isInvoiceOverdue(invoice, now)) return { label: "Vencida", tone: "red" };
  if (invoice.status === "PENDING") return { label: "Pendente", tone: "amber" };
  if (invoice.status === "CANCELED") return { label: "Cancelada", tone: "muted" };

  return { label: invoice.status || "-", tone: "muted" };
}

/** Situação pela `state` da API; sem ela, cai no status do Asaas. */
export function invoiceStateInfo(
  invoice: { state?: string | null; status?: string | null; due_at?: string | null },
  now: Date = new Date(),
): { label: string; tone: InvoiceStatusTone } {
  const info = invoice.state ? STATE_INFO[invoice.state as InvoiceState] : undefined;
  return info ?? invoiceStatusInfo(invoice, now);
}

export function isInvoiceSettled(invoice: { state?: string | null; status?: string | null }): boolean {
  if (invoice.state) return invoice.state === "paid" || invoice.state === "canceled";
  return isInvoicePaid(invoice.status) || invoice.status === "CANCELED";
}

export function overdueLabel(days?: number | null): string | null {
  if (!days || days <= 0) return null;
  return `há ${days} ${days === 1 ? "dia" : "dias"}`;
}

const plural = (value: number, singular: string, pluralForm: string) =>
  `${value} ${value === 1 ? singular : pluralForm}`;

/** Duração no formato do aviso: "2 dias 4 horas", "5 horas 12 minutos", "8 minutos". */
export function formatDueDistance(ms: number): string {
  const abs = Math.abs(ms);
  const days = Math.floor(abs / DAY);
  const hours = Math.floor((abs % DAY) / HOUR);
  const minutes = Math.floor((abs % HOUR) / 60000);

  if (days > 0) {
    return hours > 0
      ? `${plural(days, "dia", "dias")} ${plural(hours, "hora", "horas")}`
      : plural(days, "dia", "dias");
  }

  if (hours > 0) {
    return minutes > 0
      ? `${plural(hours, "hora", "horas")} ${plural(minutes, "minuto", "minutos")}`
      : plural(hours, "hora", "horas");
  }

  return plural(Math.max(minutes, 1), "minuto", "minutos");
}

/** Estado do aviso da Home: null quando o vencimento ainda está fora da janela. */
export function dueNoticeState(
  dueAt: string | null | undefined,
  now: Date = new Date(),
  windowDays = DUE_NOTICE_WINDOW_DAYS,
): { overdue: boolean; distance: string } | null {
  if (!dueAt) return null;

  const diff = dueTime(dueAt) - now.getTime();
  if (Number.isNaN(diff) || diff > windowDays * DAY) return null;

  return { overdue: diff <= 0, distance: formatDueDistance(diff) };
}
