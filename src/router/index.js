import { defineAsyncComponent } from "vue";
import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import DefaultLayout from "@/layouts/default.vue";
import BlankLayout from "@/layouts/blank.vue";
import Login from "@/views/auth/Login.vue";
import Recover from "@/views/auth/Recover.vue";
import Home from "@/views/dashboard/Home.vue";
import { withDashboardGate } from "@/views/home/dashboardGate";
import TwoFactor from "@/views/auth/TwoFactor.vue";
import AccountRecovery from "@/views/auth/AccountRecovery.vue";
import SecurityQuestions from "@/views/auth/SecurityQuestions.vue";
import Onboarding from "@/views/auth/Onboarding.vue";
import InviteLanding from "@/views/auth/InviteLanding.vue";
import McpAuthorize from "@/views/mcp/McpAuthorize.vue";
import NotFound from "@/views/NotFound.vue";
import configurations from "@/router/configurations.js";
import elevate_ia from "@/router/elevate_ia.js";
import performances from "@/router/performances.js";
import audiences from "@/router/audiences.js";
import manage from "@/router/manage.js";
import governance from "@/router/governance.js";
import marketing from "@/router/marketing.js";
import traffic from "@/router/traffic.js";
import protection from "@/router/protection.js";
import financial from "@/router/financial.js";
import efficiency from "@/router/efficiency.js";
import updates from "@/router/updates.js";
import emailHealth from "@/router/emailHealth.js";
import groups from "@/router/groups.js";
import developer from "@/router/developer.js";
import gamification from "@/router/gamification.js";
import { isV2 } from "@/navigation/uiVersion";
import { buildV2Routes, installV2Navigation, v1FallbackRoutes } from "@/navigation/v2Routes";

const routes = [
  {
    path: "/",
    name: "root",
  },
  {
    path: "/login",
    name: "login",
    component: Login,
    meta: { layout: BlankLayout, title: "Login" },
  },
  {
    path: "/mcp/authorize",
    name: "mcp.authorize",
    component: McpAuthorize,
    meta: { layout: BlankLayout, title: "Conectar ao MCP" },
  },
  {
    path: "/recover",
    name: "recover",
    component: Recover,
    meta: {
      layout: BlankLayout,
      title: "Recuperar",
    },
  },
  {
    path: "/two-factor",
    name: "two-factor",
    component: TwoFactor,
    meta: { layout: BlankLayout, title: "Autenticação de dois fatores" },
  },
  {
    path: "/recover/account",
    name: "recover-account",
    component: AccountRecovery,
    meta: { layout: BlankLayout, title: "Recuperação de Conta" },
  },
  {
    path: "/security-questions",
    name: "security-questions",
    component: SecurityQuestions,
    meta: { layout: BlankLayout, title: "Perguntas de Segurança" },
  },
  {
    path: "/onboarding",
    name: "onboarding",
    component: Onboarding,
    meta: { layout: BlankLayout, title: "Primeiro acesso" },
  },
  {
    path: "/groups/invitations/:uuid",
    name: "groups.invitation",
    component: InviteLanding,
    meta: { layout: BlankLayout, title: "Convite de Grupo" },
  },
  {
    path: "/home",
    name: "home",
    component: withDashboardGate(Home),
    meta: {
      layout: DefaultLayout,
      requiresAuth: true,
      title: "Home",
      roles: "member|client",
    },
  },
  ...configurations,
  ...elevate_ia,
  ...performances,
  ...audiences,
  ...manage,
  ...governance,
  ...marketing,
  ...traffic,
  ...protection,
  ...financial,
  ...efficiency,
  ...updates,
  ...emailHealth,
  ...groups,
  ...developer,
  ...gamification,
];

const Empty = { render: () => null };

const activeRoutes = isV2
  ? buildV2Routes(routes, {
      shell: defineAsyncComponent(() => import("@/layouts/v2/ShellV2.vue")),
      legacyLayout: DefaultLayout,
      accountLayout: () => import("@/views/v2/AccountLayout.vue"),
      homeAdmin: () => import("@/views/v2/HomeAdmin.vue"),
      homeWorkspace: withDashboardGate(defineAsyncComponent(() => import("@/views/v2/HomeWorkspace.vue"))),
      homeClassic: withDashboardGate(Home),
      empty: Empty,
      notFound: NotFound,
    })
  : [
      ...routes,
      ...v1FallbackRoutes,
      {
        path: "/:pathMatch(.*)*",
        name: "not-found",
        component: NotFound,
        props: { standalone: true },
        meta: { layout: BlankLayout, title: "Página não encontrada" },
      },
    ];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: activeRoutes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition;
    }
    if (to.hash) {
      return { el: to.hash };
    }
    return { top: 0 };
  },
});

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore();

  if (
    !authStore.user &&
    localStorage.getItem("authToken") &&
    !authStore.loading
  ) {
    await authStore.fetchUser();
  }

  if (to.meta.requiresAuth && !authStore.user) {
    return next({ name: "login" });
  }

  if (
    authStore.requiresSecurityQuestions &&
    to.name !== "security-questions" &&
    to.name !== "login"
  ) {
    return next({ name: "security-questions" });
  }

  if (
    authStore.user?.onboarding_pending &&
    !authStore.isImpersonating &&
    to.meta.requiresAuth
  ) {
    return next({ name: "onboarding" });
  }

  if (to.meta.requiresAuth && to.meta.permissions) {
    const hasPermission = authStore.user?.roles.some((role) =>
      role.permissions.some((permission) =>
        to.meta.permissions.includes(permission.name)
      )
    );

    if (!hasPermission) {
      return next({ name: "home" });
    }
  }

  // Telas liberadas por perfil (não por permissão), ex.: Webhook Inspector.
  if (to.meta.requiresAuth && Array.isArray(to.meta.anyRole)) {
    const hasRole = authStore.user?.roles?.some((role) =>
      to.meta.anyRole.includes(role.name)
    );

    if (!hasRole) {
      return next({ name: "home" });
    }
  }

  if (to.name === "root") {
    return next({ name: "home" });
  }

  next();
});

if (isV2) installV2Navigation(router);

export default router;
