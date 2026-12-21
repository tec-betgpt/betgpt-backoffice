import { describe, expect, it } from "vitest";
import { hideCpf, maskCnpj, maskCpf, maskPhone, validCnpj, validCpf } from "./brDocuments";

describe("documentos brasileiros", () => {
  it("valida CNPJ pelos dígitos verificadores", () => {
    expect(validCnpj("11.222.333/0001-81")).toBe(true);
    expect(validCnpj("11.222.333/0001-82")).toBe(false);
    expect(validCnpj("11111111111111")).toBe(false);
  });

  it("valida CPF pelos dígitos verificadores", () => {
    expect(validCpf("529.982.247-25")).toBe(true);
    expect(validCpf("529.982.247-24")).toBe(false);
    expect(validCpf("000.000.000-00")).toBe(false);
  });

  it("formata enquanto digita", () => {
    expect(maskCnpj("11222333000181")).toBe("11.222.333/0001-81");
    expect(maskCpf("52998224725")).toBe("529.982.247-25");
    expect(maskPhone("11987654321")).toBe("(11) 98765-4321");
    expect(maskPhone("1134567890")).toBe("(11) 3456-7890");
    expect(hideCpf("52998224725")).toBe("***.982.247-**");
  });
});
