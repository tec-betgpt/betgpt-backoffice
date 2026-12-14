import { describe, expect, it } from "vitest";
import { fromLocalInput, toLocalInput } from "./localDateTime";

describe("localDateTime", () => {
  it("faz roundtrip sem deslocar o horário", () => {
    const local = "2026-12-24T10:30";
    const iso = fromLocalInput(local);

    expect(iso).toBeTruthy();
    expect(toLocalInput(iso)).toBe(local);
  });

  it("preserva o instante em UTC", () => {
    expect(fromLocalInput("2026-01-01T00:00")).toBe(
      new Date(2026, 0, 1, 0, 0, 0).toISOString(),
    );
  });

  it("devolve vazio/nulo para entradas inválidas", () => {
    expect(toLocalInput(null)).toBe("");
    expect(toLocalInput("não é data")).toBe("");
    expect(fromLocalInput("")).toBeNull();
  });
});
