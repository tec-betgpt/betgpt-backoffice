import { describe, expect, test } from "vitest";
import { normalizeLevel } from "./gamification";

describe("normalizeLevel", () => {
  test("preenche campos ausentes com defaults estáveis", () => {
    expect(normalizeLevel({ level: 2, name: "Prata", xpRequired: 150 })).toEqual({
      level: 2,
      name: "Prata",
      icon: null,
      iconImage: null,
      color: "#c0c0c0",
      xpRequired: 150,
      dailySpins: 0,
      pointsMultiplier: 1,
      xpMultiplier: 1,
    });
  });

  test("preserva campos informados", () => {
    const level = normalizeLevel({
      level: 5,
      name: "Diamante",
      icon: "💎",
      iconImage: "https://x/y.png",
      color: "#b9f2ff",
      xpRequired: 5000,
      dailySpins: 20,
      pointsMultiplier: 2.5,
      xpMultiplier: 2.5,
    });

    expect(level.icon).toBe("💎");
    expect(level.pointsMultiplier).toBe(2.5);
    expect(level.dailySpins).toBe(20);
  });
});
