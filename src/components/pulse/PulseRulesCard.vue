<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between gap-4 space-y-0">
      <div class="space-y-1.5">
        <CardTitle class="text-base">Ações no site</CardTitle>
        <CardDescription>
          O que o Elevate Pulse faz no site quando algo acontece: mostrar um pop-up, abrir uma janela ou rodar um código.
        </CardDescription>
      </div>
      <Button size="sm" @click="openForm()">
        <Plus class="mr-2 h-4 w-4" />
        Nova ação
      </Button>
    </CardHeader>
    <CardContent class="pt-0">
      <div v-if="isLoading" class="flex justify-center py-8"><Spinner /></div>
      <p v-else-if="!rules.length" class="py-6 text-center text-sm text-muted-foreground">
        Nenhuma ação criada. Exemplo: mostrar um bônus quando o jogador abre a carteira.
      </p>
      <Table v-else>
        <TableHeader>
          <TableRow>
            <TableHead>Ação</TableHead>
            <TableHead>Quando</TableHead>
            <TableHead>Para quem</TableHead>
            <TableHead class="text-right" title="Últimos 30 dias">Exibições</TableHead>
            <TableHead class="text-right" title="Últimos 30 dias">Cliques</TableHead>
            <TableHead class="text-right" title="Últimos 30 dias">Fechou</TableHead>
            <TableHead class="w-[1%]">Ativa</TableHead>
            <TableHead class="w-[1%]" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="rule in rules" :key="rule.id">
            <TableCell>
              <p class="font-medium">{{ rule.name }}</p>
              <p class="text-xs text-muted-foreground">{{ actionLabel(rule) }} · {{ frequencyLabels[rule.frequency] }}</p>
            </TableCell>
            <TableCell class="text-sm">{{ triggerLabel(rule) }}</TableCell>
            <TableCell class="text-sm">{{ audienceLabel(rule) }}</TableCell>
            <TableCell class="text-right tabular-nums">{{ rule.stats.shown }}</TableCell>
            <TableCell class="text-right tabular-nums">
              {{ rule.stats.clicked }}
              <span v-if="rule.stats.shown" class="text-xs text-muted-foreground">({{ percent(rule.stats.clicked, rule.stats.shown) }})</span>
            </TableCell>
            <TableCell class="text-right tabular-nums">{{ rule.stats.closed }}</TableCell>
            <TableCell>
              <Switch
                :checked="rule.is_active"
                :disabled="!canEdit(rule)"
                @update:checked="(value: boolean) => toggle(rule, value)"
              />
            </TableCell>
            <TableCell class="whitespace-nowrap">
              <Button variant="ghost" size="icon" :disabled="!canEdit(rule)" title="Editar" @click="openForm(rule)">
                <Pencil class="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" :disabled="!canEdit(rule)" title="Excluir" @click="remove(rule)">
                <Trash2 class="h-4 w-4" />
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>

  <Dialog v-model:open="isFormOpen">
    <DialogContent class="max-h-[90vh] max-w-2xl overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{{ editingId ? "Editar ação" : "Nova ação no site" }}</DialogTitle>
        <DialogDescription>A ação passa a valer no site em até 5 minutos.</DialogDescription>
      </DialogHeader>

      <div class="space-y-5">
        <div class="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div class="space-y-2">
            <Label>Nome</Label>
            <Input v-model="form.name" placeholder="Ex.: Bônus na carteira" />
          </div>
          <label class="flex items-center gap-2 pb-2 text-sm">
            <Switch v-model:checked="form.is_active" />
            Ativa
          </label>
        </div>

        <section class="space-y-3 rounded-lg border p-4">
          <p class="text-sm font-semibold">Quando</p>
          <Select v-model="form.trigger_type">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="(label, value) in triggerLabels" :key="value" :value="value">{{ label }}</SelectItem>
            </SelectContent>
          </Select>

          <div v-if="form.trigger_type === 'click'" class="space-y-2">
            <Label>Elemento clicado</Label>
            <Input v-model="form.trigger_config.selector" placeholder="#depositar ou .botao-deposito" />
            <p class="text-xs text-muted-foreground">Seletor CSS do botão ou link no site do cliente.</p>
          </div>
          <div v-if="form.trigger_type === 'time_on_page'" class="space-y-2">
            <Label>Segundos na página</Label>
            <Input v-model.number="form.trigger_config.seconds" type="number" min="1" max="3600" />
          </div>
          <div v-if="form.trigger_type === 'scroll'" class="space-y-2">
            <Label>Quanto da página rolou (%)</Label>
            <Input v-model.number="form.trigger_config.percent" type="number" min="10" max="100" />
          </div>

          <div class="grid gap-3 sm:grid-cols-[200px_1fr]">
            <div class="space-y-2">
              <Label>Em qual página</Label>
              <Select v-model="form.trigger_config.page_match">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="(label, value) in pageMatchLabels" :key="value" :value="value">{{ label }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div v-if="form.trigger_config.page_match !== 'any'" class="space-y-2">
              <Label>Página</Label>
              <Input v-model="form.trigger_config.page_value" placeholder="/user/wallet" />
            </div>
          </div>
        </section>

        <section class="space-y-3 rounded-lg border p-4">
          <p class="text-sm font-semibold">O que fazer</p>
          <Select v-model="form.action_type">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="popup">Mostrar um pop-up</SelectItem>
              <SelectItem value="iframe">Abrir uma janela com um link (ex.: um jogo)</SelectItem>
              <SelectItem value="code" :disabled="!isMember">Rodar um código (só a equipe Elevate)</SelectItem>
            </SelectContent>
          </Select>

          <div v-if="form.action_type === 'popup'" class="space-y-2">
            <Label>Template de pop-up</Label>
            <Select
              :model-value="form.action_config.marketing_asset_id ? String(form.action_config.marketing_asset_id) : ''"
              @update:model-value="(value) => (form.action_config.marketing_asset_id = Number(value))"
            >
              <SelectTrigger><SelectValue placeholder="Escolha um template" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="asset in popups" :key="asset.id" :value="String(asset.id)">{{ asset.name }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-muted-foreground">
              <template v-if="!popups.length">Nenhum template de pop-up neste projeto. </template>
              Os pop-ups são criados em
              <RouterLink :to="{ name: 'marketing.popups' }" class="text-primary underline">Marketing › PopUps</RouterLink>.
            </p>
          </div>

          <div v-if="form.action_type === 'iframe'" class="space-y-2">
            <Label>Endereço (https)</Label>
            <Input v-model="form.action_config.url" placeholder="https://..." />
          </div>

          <div v-if="form.action_type !== 'code'" class="grid grid-cols-2 gap-3">
            <div class="space-y-2">
              <Label>Largura (px)</Label>
              <Input v-model.number="form.action_config.width" type="number" min="200" max="1600" placeholder="Automática" />
            </div>
            <div class="space-y-2">
              <Label>Altura (px)</Label>
              <Input v-model.number="form.action_config.height" type="number" min="200" max="1200" placeholder="Automática" />
            </div>
          </div>

          <div v-if="form.action_type === 'code'" class="space-y-2">
            <Label>HTML / JavaScript</Label>
            <Textarea v-model="form.action_config.html" rows="8" class="font-mono text-xs" placeholder="<script>...</script>" />
            <p class="text-xs text-muted-foreground">Roda dentro do site do cliente. Confira com o cliente antes de ativar.</p>
          </div>
        </section>

        <section class="space-y-3 rounded-lg border p-4">
          <p class="text-sm font-semibold">Para quem e quantas vezes</p>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-2">
              <Label>Para quem</Label>
              <Select v-model="form.audience">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="(label, value) in audienceLabels" :key="value" :value="value">{{ label }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-2">
              <Label>Frequência</Label>
              <Select v-model="form.frequency">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="(label, value) in frequencyLabels" :key="value" :value="value">{{ label }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div v-if="form.audience === 'target_audience'" class="space-y-2">
            <Label>Público alvo</Label>
            <Select
              :model-value="form.target_audience_id ? String(form.target_audience_id) : ''"
              @update:model-value="(value) => (form.target_audience_id = Number(value))"
            >
              <SelectTrigger><SelectValue placeholder="Escolha um público" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="audience in audiences" :key="audience.id" :value="String(audience.id)">{{ audience.name }}</SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-muted-foreground">Vale para jogadores logados que estão no público; a lista do público é atualizada uma vez por dia.</p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-2">
              <Label>Começa em (opcional)</Label>
              <Input v-model="startsAt" type="datetime-local" />
            </div>
            <div class="space-y-2">
              <Label>Termina em (opcional)</Label>
              <Input v-model="endsAt" type="datetime-local" />
            </div>
          </div>
        </section>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="isFormOpen = false">Cancelar</Button>
        <Button :disabled="isSaving" @click="save">
          <Spinner v-if="isSaving" class="mr-2 h-4 w-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Pencil, Plus, Trash2 } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStore } from "@/stores/auth";
import { listMarketingAssets } from "@/services/marketingAssets";
import TargetAudienceService from "@/services/targetAudience";
import SiteTracking, { type SiteRule, type SiteRuleInput } from "@/services/siteTracking";

const props = defineProps<{ projectId: number }>();

const authStore = useAuthStore();
const isMember = computed(() => (authStore.user as { access_type?: string } | null)?.access_type === "member");

const rules = ref<SiteRule[]>([]);
const popups = ref<{ id: number; name: string }[]>([]);
const audiences = ref<{ id: number; name: string }[]>([]);
const isLoading = ref(true);
const isFormOpen = ref(false);
const isSaving = ref(false);
const editingId = ref<number | null>(null);
type FormState = Omit<SiteRuleInput, "trigger_config" | "action_config"> & {
  trigger_config: {
    page_match: NonNullable<SiteRuleInput["trigger_config"]["page_match"]>;
    page_value: string;
    selector: string;
    seconds: number | undefined;
    percent: number | undefined;
  };
  action_config: {
    marketing_asset_id: number | undefined;
    html: string;
    url: string;
    width: number | undefined;
    height: number | undefined;
  };
};

const form = ref<FormState>(emptyForm());
const startsAt = ref("");
const endsAt = ref("");

const triggerLabels = {
  pageview: "Ao abrir uma página",
  click: "Ao clicar em um elemento",
  time_on_page: "Depois de um tempo na página",
  scroll: "Ao rolar a página",
} as const;

const pageMatchLabels = {
  any: "Qualquer página",
  equals: "Endereço igual a",
  contains: "Endereço contém",
  starts_with: "Endereço começa com",
} as const;

const audienceLabels = {
  all: "Todos os visitantes",
  logged_in: "Só jogadores logados",
  anonymous: "Só quem não está logado",
  target_audience: "Um público alvo",
} as const;

const frequencyLabels = {
  session: "Uma vez por sessão",
  day: "Uma vez por dia",
  once: "Só uma vez",
  always: "Sempre que acontecer",
} as const;

function emptyForm(): FormState {
  return {
    name: "",
    is_active: true,
    trigger_type: "pageview",
    trigger_config: { page_match: "any", page_value: "", selector: "", seconds: 10, percent: 50 },
    action_type: "popup",
    action_config: { marketing_asset_id: undefined, html: "", url: "", width: undefined, height: undefined },
    audience: "all",
    target_audience_id: null,
    frequency: "session",
    starts_at: null,
    ends_at: null,
  };
}

const canEdit = (rule: SiteRule) => rule.action_type !== "code" || isMember.value;

const percent = (part: number, total: number) => `${Math.round((part / total) * 100)}%`;

const pageText = (rule: SiteRule) => {
  const { page_match: match, page_value: value } = rule.trigger_config;
  if (!match || match === "any") return "em qualquer página";
  return match === "equals" ? `em ${value}` : match === "contains" ? `em páginas com "${value}"` : `em ${value}*`;
};

const triggerLabel = (rule: SiteRule) => {
  const config = rule.trigger_config;
  const when = {
    pageview: "Ao abrir",
    click: `Ao clicar em ${config.selector}`,
    time_on_page: `Após ${config.seconds} s`,
    scroll: `Ao rolar ${config.percent}%`,
  }[rule.trigger_type];
  return `${when} ${pageText(rule)}`;
};

const actionLabel = (rule: SiteRule) => {
  if (rule.action_type === "popup") {
    const asset = popups.value.find((item) => item.id === rule.action_config.marketing_asset_id);
    return `Pop-up${asset ? `: ${asset.name}` : ""}`;
  }
  return rule.action_type === "iframe" ? "Janela com link" : "Código";
};

const audienceLabel = (rule: SiteRule) => {
  if (rule.audience !== "target_audience") return audienceLabels[rule.audience];
  const audience = audiences.value.find((item) => item.id === rule.target_audience_id);
  return `Público: ${audience?.name ?? `#${rule.target_audience_id}`}`;
};

// O input datetime-local trabalha no horário do navegador; a API recebe nesse mesmo horário.
const toLocalInput = (iso: string | null) => {
  if (!iso) return "";
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const fromLocalInput = (value: string) => (value ? value.replace("T", " ") + ":00" : null);

const load = async () => {
  isLoading.value = true;
  try {
    const [ruleList, assetList, audienceList] = await Promise.all([
      SiteTracking.rules(props.projectId),
      listMarketingAssets({ project_id: props.projectId, channel: "popup", per_page: 100 }).catch(() => ({ items: [] })),
      TargetAudienceService.index({ filter_id: props.projectId, per_page: 200 }).catch(() => null),
    ]);
    rules.value = ruleList;
    popups.value = assetList.items.map((asset: any) => ({ id: asset.id, name: asset.name }));
    audiences.value = (audienceList?.data?.target_audiences ?? []).map((audience: any) => ({ id: audience.id, name: audience.name }));
  } catch {
    toast.error("Erro", { description: "Não foi possível carregar as ações do site." });
  } finally {
    isLoading.value = false;
  }
};

const openForm = (rule?: SiteRule) => {
  editingId.value = rule?.id ?? null;
  const base = emptyForm();
  const defined = (config: object) => Object.fromEntries(Object.entries(config).filter(([, value]) => value != null));
  form.value = rule
    ? {
        ...base,
        ...rule,
        trigger_config: { ...base.trigger_config, ...defined(rule.trigger_config) },
        action_config: { ...base.action_config, ...defined(rule.action_config) },
      }
    : base;
  startsAt.value = toLocalInput(rule?.starts_at ?? null);
  endsAt.value = toLocalInput(rule?.ends_at ?? null);
  isFormOpen.value = true;
};

const payloadOf = (): SiteRuleInput => {
  const value = form.value;
  const trigger = value.trigger_config;
  const action = value.action_config;
  const size = { width: action.width || null, height: action.height || null };

  return {
    ...value,
    trigger_config: {
      page_match: trigger.page_match,
      page_value: trigger.page_match === "any" ? null : trigger.page_value,
      selector: value.trigger_type === "click" ? trigger.selector : null,
      seconds: value.trigger_type === "time_on_page" ? trigger.seconds : null,
      percent: value.trigger_type === "scroll" ? trigger.percent : null,
    },
    action_config:
      value.action_type === "popup"
        ? { marketing_asset_id: action.marketing_asset_id ?? null, ...size }
        : value.action_type === "iframe"
          ? { url: action.url, ...size }
          : { html: action.html },
    target_audience_id: value.audience === "target_audience" ? value.target_audience_id : null,
    starts_at: fromLocalInput(startsAt.value),
    ends_at: fromLocalInput(endsAt.value),
  };
};

const errorMessage = (error: any) => {
  const errors = error?.response?.data?.errors;
  const first = errors ? (Object.values(errors)[0] as string[] | undefined)?.[0] : null;
  return first || error?.response?.data?.message || "Não foi possível salvar a ação.";
};

const save = async () => {
  isSaving.value = true;
  try {
    const payload = payloadOf();
    if (editingId.value) await SiteTracking.updateRule(props.projectId, editingId.value, payload);
    else await SiteTracking.createRule(props.projectId, payload);
    toast.success(editingId.value ? "Ação atualizada" : "Ação criada");
    isFormOpen.value = false;
    await load();
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error) });
  } finally {
    isSaving.value = false;
  }
};

const toggle = async (rule: SiteRule, value: boolean) => {
  const previous = rule.is_active;
  rule.is_active = value;
  try {
    const { stats: _stats, id: _id, created_at: _created, ...input } = rule;
    await SiteTracking.updateRule(props.projectId, rule.id, {
      ...input,
      starts_at: fromLocalInput(toLocalInput(rule.starts_at)),
      ends_at: fromLocalInput(toLocalInput(rule.ends_at)),
    });
  } catch (error) {
    rule.is_active = previous;
    toast.error("Erro", { description: errorMessage(error) });
  }
};

const remove = async (rule: SiteRule) => {
  if (!window.confirm(`Excluir a ação "${rule.name}"?`)) return;
  try {
    await SiteTracking.deleteRule(props.projectId, rule.id);
    rules.value = rules.value.filter((item) => item.id !== rule.id);
    toast.success("Ação excluída");
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error) });
  }
};

watch(() => props.projectId, load);
onMounted(load);
</script>
