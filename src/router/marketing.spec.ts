import { describe, expect, it } from "vitest";
import routes from "./marketing";
import { areaOfRoute } from "@/navigation/registry";

const children = (routes as any)[0].children;

describe("marketing routes", () => {
  it("registra uma rota para cada canal", () => {
    const expected = {
      emails: "marketing.emails",
      inbox: "marketing.inbox",
      webpush: "marketing.webpush",
      sms: "marketing.sms",
      popups: "marketing.popups",
      callcenter: "marketing.callcenter",
      whatsapp: "marketing.whatsapp",
      rcs: "marketing.rcs",
    };

    for (const [path, name] of Object.entries(expected)) {
      const route = children.find((item: any) => item.path === path);
      expect(route, path).toBeTruthy();
      expect(route.name).toBe(name);
      expect(route.component).toBeTruthy();
      expect(route.meta.permissions).toBe("access-to-marketing");
    }
  });

  it("registra o Telegram por projeto, aberto também ao cliente", () => {
    const route = children.find((item: any) => item.path === "telegram");
    expect(route.name).toBe("marketing.telegram");
    expect(route.meta.permissions).toBe("access-to-marketing");
    expect(route.meta.roles).toBe("member|client");
    expect(areaOfRoute("marketing.telegram")).toBe("workspace");
  });

  it("redireciona as rotas SMS legadas para suas tabs", () => {
    const expected = {
      "sms/test": "test",
      "sms/lists": "lists",
      "sms/automations": "automations",
      "sms/broadcasts": "broadcasts",
      "sms/direct-send": "direct-send",
      "sms/history": "history",
    };

    for (const [path, tab] of Object.entries(expected)) {
      const route = children.find((item: any) => item.path === path);
      expect(route.redirect).toEqual({ name: "marketing.sms", query: { tab } });
    }
  });

  it("redireciona o monitor legado e libera o SMTP por perfil", () => {
    expect(children.find((item: any) => item.path === "monitor/de-campanha").redirect).toEqual({
      name: "campaign-drafts.index",
    });
    const smtp = children.find((item: any) => item.path === "campaign-mail-settings");
    expect(smtp.redirect).toBeUndefined();
    expect(smtp.meta.anyRole).toEqual(["member-proprietor", "member-admin", "member-developer"]);
    expect(areaOfRoute("campaign-mail-settings")).toBe("admin");
    expect(areaOfRoute("marketing.emails")).toBe("workspace");
  });
});
