import type { Area } from "@/navigation/registry";

/** Telas que a API libera mesmo com a conta suspensa. */
export const SUSPENSION_FREE_ROUTES = ["invoices.index", "invoices.show"];

interface WorkspaceRef {
  id: string;
  type?: string;
  billing_suspended?: boolean;
}

export function isSuspensionExempt(routeName: string | null | undefined, area: Area): boolean {
  if (area !== "workspace") return true;
  return SUSPENSION_FREE_ROUTES.includes(routeName ?? "");
}

/** Prefere o item atualizado de `user.group_projects`; o workspace ativo pode ser uma cópia antiga. */
export function isWorkspaceSuspended(
  active: WorkspaceRef | null | undefined,
  groupProjects: WorkspaceRef[] | null | undefined,
): boolean {
  if (!active || active.type !== "project") return false;
  const fresh = (groupProjects ?? []).find((item) => String(item.id) === String(active.id));
  return Boolean((fresh ?? active).billing_suspended);
}

export function shouldBlockForBilling(input: {
  isMember: boolean;
  exempt: boolean;
  workspaceSuspended: boolean;
  flagged: boolean;
}): boolean {
  if (input.isMember || input.exempt) return false;
  return input.workspaceSuspended || input.flagged;
}
