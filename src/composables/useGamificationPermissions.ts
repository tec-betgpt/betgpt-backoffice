import { computed } from "vue";
import { useAuthStore } from "@/stores/auth";

const ACCESS = "access-to-gamification";
const MANAGE = "manage-gamification";

/**
 * Permissões do módulo de gamificação. O backend continua sendo a autoridade:
 * isso só esconde botões de quem não pode escrever.
 */
export function useGamificationPermissions() {
  const authStore = useAuthStore();

  const permissionNames = computed<string[]>(() => {
    const roles = (authStore.user as any)?.roles ?? [];
    return roles.flatMap((role: any) =>
      (role?.permissions ?? []).map((permission: any) => permission?.name).filter(Boolean),
    );
  });

  const canAccess = computed(
    () => permissionNames.value.includes(ACCESS) || permissionNames.value.includes(MANAGE),
  );
  const canManage = computed(() => permissionNames.value.includes(MANAGE));

  return { canAccess, canManage };
}
