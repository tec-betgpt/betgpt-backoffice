import { describe, expect, it } from "vitest";
import { scheduleErrors, scheduleIsDue, scheduleNextRuns, scheduleSummary } from "./flowSchedule";

// Horário de Brasília (UTC-3).
const at = (local: string) => new Date(`${local}:00-03:00`);

describe("flowSchedule", () => {
  it("conta o intervalo a partir da meia-noite de Brasília", () => {
    const config = { mode: "interval", every_value: 6, every_unit: "minutes" };

    expect(scheduleIsDue(config, at("2026-12-15T10:00"))).toBe(true);
    expect(scheduleIsDue(config, at("2026-12-15T10:06"))).toBe(true);
    expect(scheduleIsDue(config, at("2026-12-15T10:03"))).toBe(false);
  });

  it("começa na janela e respeita os dias da semana", () => {
    const config = {
      mode: "interval", every_value: 2, every_unit: "hours",
      window_start: "09:30", window_end: "20:00", weekdays: [1, 2, 3, 4, 5],
    };

    expect(scheduleIsDue(config, at("2026-12-15T09:30"))).toBe(true);
    expect(scheduleIsDue(config, at("2026-12-15T19:30"))).toBe(true);
    expect(scheduleIsDue(config, at("2026-12-15T10:00"))).toBe(false);
    expect(scheduleIsDue(config, at("2026-12-13T09:30"))).toBe(false);
  });

  it("aceita horários fixos e janela que vira a meia-noite", () => {
    expect(scheduleIsDue({ mode: "times", times: ["08:00", "12:30"] }, at("2026-12-15T12:30"))).toBe(true);

    const night = { mode: "interval", every_value: 30, every_unit: "minutes", window_start: "22:00", window_end: "02:00" };
    expect(scheduleIsDue(night, at("2026-12-16T01:00"))).toBe(true);
    expect(scheduleIsDue(night, at("2026-12-16T03:00"))).toBe(false);
  });

  it("mostra os mesmos erros da API", () => {
    expect(scheduleErrors({ mode: "interval", every_value: 0 })).toEqual(["Informe de quanto em quanto tempo o fluxo roda (mínimo 1 minuto)."]);
    expect(scheduleErrors({ mode: "interval", every_value: 25, every_unit: "hours" })[0]).toContain("24 horas");
    expect(scheduleErrors({ mode: "times", times: ["8h"] })[0]).toContain("HH:MM");
    expect(scheduleErrors({ mode: "interval", every_value: 5, window_start: "09:00" })[0]).toContain("janela");
    expect(scheduleErrors({ mode: "interval", every_value: 6, every_unit: "minutes", window_start: null, window_end: null, weekdays: [] })).toEqual([]);
  });

  it("lista os próximos disparos e resume a configuração", () => {
    const config = { mode: "interval", every_value: 6, every_unit: "minutes" };
    const runs = scheduleNextRuns(config, at("2026-12-15T10:00"));

    expect(runs.map((run) => run.toISOString())).toEqual([
      "2026-12-15T13:06:00.000Z",
      "2026-12-15T13:12:00.000Z",
      "2026-12-15T13:18:00.000Z",
    ]);
    expect(scheduleSummary(config)).toBe("A cada 6 minutos");
    expect(scheduleSummary({ ...config, every_value: 1, every_unit: "hours", window_start: "09:00", window_end: "22:00" }))
      .toBe("A cada 1 hora, das 09:00 às 22:00");
  });
});
