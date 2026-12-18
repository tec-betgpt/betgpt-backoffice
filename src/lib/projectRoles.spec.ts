import { describe, expect, it } from "vitest";
import { rolesForProject } from "@/lib/projectRoles";

const roles = [
  { name: "client-proprietor", project_id: null, scope_access: "client" },
  { name: "gestor-de-produto", project_id: 1, scope_access: "client" },
  { name: "member-admin", project_id: null, scope_access: "member" },
];

describe("rolesForProject", () => {
  it("não oferece perfil criado em outro projeto", () => {
    expect(rolesForProject(roles, 15).map((r) => r.name)).toEqual(["client-proprietor"]);
  });

  it("oferece o perfil no projeto onde foi criado", () => {
    expect(rolesForProject(roles, 1).map((r) => r.name)).toEqual(["client-proprietor", "gestor-de-produto"]);
  });
});
