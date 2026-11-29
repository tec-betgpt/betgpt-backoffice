import { describe, expect, it } from "vitest";
import { isSuspensionExempt, isWorkspaceSuspended, shouldBlockForBilling } from "@/lib/billingSuspension";

describe("isWorkspaceSuspended", () => {
  const active = { id: "project_1", type: "project", billing_suspended: false };

  it("usa o item atualizado de group_projects", () => {
    expect(isWorkspaceSuspended(active, [{ ...active, billing_suspended: true }])).toBe(true);
    expect(isWorkspaceSuspended({ ...active, billing_suspended: true }, [active])).toBe(false);
  });

  it("cai no workspace ativo quando não acha o item", () => {
    expect(isWorkspaceSuspended({ ...active, billing_suspended: true }, [])).toBe(true);
  });

  it("grupo e ausência de workspace não contam", () => {
    expect(isWorkspaceSuspended({ id: "group_1", type: "group", billing_suspended: true }, [])).toBe(false);
    expect(isWorkspaceSuspended(null, [])).toBe(false);
  });
});

describe("isSuspensionExempt", () => {
  it("libera faturas, conta pessoal e Admin", () => {
    expect(isSuspensionExempt("invoices.index", "workspace")).toBe(true);
    expect(isSuspensionExempt("invoices.show", "workspace")).toBe(true);
    expect(isSuspensionExempt("configurations.profile", "account")).toBe(true);
    expect(isSuspensionExempt("subscribers", "admin")).toBe(true);
    expect(isSuspensionExempt("workspace.home", "workspace")).toBe(false);
    expect(isSuspensionExempt("home", "workspace")).toBe(false);
  });
});

describe("shouldBlockForBilling", () => {
  const base = { isMember: false, exempt: false, workspaceSuspended: false, flagged: false };

  it("bloqueia cliente com conta suspensa ou depois de um 402", () => {
    expect(shouldBlockForBilling({ ...base, workspaceSuspended: true })).toBe(true);
    expect(shouldBlockForBilling({ ...base, flagged: true })).toBe(true);
    expect(shouldBlockForBilling(base)).toBe(false);
  });

  it("nunca bloqueia membro da Elevate nem telas liberadas", () => {
    expect(shouldBlockForBilling({ ...base, isMember: true, workspaceSuspended: true, flagged: true })).toBe(false);
    expect(shouldBlockForBilling({ ...base, exempt: true, workspaceSuspended: true })).toBe(false);
  });
});
