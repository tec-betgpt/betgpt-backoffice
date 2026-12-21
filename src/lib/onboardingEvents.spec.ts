import { describe, expect, it } from "vitest";
import { describeDevice, eventActor, eventDetails, eventLabel } from "./onboardingEvents";
import type { OnboardingEvent } from "@/services/onboarding";

const base: OnboardingEvent = {
  id: 1,
  event: "submitted",
  at: "2026-12-21T18:00:00-03:00",
  user: { id: 9, name: "Carlos Souza", email: "carlos@example.com", is_member: false },
  ip: "200.150.10.20",
  country: "BR",
  user_agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1",
  details: {},
};

describe("onboardingEvents", () => {
  it("resume o navegador e o sistema", () => {
    expect(describeDevice(base.user_agent)).toBe("Safari no iPhone");
    expect(describeDevice("Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36 Edg/131.0")).toBe("Edge no Windows");
    expect(describeDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0 Safari/537.36")).toBe("Chrome no Mac");
    expect(describeDevice(null)).toBe("");
  });

  it("diz quem fez a ação", () => {
    expect(eventActor(base)).toBe("Carlos Souza");
    expect(eventActor({ ...base, user: { ...base.user!, is_member: true } })).toBe("Carlos Souza (Elevate)");
    expect(eventActor({ ...base, event: "paid", user: null })).toBe("Asaas");
    expect(eventLabel("submitted")).toBe("Enviou o cadastro");
  });

  it("mostra a declaração, o hash e de onde veio o envio", () => {
    const rows = Object.fromEntries(
      eventDetails({
        ...base,
        details: {
          declaration: "Declaro que...",
          declaration_version: "2026-12-21",
          data: { cnpj: "11222333000181", legal_cpf: "529******25" },
          data_sha256: "abc",
          token_id: 42,
        },
      }),
    );

    expect(rows["Declaração aceita"]).toContain("versão 2026-12-21");
    expect(rows["CNPJ enviado"]).toBe("11.222.333/0001-81");
    expect(rows["CPF (mascarado)"]).toBe("529******25");
    expect(rows["IP"]).toBe("200.150.10.20 (BR)");
    expect(rows["Sessão (token)"]).toBe("#42");
  });
});
