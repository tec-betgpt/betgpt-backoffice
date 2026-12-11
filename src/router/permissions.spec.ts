import { describe, expect, it } from "vitest";
import groups from "./groups";
import marketing from "./marketing";
import protection from "./protection";

const metaOf = (routes: any[], name: string): any => {
  for (const route of routes) {
    if (route.name === name) return route.meta;
    const found = route.children && metaOf(route.children, name);
    if (found) return found;
  }
  return null;
};

describe("permissões das rotas", () => {
  it("lista de grupos exige a mesma permissão do menu", () => {
    expect(metaOf(groups as any, "groups").permissions).toBe("access-to-project-groups");
  });

  it("listas de proteção usam as permissões do menu", () => {
    expect(metaOf(protection as any, "protection-list-dashboard").permissions).toBe("access-to-protection-lists");
    expect(metaOf(protection as any, "protection-lists").permissions).toBe("access-to-protection-lists");
    expect(metaOf(protection as any, "protection-list-reports").permissions).toBe("protection-list-report-view");
  });

  it("Pulse tem permissão própria", () => {
    expect(metaOf(marketing as any, "marketing.site-tracking").permissions).toBe("access-to-pulse");
  });
});
