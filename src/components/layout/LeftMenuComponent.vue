<template>
  <Sidebar
    class="h-screen"
    collapsible="icon"
    :openMobile="false"
    @update:modelValue="handleSidebarExpand"
    :collapsed="sidebarExpanded"
    @mouseenter="onMouseEnter"
    @mouseleave="onMouseLeave"
  >
    <div
      v-if="authStore && authStore.user && !authStore.user.is_available"
      class="bg-gray-50/5 w-full h-full backdrop-blur-lg absolute top-0 left-0 z-10 flex flex-col items-center justify-center px-4 text-center"
    >
      <LucideLockOpen />
      <div class="text-sm font-bold">Conta suspensa</div>
      <div class="text-xs">
        Por favor, efetue o pagamento das faturas pendentes.
      </div>
    </div>

    <SidebarHeader v-if="activeGroupProject">
      <img
        @click="toggleSidebar"
        :src="logoSrc"
        alt="Logo"
        :class="{
          'w-1/2 py-4': sidebarExpanded,
          'w-6 py-1': !sidebarExpanded,
        }"
        class="m-auto transition-transform duration-200 ease-linear hover:scale-105 cursor-pointer"
      />

      <SidebarMenu>
        <SidebarMenuItem>
          <DropdownMenu>
            <DropdownMenuTrigger as-child>
              <SidebarMenuButton
                size="lg"
                class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
              >
                <div
                  class="flex aspect-square size-8 items-center justify-center rounded-lg bg-black text-sidebar-primary-foreground"
                >
                  <ProjectAvatar
                    :name="activeGroupProject.name"
                    :logo-url="activeGroupProject.logo"
                    class="size-7"
                    fallback-class="text-white"
                  />
                </div>
                <div class="grid flex-1 text-left text-sm leading-tight">
                  <span class="truncate font-semibold">
                    {{ activeGroupProject.name }}
                  </span>
                  <span class="truncate text-xs">
                    {{ $t(activeGroupProject.type) }}
                  </span>
                </div>
                <ChevronsUpDown class="ml-auto" />
              </SidebarMenuButton>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              class="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
              align="start"
              side="bottom"
              :side-offset="4"
            >
              <ScrollArea class="max-h-[50vh] w-auto overflow-auto">
                <template v-if="projectItems.length">
                  <DropdownMenuLabel class="text-xs text-muted-foreground">
                    Projetos
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    v-for="project in projectItems"
                    :key="project.id"
                    class="gap-2 p-2"
                    @click="setActiveGroupProject(project)"
                  >
                    <div
                      class="flex size-6 items-center justify-center rounded-sm border"
                    >
                      <ProjectAvatar
                        :name="project.name"
                        :logo-url="project.logo"
                        class="size-7"
                        fallback-class="text-white"
                      />
                    </div>
                    {{ project.name }}
                  </DropdownMenuItem>
                </template>

                <template v-if="groupItems.length">
                  <DropdownMenuLabel class="text-xs text-muted-foreground">
                    Grupos
                  </DropdownMenuLabel>
                  <DropdownMenuItem
                    v-for="group in groupItems"
                    :key="group.id"
                    class="gap-2 p-2"
                    @click="setActiveGroupProject(group)"
                  >
                    <div
                      class="flex size-6 items-center justify-center rounded-sm border"
                    >
                      <ProjectAvatar
                        :name="group.name"
                        :logo-url="group.logo"
                        class="size-7"
                        fallback-class="text-white"
                      />
                    </div>
                    {{ group.name }}
                  </DropdownMenuItem>
                </template>
              </ScrollArea>
            </DropdownMenuContent>
          </DropdownMenu>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarHeader>

    <SidebarContent>
      <SidebarGroup>
        <SidebarGroupLabel>Menu</SidebarGroupLabel>
        <SidebarMenu>
          <template v-for="item in displayMenu" :key="item.name">
            <SidebarMenuItem v-if="!item.children && item.show">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger as-child>
                    <SidebarMenuButton
                      as-child
                      :is-active="isMenuItemActive(item)"
                      :tooltip="item.name"
                      @click="toggleCollapsed('')"
                    >
                      <router-link
                        :to="item.url"
                        class="flex items-center p-2 rounded-md transition-colors"
                      >
                        <component :is="item.icon" />
                        <span>{{ item.name }}</span>
                      </router-link>
                    </SidebarMenuButton>
                  </TooltipTrigger>
                  <TooltipContent
                    side="right"
                    align="center"
                    :align-offset="4"
                    :arrow-padding="8"
                    avoid-collisions
                    :collision-padding="10"
                    hide-when-detached
                    position-strategy="absolute"
                    sticky="always"
                    update-position-strategy="optimized"
                    :collision-boundary="null"
                  >
                    {{ item.name }}
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </SidebarMenuItem>
            <Collapsible
              v-else-if="item.show && item.children"
              :key="item.name"
              as-child
              class="group/collapsible"
              :open="item.type === collapsed"
            >
              <SidebarMenuItem>
                <CollapsibleTrigger as-child>
                  <SidebarMenuButton
                    :tooltip="item.name"
                    @click="toggleCollapsed(item.type)"
                  >
                    <div
                      class="flex items-center flex-col justify-center gap-1"
                    >
                      <Component :is="item.icon" :size="16" />
                    </div>
                    <span>{{ item.name }}</span>
                    <ChevronRight
                      :stroke-width="1.3"
                      class="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90"
                    />
                  </SidebarMenuButton>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <SidebarMenuSub>
                    <template v-for="child in item.children" :key="child.name">
                      <SidebarMenuSubItem v-if="child.show">
                        <SidebarMenuSubButton
                          as-child
                          :isActive="route.name === child.url.name"
                          @click="toggleCollapsed('')"
                        >
                          <router-link
                            :to="child.url"
                            class="flex items-center p-2 rounded-md transition-colors"
                            :class="{
                              'bg-sidebar-accent text-sidebar-accent-foreground':
                                route.name === child.url.name,
                              'hover:bg-sidebar-hover hover:text-sidebar-hover-foreground': true,
                            }"
                          >
                            <component :is="child.icon" class="mr-2" />
                            <span>{{ child.name }}</span>
                          </router-link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </template>
                  </SidebarMenuSub>
                </CollapsibleContent>
              </SidebarMenuItem>
            </Collapsible>
          </template>
        </SidebarMenu>
      </SidebarGroup>
    </SidebarContent>

    <ServicesPreviewComponent />

    <SidebarFooter class="z-20">
      <DropdownMenu>
        <DropdownMenuTrigger as-child>
          <SidebarMenuButton
            size="lg"
            class="data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground"
          >
            <Avatar class="h-8 w-8 rounded-lg">
              <AvatarImage v-if="authStore.user" :src="authStore.user?.icon" />
              <AvatarFallback class="rounded-lg text-white">
                {{ authStore.user?.initials }}
              </AvatarFallback>
            </Avatar>
            <div class="grid flex-1 text-left text-sm leading-tight">
              <span class="truncate font-semibold">
                {{ authStore.user?.first_name }}
              </span>
              <span class="truncate text-xs">
                {{ authStore.user?.email }}
              </span>
            </div>
            <ChevronsUpDown class="ml-auto size-4" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="w-[--radix-dropdown-menu-trigger-width] min-w-56 rounded-lg"
          side="bottom"
          align="end"
          :side-offset="4"
        >
          <DropdownMenuItem>
            <router-link
              class="w-full"
              :to="{ name: 'configurations.profile' }"
            >
              Configurações
            </router-link>
          </DropdownMenuItem>
          <DropdownMenuItem>
            <router-link
              class="w-full"
              :to="{ name: 'service-consumeds.index' }"
            >
              Consumo
            </router-link>
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem @click="logout">
            <LogOut />
            Logout
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarFooter>
  </Sidebar>
</template>

<script setup lang="ts">
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import ProjectAvatar from "@/components/custom/ProjectAvatar.vue";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  Sidebar,
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";
import {
  Home,
  LineChart,
  Building2,
  ListFilter,
  Users2,
  Bot,
  Brain,
  LogOut,
  ChevronsUpDown,
  Send,
  SendHorizontal,
  ChartNoAxesCombined,
  MailCheck,
  Mail,
  AtSign,
  Images,
  Radar,
  MessagesSquare,
  Album,
  SlidersHorizontal,
  View,
  Rows3,
  ChevronRight,
  SquareStack,
  CircleDollarSign,
  ExternalLink,
  Briefcase,
  DollarSignIcon,
  Blocks,
  Logs,
  UserCog,
  LayoutList,
  Download,
  History,
  LucideShieldUser,
  Square,
  LucideLockOpen,
  LucideUserCheck,
  ReceiptText,
  ChartArea,
  ChartBarBig,
  ChartNoAxesColumnIncreasing,
  Goal,
  ShieldAlert,
  FileText,
  Webhook,
  HeartPulse,
  Tag,
  LayoutDashboard,
  Target,
  PhoneCall,
  PencilLine,
  BadgeCheck,
  LucideUserRoundCog,
  Settings2,
  Link2,
  MessageSquareText,
  Megaphone,
  MessageCircleMore,
  ListChecks,
  Workflow,
  RadioTower,
  PieChart, Activity,
  KeyRound,
  Waypoints,
  RadioReceiver,
  Server,
  ServerCog,
  Sparkles,
  Gamepad2,
  Layers,
  Award,
  Bell,
  CalendarCheck,
  Trophy,
  Shield,
  ShoppingBag,
  Ticket,
  ClipboardList,
  BarChart3,
  PanelsTopLeft,
  ClipboardPen,
  Settings,
} from "lucide-vue-next";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { useColorMode } from "@vueuse/core";
import { useConfigStore } from "@/stores/config";
import { useWorkspaceStore } from "@/stores/workspace";
import { useAuthStore } from "@/stores/auth";
import { useRoute, useRouter } from "vue-router";
import { computed, ref, watch } from "vue";
import ServicesPreviewComponent from "@/components/layout/ServicesPreviewComponent.vue";

const sidebarExpanded = defineModel<boolean>("sidebarExpanded");

const DARK_LOGOS = {
  square: "/logo-elevate-square-white.png",
  full: "/logo-elevate-white.png",
};

const LIGHT_LOGOS = {
  square: "/logo-elevate-square-black.png",
  full: "/logo-elevate-black.png",
};

// Refs e stores
const collapsed = ref("");
const mode: any = useColorMode();
const workspaceStore = useWorkspaceStore();
const authStore = useAuthStore();
const configStore = useConfigStore();
const route = useRoute();
const router = useRouter();

// Computed
const activeGroupProject = computed(
  () => workspaceStore.activeGroupProject || null,
);

const projectItems = computed(() =>
  workspaceStore.group_projects.filter((item: any) => item.type !== "group"),
);
const groupItems = computed(() =>
  workspaceStore.group_projects.filter((item: any) => item.type === "group"),
);

const isMember = computed(() => (authStore.user as any)?.access_type === "member");

const isGroupWorkspace = computed(
  () => activeGroupProject.value?.type === "group",
);

/** Id numérico do grupo a partir de `group_10` (fallback: project_id). */
const groupNumericId = computed(() => {
  const raw = String(
    activeGroupProject.value?.id ??
      activeGroupProject.value?.project_id ??
      "",
  );
  const match = /group_(\d+)/.exec(raw);
  if (match) return Number(match[1]);
  const numeric = Number(raw.replace(/\D/g, ""));
  return Number.isFinite(numeric) && numeric > 0 ? numeric : null;
});

const logoSrc = computed(() =>
  getLogoSrc(mode.value === "dark", sidebarExpanded.value as boolean),
);

const navMenu = computed(() => {
  return [
    {
      name: "Home",
      url: { name: "home" },
      icon: Home,
      show: true,
    },
    {
      name: "Elevate Brain",
      url: { name: "chat-ia" },
      icon: Brain,
      type: "ia",
      show: canAccess("access-to-ai"),
    },
    {
      name: "Jarbas BOT",
      icon: Bot,
      url: { name: "jarbas-bot" },
      type: "ia",
      show: canAccess("access-to-ai"),
    },
    {
      name: "Audiências",
      icon: View,
      type: "audiences",
      show: canAccess("access-to-reports"),
      children: [
        {
          name: "Clientes",
          url: { name: "clients" },
          icon: Users2,
          show: canAccess("player-registrations"),
        },
        {
          name: "Segmentos",
          url: { name: "segments" },
          icon: ListFilter,
          show: canAccess("view-segments"),
        },
        {
          name: "Análise de Segmentos",
          url: { name: "segment-analysis" },
          icon: PieChart,
          show: canAccess("access-to-reports"),
        },
        {
          name: "Análise de Segmentos v2",
          url: { name: "segment-analysis-v2" },
          icon: PieChart,
          show: canAccess("access-to-reports"),
        },
        {
          name: "Publico Alvo",
          url: { name: "target-audiences" },
          icon: Target,
          show: canAccess("view-segments"),
        },
        {
          name: "Tags",
          url: { name: "tags" },
          icon: Tag,
          show: canAccess("access-to-tags"),
        },
        {
          name: "Atribuições",
          url: { name: "attributions" },
          icon: ExternalLink,
          show: canAccess("access-to-parameter-tracking"),
        },
        {
          name: "Exportações",
          url: { name: "exports" },
          icon: Download,
          show: canAccess("access-to-exportations"),
        },
      ],
    },
    {
      name: "Gamificação",
      icon: Sparkles,
      type: "gamification",
      show: canAccess("access-to-gamification"),
      children: [
        { name: "Jogos", url: { name: "gamification.games" }, icon: Gamepad2, show: canAccess("access-to-gamification") },
        { name: "Níveis", url: { name: "gamification.levels" }, icon: Layers, show: canAccess("access-to-gamification") },
        { name: "Missões", url: { name: "gamification.missions" }, icon: Target, show: canAccess("access-to-gamification") },
        { name: "Conquistas", url: { name: "gamification.achievements" }, icon: Award, show: canAccess("access-to-gamification") },
        { name: "Check-in diário", url: { name: "gamification.checkin" }, icon: CalendarCheck, show: canAccess("access-to-gamification") },
        { name: "Torneios", url: { name: "gamification.tournaments" }, icon: Trophy, show: canAccess("access-to-gamification") },
        { name: "Clãs", url: { name: "gamification.clans" }, icon: Shield, show: canAccess("access-to-gamification") },
        { name: "Loja", url: { name: "gamification.shop" }, icon: ShoppingBag, show: canAccess("access-to-gamification") },
        { name: "Rifas", url: { name: "gamification.raffles" }, icon: Ticket, show: canAccess("access-to-gamification") },
        { name: "Pedidos", url: { name: "gamification.orders" }, icon: ClipboardList, show: canAccess("access-to-gamification") },
        { name: "Notificações", url: { name: "gamification.notifications" }, icon: Bell, show: canAccess("access-to-gamification") },
        { name: "Estatísticas", url: { name: "gamification.stats" }, icon: BarChart3, show: canAccess("access-to-gamification") },
        { name: "Abas do Widget", url: { name: "gamification.tabs" }, icon: PanelsTopLeft, show: canAccess("access-to-gamification") },
        { name: "Formulário de Perfil", url: { name: "gamification.profile-form" }, icon: ClipboardPen, show: canAccess("access-to-gamification") },
        { name: "Configurações", url: { name: "gamification.settings" }, icon: Settings, show: canAccess("access-to-gamification") },
      ],
    },
    {
      name: "Performance",
      icon: LineChart,
      type: "performance",
      show: canAccess("access-to-reports") || canAccess("access-to-pulse"),
      children: [
        {
          name: "Controles",
          url: { name: "controls" },
          icon: SlidersHorizontal,
          show: canAccess("access-to-reports"),
        },
        {
          name: "Aquisição",
          url: { name: "traffics" },
          icon: ChartNoAxesCombined,
          show: canAccess("access-to-reports"),
        },
        {
          name: "Elevate Pulse",
          url: { name: "pulse" },
          icon: Radar,
          show:
            canAccess("access-to-pulse") &&
            activeGroupProject.value?.type === "project",
        },
        {
          name: "Conversas do site",
          url: { name: "pulse-chat" },
          icon: MessagesSquare,
          show:
            canAccess("access-to-pulse") &&
            activeGroupProject.value?.type === "project",
        },
        {
          name: "Retenção",
          url: { name: "retention" },
          icon: LucideUserRoundCog,
          show: canAccess("access-to-reports"),
        },
        {
          name: "E-mails",
          url: { name: "emails" },
          icon: MailCheck,
          show: canAccess("access-to-reports"),
        },
        {
          name: "Email Health",
          url: { name: "email-health" },
          icon: HeartPulse,
          show: canAccess("access-to-reports"),
        },
        {
          name: "SMS Insights",
          url: { name: "sms-insights" },
          icon: Send,
          show: canAccess("access-to-reports"),
        },
        {
          name: "Ligações",
          url: { name: "calls" },
          icon: PhoneCall,
          show: canAccess("access-to-reports"),
        },
        {
          name: "Elevate API",
          url: { name: "elevate-api" },
          icon: Logs,
          show: canAccess("access-to-postback-logs"),
        },
      ],
    },
    {
      name: "Tráfego",
      icon: Waypoints,
      type: "traffic",
      show: canAccess("access-to-traffic"),
      children: [
        {
          name: "Monitoramento",
          url: { name: "link-engine" },
          icon: Activity,
          show: canAccess("access-to-traffic"),
        },
        {
          name: "Gestão de Links",
          url: { name: "links" },
          icon: Link2,
          show: canAccess("access-to-traffic"),
        },
      ],
    },
    {
      name: "Marketing",
      icon: Megaphone,
      type: "marketing",
      show: canAccess("access-to-marketing"),
      children: [
        {
          name: "Campanhas",
          url: { name: "campaign-drafts.index" },
          icon: MessageSquareText,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "E-mails",
          url: { name: "marketing.emails" },
          icon: Mail,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "Remetente de e-mail",
          url: { name: "marketing.mail-sender" },
          icon: AtSign,
          show:
            canAccess("access-to-marketing") &&
            activeGroupProject.value?.type === "project",
        },
        {
          name: "Banners",
          url: { name: "marketing.banners" },
          icon: Images,
          show:
            canAccess("access-to-marketing") &&
            activeGroupProject.value?.type === "project",
        },
        {
          name: "Inbox",
          url: { name: "marketing.inbox" },
          icon: MessageCircleMore,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "Webpush",
          url: { name: "marketing.webpush" },
          icon: Send,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "SMS",
          url: { name: "marketing.sms" },
          icon: ListChecks,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "PopUps",
          url: { name: "marketing.popups" },
          icon: Album,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "Callcenter",
          url: { name: "marketing.callcenter" },
          icon: PhoneCall,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "Whatsapp",
          url: { name: "marketing.whatsapp" },
          icon: MessageCircleMore,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "RCS",
          url: { name: "marketing.rcs" },
          icon: RadioTower,
          show: canAccess("access-to-marketing"),
        },
        {
          name: "Telegram",
          url: { name: "marketing.telegram" },
          icon: SendHorizontal,
          show:
            canAccess("access-to-marketing") &&
            activeGroupProject.value?.type === "project",
        },
      ],
    },
    {
      name: "Desempenho",
      icon: ChartNoAxesColumnIncreasing,
      type: "efficiency",
      show: canAccess("view-efficiency"),
      children: [
        {
          name: "Conversões",
          url: { name: "conversions" },
          icon: ChartBarBig,
          show: canAccess("view-efficiency"),
        },
        {
          name: "Relatórios",
          url: { name: "reports" },
          icon: ChartArea,
          show: canAccess("view-efficiency"),
        },
        {
          name: "Resultados",
          url: { name: "ConversionAnalytics" },
          icon: Goal,
          show: canAccess("view-efficiency"),
        },
      ],
    },
    {
      name: "Gerenciamento",
      icon: SquareStack,
      type: "manage",
      show:
        canAccess("access-to-client-management") ||
        canAccess("access-to-member-management") ||
        canAccess("access-to-mcp"),
      children: [
        {
          name: "Grupos",
          url: { name: "groups" },
          icon: LayoutList,
          show: canAccess("access-to-project-groups"),
        },

        {
          name: "Projetos",
          url: { name: "projects" },
          icon: Building2,
          show: canAccess("access-to-project-groups"),
        },
        {
          name: "Chaves de API",
          url: {
            name: "project-api-keys",
            params: { id: activeGroupProject.value?.project_id },
          },
          icon: KeyRound,
          show:
            canAccess("manage-project-api-keys") &&
            activeGroupProject.value?.type === "project",
        },
        {
          name: "MCP",
          url: { name: "mcp" },
          icon: ServerCog,
          show: canAccess("access-to-mcp"),
        },
        {
          name: "Fontes de Dados",
          url: { name: "data-sources" },
          icon: Blocks,
          show:
            canAccess("access-to-integrations") &&
            activeGroupProject.value?.type === "project",
        },
        {
          name: "Registros DNS",
          url: { name: "dns-records" },
          icon: Server,
          show:
            canAccess("access-to-integrations") &&
            activeGroupProject.value?.type === "project",
        },
        {
          name: "Webhooks",
          url: { name: "webhooks" },
          icon: Building2,
          show: canAccess("access-to-webhooks"),
        },
        {
          name: "Preferências do Projeto",
          url: { name: "project-preferences" },
          icon: Settings2,
          show: canAccess("access-to-integrations"),
        },
      ],
    },
    {
      name: "Gestão",
      icon: BadgeCheck,
      type: "updates",
      show:
        canAccess("access-to-dashboard") ||
        canAccess("access-to-users") ||
        hasRole("member-proprietor") ||
        hasRole("member-admin") ||
        hasRole("member-developer"),
      children: [
        {
          name: "Marcos",
          url: { name: "annotations" },
          icon: PencilLine,
          show: canAccess("access-to-dashboard"),
        },
        {
          name: "Risco",
          url: { name: "risk" },
          icon: ShieldAlert,
          show: canAccess("access-to-reports"),
        },
        {
          name: "Usuários",
          url: { name: "users" },
          icon: Users2,
          show: isMember.value && canAccess("access-to-users"),
        },
        {
          name: "Equipe",
          url: { name: "project-team" },
          icon: Users2,
          show:
            canAccess("access-to-users") &&
            activeGroupProject.value?.type === "project",
        },
        {
          name: "Acessos",
          url: { name: "user-logins" },
          icon: History,
          show:
            hasRole("member-proprietor") ||
            hasRole("member-admin") ||
            hasRole("member-developer"),
        },
        {
          name: "E-mail de campanhas",
          url: { name: "campaign-mail-settings" },
          icon: Mail,
          show:
            hasRole("member-proprietor") ||
            hasRole("member-admin") ||
            hasRole("member-developer"),
        },
        {
          name: "Controlador IA",
          url: { name: "ai-controller" },
          icon: SlidersHorizontal,
          show: hasRole("member-proprietor") || hasRole("member-developer"),
        },
        {
          name: "Webhook Inspector",
          url: { name: "webhook-inspector" },
          icon: RadioReceiver,
          show:
            hasRole("member-proprietor") ||
            hasRole("member-admin") ||
            hasRole("member-developer"),
        },
      ],
    },
    {
      name: "Governança",
      icon: Square,
      type: "governance",
      show:
        canAccess("access-to-client-governance") ||
        canAccess("access-to-member-governance") ||
        canAccess("access-to-roles"),
      children: [
        {
          name: "Perfis",
          url: { name: "roles" },
          icon: UserCog,
          show: canAccess("access-to-roles"),
        },
        {
          name: "Permissões",
          url: { name: "permissions" },
          icon: LucideShieldUser,
          show: canAccess("access-to-permissions"),
        },
        {
          name: "Contas e cobrança",
          url: { name: "subscribers" },
          icon: LucideUserCheck,
          show: canAccess("access-to-subscribers") || canAccess("access-to-services"),
        },
        {
          name: "Faturas",
          url: { name: "billing.invoices" },
          icon: ReceiptText,
          show: canAccess("access-to-subscribers") || canAccess("access-to-services"),
        },
        {
          name: "Serviços",
          url: { name: "services" },
          icon: Briefcase,
          show:
            hasRole("member-proprietor") ||
            hasRole("member-admin") ||
            hasRole("member-developer") ||
            canAccess("access-to-services"),
        },
        {
          name: "MyElevate Insights",
          url: { name: "texts" },
          icon: Album,
          show:
            hasRole("member-proprietor") ||
            hasRole("member-admin") ||
            hasRole("member-developer") ||
            canAccess("access-to-motivational-texts"),
        },
        {
          name: "Insights IA",
          url: { name: "insightIA" },
          icon: Bot,
          show: hasRole("member-proprietor") || hasRole("member-developer"),
        },
        {
          name: "Webhook Logs",
          url: { name: "webhook-logs" },
          icon: Webhook,
          show:
            (hasRole("member-proprietor") ||
              hasRole("member-admin") ||
              hasRole("member-developer")) &&
            canAccess("access-to-webhook-logs"),
        },
      ],
    },
    {
      name: "Proteção",
      icon: HeartPulse,
      type: "protection",
      show:
        canAccess("access-to-protection-lists") ||
        canAccess("protection-list-report-view"),
      children: [
        {
          name: "Dashboard",
          url: { name: "protection-list-dashboard" },
          icon: LayoutDashboard,
          show:
            canAccess("access-to-protection-lists"),
        },
        {
          name: "Listas de Proteção",
          url: { name: "protection-lists" },
          icon: ShieldAlert,
          show:
            canAccess("access-to-protection-lists"),
        },
        {
          name: "Relatórios de Proteção",
          url: { name: "protection-list-reports" },
          icon: FileText,
          show:
            canAccess("protection-list-report-view"),
        },
      ],
    },
    {
      name: "Financeiro",
      icon: CircleDollarSign,
      type: "financial",
      show: canAccess("access-to-finance"),
      children: [
        {
          name: "Gerir Setores",
          url: { name: "sectors" },
          icon: Briefcase,
          show: canAccess("access-to-finance"),
        },
        {
          name: "Gerir Custos",
          url: { name: "costs" },
          icon: Rows3,
          show: canAccess("access-to-finance"),
        },
        {
          name: "Entradas e Saídas",
          url: { name: "registers" },
          icon: DollarSignIcon,
          show: canAccess("access-to-finance"),
        },
        {
          name: "Uso de recursos",
          url: { name: "financial.resource-usage" },
          icon: Rows3,
          show: canAccess("access-to-finance"),
        },
        {
          name: "Extrato do ledger",
          url: { name: "financial.ledger" },
          icon: Rows3,
          show: canAccess("access-to-finance"),
        },
      ],
    },
  ];
});

/**
 * Seção "Grupo" exibida em conjunto com o menu padrão de projeto quando o
 * workspace ativo é um grupo. O gerenciamento (projetos, membros e convites)
 * fica em uma única tela (`groups.management`).
 */
const groupNavMenu = computed<any[]>(() => {
  const id = groupNumericId.value;
  const show = groupItems.value.length > 0;

  return [
    {
      name: "Grupo",
      icon: LayoutDashboard,
      type: "group",
      show,
      children: [
        {
          name: "Visão geral",
          icon: LayoutDashboard,
          show,
          url: { name: "groups.overview", params: { id } },
        },
        {
          name: "Gerenciamento",
          icon: SquareStack,
          show,
          url: { name: "groups.management", params: { id } },
        },
      ],
    },
  ];
});

// Em workspace de grupo, as telas padrão de projeto continuam no menu:
// apenas acrescentamos a seção "Grupo".
const displayMenu = computed<any[]>(() =>
  isGroupWorkspace.value
    ? [...groupNavMenu.value, ...navMenu.value]
    : navMenu.value,
);

// Methods
const getLogoSrc = (isDarkMode: boolean, isSidebarExpanded: boolean) => {
  const logos = isDarkMode ? DARK_LOGOS : LIGHT_LOGOS;
  return isSidebarExpanded ? logos.full : logos.square;
};

const hasPermission = (permissionName: string) => {
  return !!authStore.user?.roles.some((role: any) =>
    role.permissions.some((permission: any) => {
      return permission.name === permissionName;
    }),
  );
};
const hasRole = (roleName: string): Boolean => {
  return (
    authStore.user?.roles?.some((role: any) => role.name === roleName) ?? false
  );
};

const hasPermissionInActiveProject = (permissionName: string) => {
  return !!authStore.user?.roles
    .filter(
      (role: any) =>
        activeGroupProject.value &&
        role.pivot.project_id === activeGroupProject.value.project_id!,
    )
    .some((role: any) =>
      role.permissions.some(
        (permission: any) => permission.name === permissionName,
      ),
    );
};

const canAccess = (permissionName: string) => {
  return (
    hasPermission(permissionName) ||
    hasPermissionInActiveProject(permissionName) ||
    hasRole(permissionName)
  );
};

const isMenuItemActive = (item: any) => {
  if (route.name !== item.url?.name) return false;
  const itemTab = item.url?.query?.tab;
  if (itemTab === undefined) return true;
  return (route.query.tab ?? "overview") === itemTab;
};

const getActiveMenuType = () => {
  const activeGroup = displayMenu.value.find((group: any) => {
    return group.children?.some((child: any) => child.url.name === route.name);
  });

  return activeGroup?.type || "";
};

const syncCollapsedWithRoute = () => {
  collapsed.value = getActiveMenuType();
};

const setActiveGroupProject = async (project: any) => {
  sidebarExpanded.value = false;
  configStore.loading = true;

  await workspaceStore.setActiveGroupProject(project);

  setTimeout(() => {
    configStore.loading = false;
    const isMobile = window.innerWidth < 768;
    sidebarExpanded.value = false;
    document.body.style.overflow = "";
  }, 2000);
};

const logout = async () => {
  await authStore.logout();
  router.push("/login");
};

const toggleCollapsed = (type: string) => {
  const isMobile = window.innerWidth < 768;
  if (isMobile) {
    if (type !== "") {
      collapsed.value = collapsed.value === type ? "" : type;
    } else {
      sidebarExpanded.value = false;
    }
    return;
  }

  if (!sidebarExpanded.value) {
    if (type !== "") {
      sidebarExpanded.value = true;
    }
  }

  collapsed.value = collapsed.value === type ? "" : type;
};

const handleSidebarExpand = (value: boolean) => {
  sidebarExpanded.value = value;
};

const onMouseEnter = () => {
  const isMobile = window.innerWidth < 768;
  if (!isMobile) {
    sidebarExpanded.value = true;
  }
};

const onMouseLeave = () => {
  const isMobile = window.innerWidth < 768;
  if (!isMobile) {
    sidebarExpanded.value = false;
    syncCollapsedWithRoute();
  }
};

const toggleSidebar = () => {
  const isMobile = window.innerWidth < 768;
  if (isMobile) {
    sidebarExpanded.value = !sidebarExpanded.value;
  } else {
    router.push({ name: "home" });
  }
};

// Hooks
watch(
  () => route.name,
  () => syncCollapsedWithRoute(),
  { immediate: true, deep: true },
);

watch(
  activeGroupProject,
  async () => {
    if (!activeGroupProject.value) return;

    // Workspace de Grupo: o acesso é pela participação no Grupo (owner/membro),
    // sem exigir permissão/acesso a projeto (client pode não estar no projeto).
    if (activeGroupProject.value.type === "group") {
      const groupId = String(activeGroupProject.value.id);
      const isGroupMember = (
        (authStore.user as any)?.group_projects ?? []
      ).some((groupProject: any) => String(groupProject.id) === groupId);

      if (!isGroupMember) await router.push({ name: "home" });
      return;
    }

    const required = route.meta.permissions as string | string[] | undefined;
    const is = authStore.user?.roles
      .filter(
        (role: any) =>
          role.pivot.project_id === activeGroupProject.value?.project_id,
      )
      .some(
        (role: any) =>
          !required || role.permissions.some((p: any) => required.includes(p.name)),
      );

    const hasAccess = authStore.user?.access_type === "member" || is;

    if (!hasAccess) await router.push({ name: "home" });
  },
  { immediate: true },
);
</script>
