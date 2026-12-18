import { describe, expect, it } from "vitest";
import {
  buildWeekDailyClicks,
  buildWeeklyCumulativeClicks,
} from "@/components/link-engine/historyChart";

describe("buildWeeklyCumulativeClicks", () => {
  it("monta as últimas 8 semanas (domingo a sábado) com acumulado", () => {
    const weekly = buildWeeklyCumulativeClicks(
      [
        { date: "2026-09-12", clicks: 100 },
        { date: "2026-09-13", clicks: 2 },
        { date: "2026-09-19", clicks: 3 },
        { date: "2026-09-20", clicks: 5 },
        { date: "2026-11-01", clicks: 7 },
        { date: "2026-11-03", clicks: 1 },
        { date: "2026-11-08", clicks: 9 },
      ],
      new Date("2026-11-04T10:00:00"),
    );

    expect(weekly.map((item) => item.label)).toEqual([
      "13/09",
      "20/09",
      "27/09",
      "04/10",
      "11/10",
      "18/10",
      "25/10",
      "01/11",
    ]);
    expect(weekly.map((item) => item.startDate)).toEqual([
      "2026-09-13",
      "2026-09-20",
      "2026-09-27",
      "2026-10-04",
      "2026-10-11",
      "2026-10-18",
      "2026-10-25",
      "2026-11-01",
    ]);
    expect(weekly[0].endDate).toBe("2026-09-19");
    expect(weekly[7].endDate).toBe("2026-11-07");
    expect(weekly.map((item) => item.clicks)).toEqual([5, 5, 0, 0, 0, 0, 0, 8]);
    expect(weekly.map((item) => item.cumulative)).toEqual([
      5, 10, 10, 10, 10, 10, 10, 18,
    ]);
    expect(weekly.map((item) => item.isCurrentWeek)).toEqual([
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  it("zera as semanas sem dados", () => {
    const weekly = buildWeeklyCumulativeClicks(
      [{ date: "2026-11-01", clicks: 3 }],
      new Date("2026-11-01T08:00:00"),
    );

    expect(weekly).toHaveLength(8);
    expect(weekly.map((item) => item.clicks)).toEqual([0, 0, 0, 0, 0, 0, 0, 3]);
    expect(weekly.map((item) => item.cumulative)).toEqual([
      0, 0, 0, 0, 0, 0, 0, 3,
    ]);
  });
});

describe("buildWeekDailyClicks", () => {
  it("monta domingo a sábado de uma semana selecionada com acumulado", () => {
    const daily = buildWeekDailyClicks(
      [
        { date: "2026-09-12", clicks: 9 },
        { date: "2026-09-13", clicks: 2 },
        { date: "2026-09-15", clicks: 5 },
        { date: "2026-09-20", clicks: 7 },
      ],
      "2026-09-13",
      new Date("2026-09-15T10:00:00"),
    );

    expect(daily.map((item) => item.label)).toEqual([
      "Dom",
      "Seg",
      "Ter",
      "Qua",
      "Qui",
      "Sex",
      "Sáb",
    ]);
    expect(daily.map((item) => item.date)).toEqual([
      "2026-09-13",
      "2026-09-14",
      "2026-09-15",
      "2026-09-16",
      "2026-09-17",
      "2026-09-18",
      "2026-09-19",
    ]);
    expect(daily.map((item) => item.clicks)).toEqual([2, 0, 5, 0, 0, 0, 0]);
    expect(daily.map((item) => item.cumulative)).toEqual([2, 2, 7, 7, 7, 7, 7]);
    expect(daily.map((item) => item.isToday)).toEqual([
      false,
      false,
      true,
      false,
      false,
      false,
      false,
    ]);
  });

  it("retorna vazio para uma data de início inválida", () => {
    expect(buildWeekDailyClicks([], "inválida")).toEqual([]);
  });
});
