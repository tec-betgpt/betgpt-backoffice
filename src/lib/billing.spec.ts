import { describe, expect, it } from "vitest";
import {
  NO_DISCOUNT,
  NO_PLAN,
  accountStatusInfo,
  applyPlanDefaults,
  contractSummary,
  contractToForm,
  formToContractInput,
  formatDate,
  formatMoney,
  itemDetail,
  paymentMethodLabel,
  planUnitPrices,
  previewInput,
  toNumber,
} from "@/lib/billing";
import type { BillingContract, BillingPlan } from "@/services/billing";

const contract: BillingContract = {
  id: 3,
  service_id: 2,
  service_name: "Plano Pro",
  monthly_fee: 1500,
  charge_usage: true,
  included_usage: 200,
  starts_on: "2026-12-01",
  courtesy_until: "2026-12-15",
  due_day: 10,
  discount_type: "percent",
  discount_value: 10,
  discount_until: "2027-02-28",
  discount_reason: "Parceria",
  ends_on: null,
  notes: null,
  suspended_at: null,
  suspension_reason: null,
};

const plan: BillingPlan = {
  id: 7,
  name: "Plano Start",
  is_active: true,
  monthly_fee: 990,
  included_usage: 100,
  price_user_project: 5,
  price_project: 50,
  price_ai_token: 0.0002,
  price_email: 0.001,
  price_sync_google_analytics: 1,
  price_sms_funnel: 0.05,
  price_percent_by_deposit: 0.5,
};

const nbsp = (value: string) => value.replace(/ /g, " ");

describe("formatação", () => {
  it("formata reais e datas sem deslocar o dia", () => {
    expect(nbsp(formatMoney(1530))).toBe("R$ 1.530,00");
    expect(nbsp(formatMoney("12.5"))).toBe("R$ 12,50");
    expect(nbsp(formatMoney(null))).toBe("R$ 0,00");
    expect(formatDate("2027-01-10")).toBe("10/01/2027");
    expect(formatDate(null)).toBe("—");
    expect(formatDate("inválida")).toBe("—");
  });

  it("detalha itens de consumo com quantidade e preço", () => {
    expect(nbsp(itemDetail({ quantity: 1250, unit_price: 0.0035 })!)).toBe("1.250 × R$ 0,0035");
    expect(itemDetail({ quantity: null, unit_price: null })).toBeNull();
  });

  it("traduz forma de pagamento", () => {
    expect(paymentMethodLabel("transfer")).toBe("Transferência");
    expect(paymentMethodLabel("asaas")).toBe("Asaas");
    expect(paymentMethodLabel(null)).toBe("—");
  });

  it("aceita vírgula como separador decimal", () => {
    expect(toNumber("10,5")).toBe(10.5);
    expect(toNumber("")).toBeNull();
    expect(toNumber("abc")).toBeNull();
  });
});

describe("accountStatusInfo", () => {
  it("mostra a data da cortesia e destaca a suspensão", () => {
    expect(accountStatusInfo({ status: "courtesy", contract })).toEqual({ label: "Cortesia até 15/12", tone: "blue" });
    expect(accountStatusInfo({ status: "suspended", contract })).toEqual({ label: "Suspensa", tone: "red" });
    expect(accountStatusInfo({ status: "scheduled", contract }).label).toBe("Começa em 01/12");
    expect(accountStatusInfo({ status: "no_contract", contract: null })).toEqual({ label: "Sem contrato", tone: "muted" });
  });
});

describe("formulário do contrato", () => {
  it("ida e volta mantém os valores do contrato", () => {
    const input = formToContractInput(contractToForm(contract));
    expect(input).toEqual({
      service_id: 2,
      billing_cycle: "monthly",
      setup_fee: 0,
      monthly_fee: 1500,
      charge_usage: true,
      included_usage: 200,
      starts_on: "2026-12-01",
      courtesy_until: "2026-12-15",
      due_day: 10,
      discount_type: "percent",
      discount_value: 10,
      discount_until: "2027-02-28",
      discount_reason: "Parceria",
      ends_on: null,
      notes: null,
    });
  });

  it("contrato pré-pago leva setup e ciclo", () => {
    const form = { ...contractToForm(contract), billing_cycle: "prepaid" as const, setup_fee: "1497" };
    const input = formToContractInput(form);
    expect(input.billing_cycle).toBe("prepaid");
    expect(input.setup_fee).toBe(1497);
  });

  it("sem desconto, zera os campos do desconto", () => {
    const form = { ...contractToForm(contract), discount_type: NO_DISCOUNT as typeof NO_DISCOUNT };
    const input = formToContractInput(form);
    expect(input.discount_type).toBeNull();
    expect(input.discount_value).toBeNull();
    expect(input.discount_reason).toBeNull();
  });

  it("contrato novo começa hoje, sem plano e vence no dia 10", () => {
    const form = contractToForm(null, new Date(2026, 10, 29, 12));
    expect(form.starts_on).toBe("2026-11-29");
    expect(form.service_id).toBe(NO_PLAN);
    expect(form.due_day).toBe("10");
    expect(formToContractInput(form).service_id).toBeNull();
  });

  it("o plano só preenche valor fixo e franquia vazios ou zerados", () => {
    const empty = { ...contractToForm(null), monthly_fee: "", included_usage: "0" };
    const filled = applyPlanDefaults(empty, plan);
    expect(filled.service_id).toBe("7");
    expect(filled.monthly_fee).toBe("990");
    expect(filled.included_usage).toBe("100");

    const typed = applyPlanDefaults({ ...empty, monthly_fee: "1200", included_usage: "50" }, plan);
    expect(typed.monthly_fee).toBe("1200");
    expect(typed.included_usage).toBe("50");
  });

  it("prévia espera o mínimo para simular", () => {
    const base = contractToForm(contract);
    expect(previewInput(base)).not.toBeNull();
    expect(previewInput({ ...base, monthly_fee: "" })).toBeNull();
    expect(previewInput({ ...base, starts_on: "" })).toBeNull();
    expect(previewInput({ ...base, due_day: "29" })).toBeNull();
    expect(previewInput({ ...base, service_id: NO_PLAN })).toBeNull();
    expect(previewInput({ ...base, service_id: NO_PLAN, charge_usage: false })).not.toBeNull();
    expect(previewInput({ ...base, discount_value: "" })).toBeNull();
  });

  it("resume o contrato para a tabela", () => {
    expect(contractSummary(null)).toBeNull();
    const summary = contractSummary(contract)!;
    expect(nbsp(summary.fee)).toBe("R$ 1.500,00/mês");
    expect(summary.usage).toBe(true);
    expect(summary.plan).toBe("Plano Pro");
  });

  it("lista os preços unitários do plano", () => {
    const prices = planUnitPrices(plan);
    expect(prices).toHaveLength(7);
    expect(nbsp(prices.find((price) => price.label === "E-mail")!.value)).toBe("R$ 0,001");
    expect(prices.find((price) => price.label === "Sobre entradas")!.value).toBe("0,5%");
    expect(planUnitPrices(null)).toEqual([]);
  });
});
