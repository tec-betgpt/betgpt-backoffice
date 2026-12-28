import Insights from "@/views/dashboard/Insights.vue";
import DefaultLayout from "@/layouts/default.vue";
import Roles from "@/views/dashboard/Roles.vue";
import Services from "@/views/dashboard/Services.vue";
import Permissions from "@/views/dashboard/Permissions.vue";
import BillingAccounts from "@/views/dashboard/BillingAccounts.vue";
import BillingInvoices from "@/views/dashboard/BillingInvoices.vue";
import BillingInvoice from "@/views/dashboard/BillingInvoice.vue";
import Users from "@/views/dashboard/Users.vue";
import UserLogins from "@/views/dashboard/UserLogins.vue";
import InsightIA from "@/views/dashboard/InsightIA.vue";
import AIController from "@/views/dashboard/AIController.vue";
import AdminMcpUsage from "@/views/mcp/AdminMcpUsage.vue";
import WebhookLogs from "@/views/dashboard/WebhookLogs.vue";

const BILLING_PERMISSIONS = ["access-to-subscribers", "access-to-services"];

export default [
  {
    path: "/governance",
    name: "governance",
    meta: {
      requiresAuth: true,
      title: "Governança",
      roles: "member",
      permissions: "access-to-member-governance",
    },
    children: [
      {
        path: "texts",
        name: "texts",
        component: Insights,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member",
          permissions: "access-to-motivational-texts",
          title: "Textos",
        },
      },
      {
        path: "roles",
        name: "roles",
        component: Roles,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member",
          permissions: "access-to-roles",
          title: "Perfis",
        },
      },
      {
        path: "services",
        name: "services",
        component: Services,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Serviços",
          roles: "member",
          permissions: "access-to-services",
        },
      },
      {
        path: "permissions",
        name: "permissions",
        component: Permissions,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Permissões",
          roles: "member",
          permissions: "access-to-permissions",
        },
      },
      {
        path: "subscribers",
        name: "subscribers",
        component: BillingAccounts,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Contas e cobrança",
          roles: "member",
          permissions: BILLING_PERMISSIONS,
        },
      },
      {
        path: "billing/invoices",
        name: "billing.invoices",
        component: BillingInvoices,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Faturas",
          roles: "member",
          permissions: BILLING_PERMISSIONS,
        },
      },
      {
        path: "billing/invoices/:id",
        name: "billing.invoice",
        component: BillingInvoice,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Fatura",
          roles: "member",
          permissions: BILLING_PERMISSIONS,
        },
      },
      {
        path: "users",
        name: "users",
        component: Users,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member",
          permissions: "access-to-users",
          title: "Usuários",
        },
      },
      {
        path: "user-logins",
        name: "user-logins",
        component: UserLogins,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member",
          permissions: "access-to-users",
          title: "Histórico de Login",
        },
      },
      {
        path: "insight-ia",
        name: "insightIA",
        component: InsightIA,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Insight IA",
          roles: "member",
          permissions: "access-to-ai",
        },
      },
      {
        path: "ai-controller",
        name: "ai-controller",
        component: AIController,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Controlador IA",
          roles: "member",
          permissions: "access-to-ai",
        },
      },
      {
        path: "mcp",
        name: "admin.mcp",
        component: AdminMcpUsage,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Uso do MCP",
          roles: "member",
          permissions: undefined,
          anyRole: ["member-proprietor"],
        },
      },
      {
        path: "webhook-logs",
        name: "webhook-logs",
        component: WebhookLogs,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Logs de Webhooks",
          roles: "member",
          permissions: "access-to-webhook-logs",
        },
      },
    ],
  },
];
