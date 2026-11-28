import GroupProjects from "@/views/dashboard/GroupProjects.vue";
import DefaultLayout from "@/layouts/default.vue";
import Projects from "@/views/dashboard/Projects.vue";
import Insights from "@/views/dashboard/Insights.vue";
import Users from "@/views/dashboard/Users.vue";
import ProjectTeam from "@/views/dashboard/ProjectTeam.vue";
import Integrations from "@/views/dashboard/Integrations.vue";
import DnsRecords from "@/views/dashboard/DnsRecords.vue";
import Webhooks from "@/views/dashboard/Webhooks.vue";
import ProjectPreferences from "@/views/dashboard/ProjectPreferences.vue";
import WebhookOperations from "@/views/dashboard/WebhookOperations.vue";
import ProjectApiKeys from "@/views/dashboard/ProjectApiKeys.vue";
import Mcp from "@/views/dashboard/Mcp.vue";

export default [
  {
    path: "/manage",
    name: "manage",
    meta: {
      requiresAuth: true,
      title: "Gerenciamento",
      roles: "member",
      permissions: "access-to-management",
    },
    children: [
      {
        path: "group-projects",
        name: "configurations.projects",
        component: GroupProjects,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Grupo de Projetos",
          roles: "member",
          permissions: "access-to-project-groups",
        },
      },
      {
        path: "projects",
        name: "projects",
        component: Projects,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member",
          permissions: "view-projects",
          title: "Projetos",
        },
      },
      {
        path: "projects/:id/api-keys",
        name: "project-api-keys",
        component: ProjectApiKeys,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member",
          permissions: "manage-project-api-keys",
          title: "Chaves de API",
        },
      },
      {
        path: "mcp",
        name: "mcp",
        component: Mcp,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member|client",
          permissions: [
            "access-to-client-management",
            "access-to-member-management",
          ],
          title: "MCP",
        },
      },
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
        path: "team",
        name: "project-team",
        component: ProjectTeam,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member|client",
          permissions: "access-to-users",
          title: "Equipe",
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
        path: "data-sources",
        name: "data-sources",
        component: Integrations,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member|client",
          permissions: "access-to-integrations",
          title: "Fontes de Dados",
        },
      },
      {
        path: "dns-records",
        name: "dns-records",
        component: DnsRecords,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member|client",
          permissions: "access-to-integrations",
          title: "Registros DNS",
        },
      },
      {
        path: "webhooks",
        name: "webhooks",
        component: Webhooks,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member|client",
          permissions: "access-to-webhooks",
          title: "Webhooks",
        },
      },
      {
        path: "webhooks/operations",
        name: "webhook-operations",
        component: WebhookOperations,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member|client",
          permissions: "access-to-webhooks",
          title: "Operação de Webhooks",
        },
      },
      {
        path: "ga-preferences",
        name: "ga-preferences",
        redirect: {
          name: "project-preferences",
          query: { tab: "google-analytics" },
        },
      },
      {
        path: "meta-ads-preferences",
        name: "meta-ads-preferences",
        redirect: {
          name: "project-preferences",
          query: { tab: "meta-ads" },
        },
      },
      {
        path: "project-preferences",
        name: "project-preferences",
        component: ProjectPreferences,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member|client",
          permissions: "access-to-integrations",
          title: "Preferências do Projeto",
        },
      },
    ],
  },
]
