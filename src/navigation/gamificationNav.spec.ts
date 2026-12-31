import { describe, expect, it } from "vitest";
import { WORKSPACE_NAV } from "./registry";

const EXPECTED = [
  "gamification.games",
  "gamification.levels",
  "gamification.missions",
  "gamification.achievements",
  "gamification.checkin",
  "gamification.tournaments",
  "gamification.clans",
  "gamification.shop",
  "gamification.raffles",
  "gamification.orders",
  "gamification.notifications",
  "gamification.stats",
  "gamification.tabs",
  "gamification.profile-form",
  "gamification.settings",
];

const group = WORKSPACE_NAV.find((nav) => nav.id === "gamificacao");

describe("navegação de gamificação", () => {
  it("existe com as 15 telas na ordem", () => {
    expect(group).toBeTruthy();
    expect(group!.items).toHaveLength(EXPECTED.length);

    const names = group!.items.map((item) =>
      typeof item.to === "object" && "name" in item.to ? item.to.name : null,
    );
    expect(names).toEqual(EXPECTED);
  });

  it("todas as telas exigem a permissão do módulo", () => {
    for (const item of group!.items) {
      expect(item.perm).toContain("access-to-gamification");
    }
  });
});
