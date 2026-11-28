import { computed, ref, watch, type Ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useWorkspaceStore } from "@/stores/workspace";
import Roles from "@/services/roles";

type PermissionOption = { id: number; name: string; scope_access?: string | null };

const SIMULATED_ROLE = "client-proprietor";

/**
 * Permissões que podem entrar no perfil que está sendo montado.
 * - Admin: todas.
 * - Perfil de projeto: nunca as só da Elevate (`scope_access = member`).
 * - Cliente: só as que ele tem no projeto; "Ver como cliente" simula o Proprietário.
 */
export function useGrantablePermissions(
  all: Ref<PermissionOption[]>,
  opts: { projectScope: Ref<boolean>; simulateClient: Ref<boolean> },
) {
  const auth = useAuthStore();
  const workspace = useWorkspaceStore();

  const isMember = computed(() => (auth.user as any)?.access_type === "member");
  const simulated = ref<Set<string> | null>(null);

  const own = computed(
    () =>
      new Set<string>(
        ((auth.user as any)?.roles ?? [])
          .filter((role: any) => Number(role.pivot?.project_id) === workspace.numericProjectId)
          .flatMap((role: any) => (role.permissions ?? []).map((p: any) => p.name)),
      ),
  );

  watch(
    () => opts.simulateClient.value,
    async (on) => {
      if (!on || simulated.value) return;
      try {
        const { data } = await Roles.index({ access_type: "client", per_page: 100 });
        const role = (data.roles ?? []).find((r: any) => r.name === SIMULATED_ROLE);
        simulated.value = new Set((role?.permissions ?? []).map((p: any) => p.name));
      } catch {
        simulated.value = new Set();
      }
    },
    { immediate: true },
  );

  return computed(() => {
    if (!opts.projectScope.value) return all.value;

    const project = all.value.filter((p) => p.scope_access !== "member");
    if (!isMember.value) return project.filter((p) => own.value.has(p.name));
    if (opts.simulateClient.value) return project.filter((p) => simulated.value?.has(p.name));
    return project;
  });
}
