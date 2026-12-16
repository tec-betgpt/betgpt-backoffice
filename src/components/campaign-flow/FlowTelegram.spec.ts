import { describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import FlowNodeCatalogPanel from "./FlowNodeCatalogPanel.vue";
import FlowScheduleFields from "./FlowScheduleFields.vue";
import FlowTelegramFields from "./FlowTelegramFields.vue";
import type { FlowNodeTypeCatalogItem } from "@/contracts/campaignFlow";
import type { TelegramChat } from "@/contracts/telegram";

vi.mock("@/services/marketingAssets", () => ({ getMarketingAsset: vi.fn() }));

const item = (key: string, category: FlowNodeTypeCatalogItem["category"], flowMode?: FlowNodeTypeCatalogItem["flow_mode"]) =>
  ({ key, category, label: key, description: "", flow_mode: flowMode }) as FlowNodeTypeCatalogItem;

const catalog = [
  item("pix_generated", "trigger", "player"),
  item("schedule", "trigger", "schedule"),
  item("delay", "condition", "any"),
  item("send_sms", "action", "player"),
  item("send_telegram", "action", "schedule"),
];

const chat = (id: number, name: string, canPost = true) =>
  ({ id, name, can_post: canPost, bot: { id: 1, name: "Bot", username: "bot_apostando_bot" } }) as TelegramChat;

function buttonFor(wrapper: ReturnType<typeof mount>, label: string) {
  return wrapper.findAll("button").find((button) => button.text().startsWith(label))!;
}

describe("paleta da jornada", () => {
  it("com gatilho por horário, desabilita os nós de jogador", () => {
    const wrapper = mount(FlowNodeCatalogPanel, { props: { catalog, triggerTypes: ["schedule"], triggerMode: "schedule" } });

    expect(buttonFor(wrapper, "send_sms").attributes("disabled")).toBeDefined();
    expect(buttonFor(wrapper, "send_sms").text()).toContain("Precisa de jogador");
    expect(buttonFor(wrapper, "send_telegram").attributes("disabled")).toBeUndefined();
    expect(buttonFor(wrapper, "delay").attributes("disabled")).toBeUndefined();
  });

  it("com gatilho de jogador, desabilita os nós do Telegram", () => {
    const wrapper = mount(FlowNodeCatalogPanel, { props: { catalog, triggerTypes: ["pix_generated"], triggerMode: "player" } });

    expect(buttonFor(wrapper, "send_telegram").text()).toContain("Só no fluxo por horário");
    expect(buttonFor(wrapper, "send_sms").attributes("disabled")).toBeUndefined();
  });
});

describe("campos do gatilho por horário", () => {
  it("mostra os próximos disparos e marca os dias", async () => {
    const wrapper = mount(FlowScheduleFields, {
      props: { config: { mode: "interval", every_value: 6, every_unit: "minutes" }, now: new Date("2026-12-15T10:00:00-03:00") },
    });

    expect(wrapper.text()).toContain("Próximos (Brasília): 10:06 · 10:12 · 10:18");

    await wrapper.findAll("button").find((button) => button.text() === "Seg")!.trigger("click");
    expect(wrapper.emitted("update")!.at(-1)).toEqual([{ weekdays: [1] }]);
  });

  it("guarda os horários fixos ao sair do campo", async () => {
    const wrapper = mount(FlowScheduleFields, { props: { config: { mode: "times", times: [] } } });
    const input = wrapper.find("input[placeholder^='Ex.: 09:00']");

    await input.setValue("9:00, 12:30;18:00");
    expect(wrapper.emitted("update")).toBeUndefined();

    await input.trigger("blur");
    expect(wrapper.emitted("update")!.at(-1)).toEqual([{ times: ["09:00", "12:30", "18:00"] }]);
  });
});

describe("campos dos nós do Telegram", () => {
  it("escolhe os grupos e avisa quando o bot não pode postar", async () => {
    const wrapper = mount(FlowTelegramFields, {
      props: {
        nodeType: "send_telegram",
        config: { chat_ids: [1], message: "Oi" },
        chats: [chat(1, "Sinais A"), chat(2, "Sinais B", false)],
        assets: [],
        sendNodes: [],
      },
      global: { stubs: { "router-link": { template: "<a><slot /></a>" } } },
    });

    expect(wrapper.text()).toContain("O bot não pode postar aqui");

    await wrapper.findAll("input[type='checkbox']")[1].setValue(true);
    expect(wrapper.emitted("update")!.at(-1)).toEqual([{ chat_ids: [1, 2] }]);
  });

  it("responde ao envio escolhido e avisa quando ele sumiu do fluxo", async () => {
    const wrapper = mount(FlowTelegramFields, {
      props: {
        nodeType: "reply_telegram",
        config: { reply_to: "apagado", message: "GREENNNN ✅✅" },
        chats: [],
        assets: [],
        sendNodes: [{ id: "signal", label: "Enviar no Telegram" }],
      },
    });

    expect(wrapper.text()).toContain("O envio escolhido não está mais no fluxo.");

    await wrapper.find("select").setValue("signal");
    expect(wrapper.emitted("update")!.at(-1)).toEqual([{ reply_to: "signal" }]);
  });
});
