import { describe, expect, it } from "vitest";
import { applyTemplateFunctions, seededRandomInt, templateFunctionErrors } from "./templateFunctions";

describe("templateFunctions", () => {
  it("sorteia e repete o valor nomeado", () => {
    const named: Record<string, string> = {};
    const body = applyTemplateFunctions("Jogadas: {{sortear:giros=7, 8, 10}} | {{ giros }}", {
      randomInt: (_min, max) => max,
      named,
    });

    expect(body).toBe("Jogadas: 10 | 10");
    expect(named).toEqual({ giros: "10" });
  });

  it("formata hora e data em São Paulo", () => {
    const now = new Date("2026-12-15T23:58:00Z");
    expect(applyTemplateFunctions("{{hora}} | {{hora:+5min}} | {{hora:+2h}} | {{data}} | {{data:+1d}}", { now })).toBe(
      "20:58 | 21:03 | 22:58 | 15/12 | 16/12",
    );
  });

  it("usa os limites do número e mantém o sorteio estável com a mesma semente", () => {
    expect(applyTemplateFunctions("{{numero:5-9}}", { randomInt: (min) => min })).toBe("5");

    const template = "{{sortear:a,b,c,d,e,f}} {{numero:1-1000}}";
    expect(applyTemplateFunctions(template, { randomInt: seededRandomInt(7) })).toBe(
      applyTemplateFunctions(template, { randomInt: seededRandomInt(7) }),
    );
  });

  it("deixa chamadas inválidas como estão e explica o erro", () => {
    const template = "{{sortear:}} {{numero:9-1}} {{hora:+5x}} {{sortear:link=1,2}} {{numero:abc}}";

    expect(applyTemplateFunctions(template)).toBe(template);

    const errors = templateFunctionErrors(template);
    expect(errors).toHaveLength(5);
    expect(errors[0]).toContain("{{sortear:7,8,10}}");
    expect(errors[1]).toContain("mínimo é maior");
    expect(errors[2]).toContain("{{hora:+5min}}");
    expect(errors[3]).toContain('"link"');
    expect(errors[4]).toContain("{{numero:1-100}}");
    expect(templateFunctionErrors("Olá {{first_name}}, até {{hora:+5min}}")).toEqual([]);
  });
});
