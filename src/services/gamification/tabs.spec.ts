import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/base";
import { tabs } from "./tabs";

describe("tabs service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.post).mockReset();
    vi.mocked(api.put).mockReset();
    vi.mocked(api.delete).mockReset();
  });

  it("lista abas", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { tabs: [] } } as never);
    await expect(tabs.index("project_207")).resolves.toMatchObject({ tabs: [] });
    expect(api.get).toHaveBeenCalledWith("/gamification/widget-tabs", { params: { filter_id: "project_207" } });
  });

  it("reordena enviando ids", async () => {
    await tabs.reorder("project_207", [3, 1, 2]);
    expect(api.put).toHaveBeenCalledWith("/gamification/widget-tabs/order", {
      filter_id: "project_207",
      ids: [3, 1, 2],
    });
  });

  it("gera conteúdo com IA", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { html: "<p>ok</p>" } } as never);
    await expect(tabs.generate("project_207", "Regras", "fale sobre apostas")).resolves.toBe("<p>ok</p>");
    expect(api.post).toHaveBeenCalledWith("/gamification/widget-tabs/generate", {
      filter_id: "project_207",
      title: "Regras",
      prompt: "fale sobre apostas",
    });
  });
});

import { sanitizeHtml } from "./tabs";

describe("sanitizeHtml", () => {
  it("remove script e eventos inline", () => {
    expect(sanitizeHtml('<p onclick="x()">ok</p><script>alert(1)</script>')).toBe("<p>ok</p>");
  });

  it("bloqueia javascript: em links, inclusive com caracteres de controle", () => {
    expect(sanitizeHtml('<a href="javascript:x">x</a>')).toBe("<a>x</a>");
    expect(sanitizeHtml('<a href="java&#10;script:alert(1)">x</a>')).toBe("<a>x</a>");
    expect(sanitizeHtml('<a href="https://x/y">ok</a>')).toBe('<a href="https://x/y">ok</a>');
  });

  it("mantém imagens https e estilo permitido", () => {
    expect(sanitizeHtml('<img src="https://x/y.png"><span style="color:red">a</span>')).toBe(
      '<img src="https://x/y.png"><span style="color:red">a</span>',
    );
  });
});
