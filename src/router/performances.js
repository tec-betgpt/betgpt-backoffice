import Analytics from "@/views/dashboard/Analytics.vue";
import DefaultLayout from "@/layouts/default.vue";
import GoogleAnalytics from "@/views/dashboard/GoogleAnalytics.vue";
import ActiveCampaign from "@/views/dashboard/ActiveCampaign.vue";
import SmsFunnel from "@/views/dashboard/SmsFunnel.vue";
import Call4u from "@/views/dashboard/Call4u.vue";
import PostbackLogs from "@/views/dashboard/PostbackLogs.vue";
import AnalyticsRetention from "@/views/dashboard/AnalyticsRetention.vue";
import SiteTrackingStatus from "@/views/dashboard/SiteTrackingStatus.vue";
import PulseChat from "@/views/dashboard/PulseChat.vue";

export default [
  {
    path: "/performance",
    name: "performance",
    meta: {
      requiresAuth: true,
      title: "Performance",
      roles: "member|client",
      permissions: "access-to-reports",
    },
    children: [
      {
        path: "controls",
        name: "controls",
        component: Analytics,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Controles",
          roles: "member|client",
          permissions: "access-to-reports",
        },
      },
      {
        path: "retention",
        name: "retention",
        component: AnalyticsRetention,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Análise de Retenção",
          roles: "member|client",
          permissions: "access-to-reports",
        },
      },
      {
        path: "traffics",
        name: "traffics",
        component: GoogleAnalytics,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Tráfego",
          roles: "member|client",
          permissions: "access-to-reports",
        },
      },
      {
        path: "pulse",
        name: "pulse",
        component: SiteTrackingStatus,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Elevate Pulse",
          roles: "member|client",
          permissions: "access-to-pulse",
        },
      },
      {
        path: "pulse/conversas",
        name: "pulse-chat",
        component: PulseChat,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Conversas do site",
          roles: "member|client",
          permissions: "access-to-pulse",
        },
      },
      {
        path: "emails",
        name: "emails",
        component: ActiveCampaign,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "E-mails",
          roles: "member|client",
          permissions: "access-to-reports",
        },
      },
      {
        path: "sms-insights",
        name: "sms-insights",
        component: SmsFunnel,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "SMS",
          roles: "member|client",
          permissions: "access-to-reports",
        },
      },
      {
        path: "calls",
        name: "calls",
        component: Call4u,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          title: "Ligações",
          roles: "member|client",
          permissions: "access-to-reports",
        },
      },
      {
        path: "elevate-api",
        name: "elevate-api",
        component: PostbackLogs,
        meta: {
          layout: DefaultLayout,
          requiresAuth: true,
          roles: "member",
          permissions: "access-to-postback-logs",
          title: "Elevate API",
        },
      },
    ],
  },
];
