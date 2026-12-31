import { defineAsyncComponent } from "vue";
import DefaultLayout from "@/layouts/default.vue";

const page = (loader) => defineAsyncComponent(loader);

const meta = (title) => ({
  layout: DefaultLayout,
  requiresAuth: true,
  roles: "member",
  permissions: ["access-to-gamification"],
  title,
});

export default [
  {
    path: "/gamification",
    name: "gamification",
    redirect: { name: "gamification.games" },
    meta: meta("Gamificação"),
    children: [
      {
        path: "jogos",
        name: "gamification.games",
        component: page(() => import("@/views/gamification/Games.vue")),
        meta: meta("Gamificação · Jogos"),
      },
      {
        path: "niveis",
        name: "gamification.levels",
        component: page(() => import("@/views/gamification/Levels.vue")),
        meta: meta("Gamificação · Níveis"),
      },
      {
        path: "missoes",
        name: "gamification.missions",
        component: page(() => import("@/views/gamification/Missions.vue")),
        meta: meta("Gamificação · Missões"),
      },
      {
        path: "conquistas",
        name: "gamification.achievements",
        component: page(() => import("@/views/gamification/Achievements.vue")),
        meta: meta("Gamificação · Conquistas"),
      },
      {
        path: "checkin",
        name: "gamification.checkin",
        component: page(() => import("@/views/gamification/Checkin.vue")),
        meta: meta("Gamificação · Check-in diário"),
      },
      {
        path: "torneios",
        name: "gamification.tournaments",
        component: page(() => import("@/views/gamification/Tournaments.vue")),
        meta: meta("Gamificação · Torneios"),
      },
      {
        path: "clas",
        name: "gamification.clans",
        component: page(() => import("@/views/gamification/Clans.vue")),
        meta: meta("Gamificação · Clãs"),
      },
      {
        path: "loja",
        name: "gamification.shop",
        component: page(() => import("@/views/gamification/Shop.vue")),
        meta: meta("Gamificação · Loja"),
      },
      {
        path: "rifas",
        name: "gamification.raffles",
        component: page(() => import("@/views/gamification/Raffles.vue")),
        meta: meta("Gamificação · Rifas"),
      },
      {
        path: "pedidos",
        name: "gamification.orders",
        component: page(() => import("@/views/gamification/Orders.vue")),
        meta: meta("Gamificação · Pedidos"),
      },
      {
        path: "notificacoes",
        name: "gamification.notifications",
        component: page(() => import("@/views/gamification/Notifications.vue")),
        meta: meta("Gamificação · Notificações"),
      },
      {
        path: "estatisticas",
        name: "gamification.stats",
        component: page(() => import("@/views/gamification/Stats.vue")),
        meta: meta("Gamificação · Estatísticas"),
      },
      {
        path: "abas",
        name: "gamification.tabs",
        component: page(() => import("@/views/gamification/WidgetTabs.vue")),
        meta: meta("Gamificação · Abas do Widget"),
      },
      {
        path: "formulario-perfil",
        name: "gamification.profile-form",
        component: page(() => import("@/views/gamification/ProfileForm.vue")),
        meta: meta("Gamificação · Formulário de Perfil"),
      },
      {
        path: "configuracoes",
        name: "gamification.settings",
        component: page(() => import("@/views/gamification/Settings.vue")),
        meta: meta("Gamificação · Configurações"),
      },
    ],
  },
];
