import { computed, watch } from "vue";
import { useRoute } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { useWorkspaceStore } from "@/stores/workspace";
import { useBillingSuspensionStore } from "@/stores/billingSuspension";
import { areaOfRoute } from "@/navigation/registry";
import { isSuspensionExempt, isWorkspaceSuspended, shouldBlockForBilling } from "@/lib/billingSuspension";

/** Conta suspensa por falta de pagamento: o layout troca o conteúdo do workspace pelo aviso. */
export function useBillingSuspension() {
  const route = useRoute();
  const auth = useAuthStore();
  const workspace = useWorkspaceStore();
  const suspension = useBillingSuspensionStore();

  const blocked = computed(() => {
    const user = auth.user as any;
    const name = route.name as string | undefined;
    return shouldBlockForBilling({
      isMember: user?.access_type === "member",
      exempt: isSuspensionExempt(name, areaOfRoute(name)),
      workspaceSuspended: isWorkspaceSuspended(workspace.activeGroupProject, user?.group_projects),
      flagged: suspension.flagged,
    });
  });

  // O 402 vale para a tela em que apareceu; a próxima tela pergunta de novo à API.
  watch([() => route.path, () => workspace.activeGroupProject?.id], () => suspension.clear());

  return { blocked };
}
