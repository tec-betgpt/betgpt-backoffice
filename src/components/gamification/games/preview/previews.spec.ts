import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";
import ChestGame from "./ChestGame.vue";
import SlotGame from "./SlotGame.vue";
import ScratchGame from "./ScratchGame.vue";
import WheelGame from "./WheelGame.vue";
import CupsGame from "./CupsGame.vue";
import Multi21Game from "./Multi21Game.vue";
import GamePreviewDialog from "../GamePreviewDialog.vue";

const prizes = [
  { name: "R$5,00", value: 5, probability: 0.7 },
  { name: "R$10,00", value: 10, probability: 0.3 },
];

describe("previews dos mini-games", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("bau revela um premio ao abrir um bau", async () => {
    const wrapper = mount(ChestGame, { props: { prizes } });

    await wrapper.get('[data-test="chest-0"]').trigger("click");

    expect(wrapper.get('[data-test="result"]').text()).toMatch(/R\$5,00|R\$10,00/);
    expect(wrapper.get('[data-test="chest-1"]').attributes("disabled")).toBeDefined();
  });

  it("slot mostra resultado depois de girar", async () => {
    vi.useFakeTimers();
    const wrapper = mount(SlotGame, { props: { prizes } });

    await wrapper.get('[data-test="spin"]').trigger("click");
    vi.advanceTimersByTime(2000);
    await wrapper.vm.$nextTick();

    expect(wrapper.get('[data-test="result"]').text()).toMatch(/R\$5,00|R\$10,00/);
  });

  it("raspadinha revela o premio ao raspar tudo", async () => {
    const wrapper = mount(ScratchGame, { props: { prizes } });

    await wrapper.get('[data-test="scratch-all"]').trigger("click");

    expect(wrapper.get('[data-test="result"]').text()).toMatch(/R\$5,00|R\$10,00/);
  });

  it("roleta sorteia depois de girar", async () => {
    vi.useFakeTimers();
    const wrapper = mount(WheelGame, { props: { prizes } });

    await wrapper.get('[data-test="spin-wheel"]').trigger("click");
    vi.advanceTimersByTime(3000);
    await wrapper.vm.$nextTick();

    expect(wrapper.get('[data-test="result"]').text()).toBeTruthy();
  });

  it("copinho revela resultado ao escolher", async () => {
    const wrapper = mount(CupsGame, { props: { prizes } });

    await wrapper.get('[data-test="cup-0"]').trigger("click");

    expect(wrapper.get('[data-test="result"]').text()).toBeTruthy();
  });

  it("multi21 sorteia e revela a soma", async () => {
    const wrapper = mount(Multi21Game, { props: { prizes } });

    await wrapper.get('[data-test="play-multi21"]').trigger("click");
    await wrapper.get('[data-test="reveal-multi21"]').trigger("click");

    expect(wrapper.get('[data-test="result"]').text()).toContain("Soma");
  });

  it("dialog escolhe o componente pelo codigo do jogo", async () => {
    mount(GamePreviewDialog, {
      attachTo: document.body,
      props: {
        open: true,
        game: { code: "spin", name: "Slot Machine", description: "", icon: "", type: "spin" },
        config: {
          type: "spin",
          logoUrl: "",
          allpictures: [],
          logomultiplier: 3,
          flowOnlyMode: false,
          autoCouponMode: false,
          autoBonusMode: true,
          autoRealBalanceMode: false,
          freespinMode: false,
          prizes,
        },
      },
    });

    await vi.waitFor(() =>
      expect(document.body.querySelector('[data-test="preview-spin"]')).toBeTruthy(),
    );

    document.body.innerHTML = "";
  });
});
