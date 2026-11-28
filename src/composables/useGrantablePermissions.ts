import { computed, type Ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useWorkspaceStore } from "@/stores/workspace";

type PermissionOption = { id: number; name: string };

/** Permissões que quem está logado pode pôr num perfil: o cliente só concede as que já tem no projeto. */
export function useGrantablePermissions(all: Ref<PermissionOption[]>) {
  const auth = useAuthStore();
  const workspace = useWorkspaceStore();

  const isMember = computed(() => (auth.user as any)?.access_type === "member");

  const own = computed(
    () =>
      new Set<string>(
        ((auth.user as any)?.roles ?? [])
          .filter((role: any) => Number(role.pivot?.project_id) === workspace.numericProjectId)
          .flatMap((role: any) => (role.permissions ?? []).map((p: any) => p.name)),
      ),
  );

  return computed(() => (isMember.value ? all.value : all.value.filter((p) => own.value.has(p.name))));
}
