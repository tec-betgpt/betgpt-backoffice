type RoleOption = { project_id?: number | null; scope_access?: string };

/** Perfis que a API aceita num projeto: os de cliente globais e os criados no próprio projeto. */
export function rolesForProject<T extends RoleOption>(roles: T[], projectId: number): T[] {
  return roles.filter(
    (role) => role.scope_access === "client" && (role.project_id == null || role.project_id === projectId),
  );
}
