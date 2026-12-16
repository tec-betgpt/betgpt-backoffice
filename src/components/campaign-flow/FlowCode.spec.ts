import { beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import FlowCodeFields from "./FlowCodeFields.vue";
import TelegramTextEditor from "@/components/marketing/telegram/TelegramTextEditor.vue";
import { flowCodeOutputs, guessCodeOutputs } from "@/lib/flowCode";
import { runFlowCode } from "@/services/campaigns";

vi.mock("@/services/campaigns", () => ({ runFlowCode: vi.fn() }));

const n8nCode = `const giros = 15;
const mensagem = "Oi";
return [{ json: { mensagem, giros } }];`;

describe("variáveis do nó de código", () => {
  it("lê as chaves do return, inclusive no formato do n8n", () => {
    expect(guessCodeOutputs("return { giros, validade: hora(), 'link': 1 }")).toEqual(["giros", "validade"]);
    expect(guessCodeOutputs(n8nCode)).toEqual(["mensagem", "giros"]);
    expect(guessCodeOutputs("const a = 1;")).toEqual([]);
  });

  it("prefere as variáveis do último teste", () => {
    const nodes = [
      { data: { nodeType: "run_code", config: { code: "return { a }", outputs: ["giros", "validade"] } } },
      { data: { nodeType: "run_code", config: { code: "return { cupom }", outputs: [] } } },
      { data: { nodeType: "send_telegram", config: {} } },
    ];

    expect(flowCodeOutputs(nodes)).toEqual(["giros", "validade", "cupom"]);
  });
});

describe("campos do nó de código", () => {
  beforeEach(() => vi.mocked(runFlowCode).mockReset());

  it("testa o código e guarda as variáveis devolvidas", async () => {
    vi.mocked(runFlowCode).mockResolvedValue({ ok: true, vars: { mensagem: "Oi", giros: "15" }, logs: ["sorteado 15"], error: null, line: null });
    const wrapper = mount(FlowCodeFields, { props: { config: { code: n8nCode }, isPlayerFlow: false } });

    expect(wrapper.text()).toContain("Variáveis: {{mensagem}}, {{giros}}");
    expect(wrapper.findAll("[data-testid='code-editor'] div div")).toHaveLength(3);

    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(runFlowCode).toHaveBeenCalledWith({ code: n8nCode, player: false });
    expect(wrapper.find("[data-testid='code-result']").text()).toContain("{{giros}}");
    expect(wrapper.text()).toContain("sorteado 15");
    expect(wrapper.emitted("update")!.at(-1)).toEqual([{ outputs: ["mensagem", "giros"] }]);
  });

  it("mostra o erro e marca a linha", async () => {
    vi.mocked(runFlowCode).mockResolvedValue({ ok: false, vars: {}, logs: [], error: "ReferenceError: foo is not defined", line: 2 });
    const wrapper = mount(FlowCodeFields, { props: { config: { code: "const a = 1;\nfoo();" } } });

    await wrapper.find("button").trigger("click");
    await flushPromises();

    expect(wrapper.text()).toContain("ReferenceError: foo is not defined (linha 2)");
    const lines = wrapper.findAll("[data-testid='code-editor'] div div");
    expect(lines[1].classes()).toContain("text-destructive");
    expect(lines[0].classes()).not.toContain("text-destructive");
  });

  it("ao editar, limpa as variáveis do teste anterior", async () => {
    const wrapper = mount(FlowCodeFields, { props: { config: { code: "return {}", outputs: ["a"] } } });

    await wrapper.find("textarea").setValue("return { b }");

    expect(wrapper.emitted("update")!.at(-1)).toEqual([{ code: "return { b }", outputs: [] }]);
  });

  it("não testa código vazio", () => {
    const wrapper = mount(FlowCodeFields, { props: { config: { code: "  " } } });

    expect(wrapper.find("button").attributes("disabled")).toBeDefined();
  });
});

describe("editor de mensagem do Telegram", () => {
  it("oferece as variáveis do código", async () => {
    const wrapper = mount(TelegramTextEditor, { props: { modelValue: "", rows: 6, extraVariables: ["giros"] } });

    const button = wrapper.findAll("button").find((item) => item.text() === "giros")!;
    await button.trigger("click");

    expect(wrapper.emitted("update:modelValue")!.at(-1)).toEqual(["{{giros}}"]);
  });
});
