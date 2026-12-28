import { describe, expect, it } from "vitest";
import governance from "@/router/governance";
import { ADMIN_NAV, WORKSPACE_NAV, areaOfRoute } from "./registry";

const governanceChildren = (governance as any)[0].children;

describe("tela admin de uso do MCP", () => {
  it("registra a rota admin.mcp restrita ao proprietário", () => {
    const route = governanceChildren.find((item: any) => item.name === "admin.mcp");

    expect(route).toBeTruthy();
    expect(route.path).toBe("mcp");
    expect(route.meta.permissions).toBeUndefined();
    expect(route.meta.anyRole).toEqual(["member-proprietor"]);
    expect(route.meta.roles).toBe("member");
    expect(areaOfRoute("admin.mcp")).toBe("admin");
  });

  it("aparece em IA e conteúdo no Admin apenas para proprietário", () => {
    const group = ADMIN_NAV.find((item) => item.id === "ia");
    const item = group?.items.find((navItem) => navItem.id === "mcp-usage");

    expect(group?.label).toBe("IA e conteúdo");
    expect(item?.label).toBe("Uso do MCP");
    expect(item?.to).toEqual({ name: "admin.mcp" });
    expect(item?.roles).toEqual(["member-proprietor"]);
  });

  it("mantém a tela de MCP do workspace separada", () => {
    expect(areaOfRoute("mcp")).toBe("workspace");
    const workspaceItem = WORKSPACE_NAV.flatMap((group) => group.items).find(
      (item) => typeof item.to === "object" && item.to.name === "mcp",
    );
    expect(workspaceItem?.label).toBe("MCP");
  });
});
