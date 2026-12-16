import { computed, defineAsyncComponent, defineComponent, h, type Component } from "vue";
import { useNavAccess } from "@/navigation/access";

const HomeBasic = defineAsyncComponent(() => import("@/views/home/HomeBasic.vue"));

/** Sem `access-to-dashboard` no workspace aberto, a home vira a básica (a API também recusa os dados). */
export function withDashboardGate(full: Component) {
  return defineComponent({
    name: "DashboardGate",
    inheritAttrs: false,
    setup(_, { attrs }) {
      const { can } = useNavAccess();
      const allowed = computed(() => can(["access-to-dashboard"]));
      return () => h(allowed.value ? full : HomeBasic, attrs);
    },
  });
}
