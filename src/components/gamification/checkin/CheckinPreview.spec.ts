import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import CheckinPreview from "./CheckinPreview.vue";
import { CHECKIN_THEMES, type Checkin } from "@/services/gamification/checkin";

const checkin: Checkin = {
  id: 5,
  name: "Recompensa Diária",
  title: "Recompensa Diária",
  description: "Entre todos os dias",
  status: "active",
  priority: 0,
  missRule: "mark",
  onComplete: "restart",
  days: [
    { label: "", icon: "coins", iconType: "svg", image: "", highlight: false, rewards: { xp: 0, points: 10 } },
    { label: "", icon: "star", iconType: "svg", image: "", highlight: false, rewards: { xp: 0, points: 20 } },
    { label: "", icon: "trophy", iconType: "svg", image: "", highlight: true, rewards: { xp: 0, points: 150 } },
  ],
  theme: { ...CHECKIN_THEMES.default },
  autoOpen: true,
  autoOpenFrequency: "session",
  autoOpenDelay: 2,
  visibilityLevels: [],
  visibilityTagIds: [],
  excludedTagIds: [],
  startsAt: null,
  endsAt: null,
};

describe("CheckinPreview", () => {
  it("renderiza os dias e o estado de hoje", () => {
    const wrapper = mount(CheckinPreview, { props: { checkin } });

    expect(wrapper.findAll('[data-test^="day-"]')).toHaveLength(3);
    expect(wrapper.get('[data-test="day-0"]').attributes("data-state")).toBe("today");
  });

  it("avança o ciclo ao resgatar", async () => {
    const wrapper = mount(CheckinPreview, { props: { checkin } });

    await wrapper.get('[data-test="claim"]').trigger("click");

    expect(wrapper.get('[data-test="day-0"]').attributes("data-state")).toBe("claimed");
    expect(wrapper.get('[data-test="day-1"]').attributes("data-state")).toBe("today");
  });

  it("dá destaque ao dia especial", () => {
    const wrapper = mount(CheckinPreview, { props: { checkin } });

    expect(wrapper.get('[data-test="day-2"]').classes()).toContain("col-span-2");
  });
});
