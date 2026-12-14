import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import MissionCard from "./MissionCard.vue";
import type { Mission } from "@/services/gamification/missions";

const mission = {
  id: 12,
  name: "Maratonista de Apostas",
  description: "Faça 10 apostas em 24 horas",
  icon: "🚀",
  image: null,
  type: "recurring_daily",
  active: true,
  featured: false,
  sortOrder: 0,
  triggerEvent: "bet",
  targetValue: 10,
  progressType: "count",
  minValue: 0,
  objectives: [],
  requiresOptIn: false,
  ctaLabel: null,
  rewardXp: 90,
  rewardPoints: 180,
  rewardBadgeId: null,
  rewardCustom: null,
  validFrom: null,
  validUntil: null,
  visibilityLevels: [1, 2],
  participationLevels: [1, 2],
  visibilityTagIds: [],
  participationTagIds: [],
  requiredMissionIds: [],
  requiredMissionsMode: "all",
  hideWhenLocked: false,
  lockedDescription: null,
} as unknown as Mission;

const levels = [
  { level: 1, name: "Bronze", color: "#cd7f32" },
  { level: 2, name: "Prata", color: "#c0c0c0" },
];

describe("MissionCard", () => {
  it("mostra tipo, meta, escopo e contagem de leads", () => {
    const wrapper = mount(MissionCard, {
      props: {
        mission,
        levels,
        counts: { completed: 21567, inProgress: 2911 },
        canManage: true,
      },
    });

    expect(wrapper.text()).toContain("Diária");
    expect(wrapper.text()).toContain("10x");
    expect(wrapper.text()).toContain("Bronze, Prata");
    expect(wrapper.text()).toContain("21567 completaram");
    expect(wrapper.text()).toContain("2911 em andamento");
  });

  it("emite ações de editar, duplicar e ver leads", async () => {
    const wrapper = mount(MissionCard, {
      props: { mission, levels, counts: { completed: 0, inProgress: 0 }, canManage: true },
    });

    await wrapper.get('[data-test="edit-mission"]').trigger("click");
    await wrapper.get('[data-test="duplicate-mission"]').trigger("click");
    await wrapper.get('[data-test="leads-mission"]').trigger("click");

    expect(wrapper.emitted("edit")).toHaveLength(1);
    expect(wrapper.emitted("duplicate")).toHaveLength(1);
    expect(wrapper.emitted("leads")).toHaveLength(1);
  });
});
