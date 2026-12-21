import moment from "moment";
import type { OnboardingEvent } from "@/services/onboarding";
import { formatMoney } from "@/lib/billing";
import { maskCnpj } from "@/lib/brDocuments";

const LABELS: Record<string, string> = {
  requested: "Primeiro acesso configurado",
  discarded: "Primeiro acesso removido",
  viewed: "Abriu a tela do primeiro acesso",
  pix_generated: "Gerou o PIX do setup",
  card_opened: "Abriu o pagamento com cartão",
  paid: "Setup pago",
  draft_saved: "Salvou o rascunho do cadastro",
  submitted: "Enviou o cadastro",
  released: "Plataforma liberada",
  edited: "Cadastro editado pela equipe",
  reopened: "Revisão pedida ao cliente",
};

const FIELD_LABELS: Record<string, string> = {
  cnpj: "CNPJ",
  company_name: "Razão social",
  trade_name: "Nome fantasia",
  email: "E-mail",
  phone: "Número de contato",
  responsible: "Responsável",
  zip_code: "CEP",
  street: "Logradouro",
  number: "Número",
  complement: "Complemento",
  district: "Bairro",
  city: "Cidade",
  state: "UF",
  legal_name: "Representante legal",
  legal_cpf: "CPF",
  legal_rg: "RG",
  legal_email: "E-mail do representante",
  legal_phone: "Contato do representante",
};

export const eventLabel = (event: string) => LABELS[event] ?? event;

export const formatDateTime = (value?: string | null) =>
  value && moment(value).isValid() ? moment(value).format("DD/MM/YYYY HH:mm:ss") : "—";

/** Navegador e sistema em poucas palavras, a partir do user agent. */
export function describeDevice(userAgent?: string | null): string {
  if (!userAgent) return "";
  const ua = userAgent;

  const os = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android"
        : /Windows/.test(ua)
          ? "Windows"
          : /Mac OS X|Macintosh/.test(ua)
            ? "Mac"
            : /Linux/.test(ua)
              ? "Linux"
              : "";

  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\/|Opera/.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /Firefox\/|FxiOS/.test(ua)
          ? "Firefox"
          : /Chrome\/|CriOS/.test(ua)
            ? "Chrome"
            : /Safari\//.test(ua)
              ? "Safari"
              : "";

  return [browser, os].filter(Boolean).join(" no ") || "Outro navegador";
}

export function eventActor(event: OnboardingEvent): string {
  if (event.user) return event.user.is_member ? `${event.user.name} (Elevate)` : event.user.name;
  return event.event === "paid" ? "Asaas" : "Sistema";
}

/** Linhas de detalhe de cada evento, já em texto para a tela. */
export function eventDetails(event: OnboardingEvent): [string, string][] {
  const d = event.details ?? {};
  const rows: [string, string][] = [];

  if (event.event === "requested") {
    const what = [d.require_payment && "pagamento do setup", d.require_registration && "cadastro da empresa"].filter(Boolean).join(" e ");
    if (what) rows.push(["Exigido", what]);
    if (d.setup_fee != null) rows.push(["Setup", formatMoney(d.setup_fee)]);
    if (d.recurring_fee != null) rows.push(["Recorrência", formatMoney(d.recurring_fee)]);
    if (d.client?.name) rows.push(["Cliente", `${d.client.name} · ${d.client.email}`]);
  }

  if (event.event === "paid") {
    if (d.amount != null) rows.push(["Valor", formatMoney(d.amount)]);
    if (d.payment_method) rows.push(["Forma", d.payment_method]);
    if (d.card) rows.push(["Cartão", `${d.card.brand ?? ""} final ${d.card.last4 ?? "—"}`.trim()]);
    if (d.asaas_payment_id) rows.push(["Cobrança no Asaas", d.asaas_payment_id]);
  }

  if (event.event === "submitted") {
    if (d.declaration) rows.push(["Declaração aceita", `"${d.declaration}" (versão ${d.declaration_version ?? "—"})`]);
  }

  if (event.event === "edited" && Array.isArray(d.changed)) {
    rows.push(["Campos alterados", d.changed.length ? d.changed.map((f: string) => FIELD_LABELS[f] ?? f).join(", ") : "nenhum"]);
  }

  if ((event.event === "submitted" || event.event === "edited") && d.data) {
    if (d.data.cnpj) rows.push(["CNPJ enviado", maskCnpj(d.data.cnpj)]);
    if (d.data.company_name) rows.push(["Razão social", d.data.company_name]);
    if (d.data.legal_name) rows.push(["Representante", d.data.legal_name]);
    if (d.data.legal_cpf) rows.push(["CPF (mascarado)", d.data.legal_cpf]);
    if (d.data_sha256) rows.push(["Código dos dados (SHA-256)", d.data_sha256]);
  }

  if (event.ip) rows.push(["IP", event.country ? `${event.ip} (${event.country})` : event.ip]);
  if (event.user_agent) rows.push(["Navegador", event.user_agent]);
  if (d.accept_language) rows.push(["Idioma do navegador", d.accept_language]);
  if (d.token_id) rows.push(["Sessão (token)", `#${d.token_id}`]);

  return rows;
}
