import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import RewardFields from "./RewardFields.vue";

const supports = { freespin: true, bonus: true, realBalance: true, coupon: true };

function last(wrapper: ReturnType<typeof mount>) {
  return wrapper.emitted("update:modelValue")?.at(-1)?.[0] as Record<string, any>;
}

describe("RewardFields", () => {
  it("mostra XP e Pontos sempre", () => {
    const wrapper = mount(RewardFields, {
      props: { modelValue: { xp: 50, points: 100 }, provider: "itech", supports },
    });

    expect(wrapper.text()).toContain("XP");
    expect(wrapper.text()).toContain("Pontos");
    expect(wrapper.get('[data-test="xp"]').element).toHaveProperty("value", "50");
  });

  it("ao ligar bônus revela o valor e emite outplayBonus com rollover 100", async () => {
    const wrapper = mount(RewardFields, {
      props: { modelValue: { xp: 0, points: 0 }, provider: "itech", supports },
    });

    await wrapper.get('[data-test="bonus-toggle"]').trigger("click");
    const amount = wrapper.get('[data-test="bonus-amount"]');
    await amount.setValue("25");

    expect(last(wrapper).outplayBonus).toMatchObject({
      amount: 25,
      currency: "BRL",
      wageringMultiplier: 100,
    });
  });

  it("desligar bônus remove o bloco do payload", async () => {
    const wrapper = mount(RewardFields, {
      props: {
        modelValue: {
          xp: 0,
          points: 0,
          outplayBonus: {
            amount: 10,
            currency: "BRL",
            programId: "",
            expiryDays: 15,
            promotionId: "",
            promotionName: "",
            maxBetPerRound: 0,
            wageringMultiplier: 100,
            contributionPercent: 100,
            replaceActiveBonuses: false,
          },
        },
        provider: "itech",
        supports,
      },
    });

    await wrapper.get('[data-test="bonus-toggle"]').trigger("click");

    expect(last(wrapper).outplayBonus).toBeNull();
  });

  it("esconde tipos não suportados pelo provedor", () => {
    const wrapper = mount(RewardFields, {
      props: {
        modelValue: { xp: 0, points: 0 },
        provider: "itech",
        supports: { freespin: false, bonus: false, realBalance: false, coupon: false },
      },
    });

    expect(wrapper.find('[data-test="bonus-toggle"]').exists()).toBe(false);
  });
});
