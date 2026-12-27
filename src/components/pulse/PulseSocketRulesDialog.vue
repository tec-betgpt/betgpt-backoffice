<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>{{ isDataLayer ? "Eventos do dataLayer (GTM)" : "Mensagens do WebSocket do site" }}</DialogTitle>
        <DialogDescription v-if="isDataLayer">
          O Pulse lê os eventos que o site já manda ao Google Tag Manager (aposta, depósito, cadastro) e registra como
          eventos. Para achar os nomes: no GTM, veja os acionadores de "Evento personalizado" e as variáveis da camada de dados.
        </DialogDescription>
        <DialogDescription v-else>
          O Pulse lê as mensagens que o site já recebe em tempo real (saldo, depósito, jogo aberto) e registra como
          eventos. Para achar os nomes: abra o site logado, F12 › Rede › WS › Mensagens.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <div v-if="!isDataLayer" class="space-y-1.5">
          <Label>Trecho da URL do socket (opcional)</Label>
          <Input v-model="form.url" class="font-mono" placeholder="api.meusite.com/socket.io" maxlength="255" />
          <p class="text-xs text-muted-foreground">Vazio lê todos os sockets do site.</p>
        </div>

        <div v-for="(rule, index) in form.rules" :key="index" class="space-y-3 rounded-lg border p-4">
          <div class="flex items-center justify-between gap-2">
            <p class="text-sm font-medium">Regra {{ index + 1 }}</p>
            <Button size="sm" variant="ghost" class="text-destructive" @click="form.rules.splice(index, 1)">Remover</Button>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>{{ isDataLayer ? "Evento do dataLayer *" : "Mensagem *" }}</Label>
              <Input v-model="rule.message" class="font-mono" :placeholder="isDataLayer ? 'place_bet' : 'balance-change'" maxlength="100" />
            </div>
            <div class="space-y-1.5">
              <Label>Evento no Pulse</Label>
              <Input v-model="rule.event" class="font-mono" placeholder="apostou" maxlength="100" />
              <p class="text-xs text-muted-foreground">Vazio só serve para lembrar a mensagem.</p>
            </div>
            <div class="space-y-1.5">
              <Label>Campo do valor</Label>
              <Input v-model="rule.value_path" class="font-mono" :placeholder="isDataLayer ? 'value' : 'amount'" maxlength="100" />
            </div>
            <div class="space-y-1.5">
              <Label>Dividir por</Label>
              <Input v-model="rule.divide_by" type="number" min="1" placeholder="100 quando vem em centavos" />
            </div>
            <div class="space-y-1.5">
              <Label>Quando registrar</Label>
              <Select v-model="rule.when">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="option in whenOptions" :key="option.value" :value="option.value">{{ option.label }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-1.5">
              <Label>Campos que vão junto</Label>
              <Input v-model="rule.fields" class="font-mono" placeholder="game, currency" />
              <p class="text-xs text-muted-foreground">Separe por vírgula. Use ponto para campos dentro de outros.</p>
            </div>
            <div class="space-y-1.5">
              <Label>Só quando (opcional)</Label>
              <div class="flex items-center gap-2">
                <Input v-model="rule.only_if_path" class="font-mono" placeholder="section" maxlength="100" />
                <span class="text-sm text-muted-foreground">=</span>
                <Input v-model="rule.only_if_value" class="font-mono" placeholder="deposit" maxlength="100" />
              </div>
              <p class="text-xs text-muted-foreground">Registra só quando o campo tem esse valor.</p>
            </div>
            <div class="space-y-1.5">
              <Label>Uma vez por (opcional)</Label>
              <Input v-model="rule.once_path" class="font-mono" placeholder="transaction_id" maxlength="100" />
              <p class="text-xs text-muted-foreground">Campo com o id da transação: a mesma não conta duas vezes.</p>
            </div>
            <div v-if="lookups?.length" class="space-y-1.5 sm:col-span-2">
              <Label>Completar com uma consulta (opcional)</Label>
              <div class="grid gap-2 sm:grid-cols-3">
                <Select v-model="rule.lookup">
                  <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem :value="NO_LOOKUP">Nenhuma</SelectItem>
                    <SelectItem v-for="name in lookups" :key="name" :value="name">{{ name }}</SelectItem>
                  </SelectContent>
                </Select>
                <Input
                  v-model="rule.lookup_key_path"
                  :disabled="rule.lookup === NO_LOOKUP"
                  class="font-mono"
                  placeholder="payload.account_id"
                  maxlength="100"
                />
                <Input v-model="rule.lookup_skip" :disabled="rule.lookup === NO_LOOKUP" class="font-mono" placeholder="Ignorar: demo" />
              </div>
              <p class="text-xs text-muted-foreground">
                Campo da mensagem com o id e valores que fazem o evento ser ignorado (separados por vírgula). O valor achado vai
                junto no evento.
              </p>
            </div>
          </div>
          <div class="flex flex-col gap-2 sm:flex-row sm:gap-6">
            <label class="flex items-center gap-2 text-sm">
              <Checkbox v-model:checked="rule.remember" />
              Lembrar nesta página (ex.: o jogo aberto)
            </label>
            <label class="flex items-center gap-2 text-sm">
              <Checkbox v-model:checked="rule.needs_context" />
              Só depois de uma mensagem lembrada (ex.: só dentro do jogo)
            </label>
          </div>
        </div>

        <div class="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" :disabled="form.rules.length >= 20" @click="form.rules.push(blankRule())">Adicionar regra</Button>
          <Button v-if="!form.rules.length && isDataLayer" size="sm" variant="ghost" @click="useGa4Example">Começar pelos eventos padrão do GA4</Button>
          <Button v-else-if="!form.rules.length" size="sm" variant="ghost" @click="useCasinoExample">Começar pelo exemplo de cassino</Button>
        </div>

        <div class="rounded-md bg-muted p-3 text-xs text-muted-foreground">
          Com "o valor cai" ou "o valor sobe", o evento leva <code class="font-mono text-foreground">valor</code> (a
          diferença), <code class="font-mono text-foreground">variacao</code> e <code class="font-mono text-foreground">saldo</code>.
          Em "toda mensagem", leva o <code class="font-mono text-foreground">valor</code> lido. Os eventos aparecem na linha
          do tempo do jogador e servem de gatilho nas jornadas.
        </div>
      </div>

      <DialogFooter class="gap-2">
        <Button v-if="hasSaved" variant="ghost" class="mr-auto" :disabled="busy" @click="emit('save', null)">Remover tudo</Button>
        <Button variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button :disabled="busy || !valid" @click="emit('save', payload())">
          <Spinner v-if="busy" class="mr-2 size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import type { SiteSocketConfig, SiteSocketWhen } from "@/services/siteTracking";

const props = defineProps<{
  open: boolean;
  config: SiteSocketConfig | null | undefined;
  busy: boolean;
  source?: "socket" | "datalayer";
  lookups?: string[];
}>();
const emit = defineEmits<{ "update:open": [value: boolean]; save: [config: SiteSocketConfig | null] }>();

const isDataLayer = computed(() => props.source === "datalayer");

type RuleForm = {
  message: string;
  event: string;
  value_path: string;
  divide_by: string | number;
  when: SiteSocketWhen;
  fields: string;
  remember: boolean;
  needs_context: boolean;
  only_if_path: string;
  only_if_value: string;
  once_path: string;
  lookup: string;
  lookup_key_path: string;
  lookup_skip: string;
};

// O Select não aceita valor vazio.
const NO_LOOKUP = "__none__";

const whenOptions: { value: SiteSocketWhen; label: string }[] = [
  { value: "always", label: "Toda mensagem" },
  { value: "change", label: "Quando o valor muda" },
  { value: "down", label: "Quando o valor cai" },
  { value: "up", label: "Quando o valor sobe" },
];

const blankRule = (): RuleForm => ({
  message: "",
  event: "",
  value_path: "",
  divide_by: "",
  when: "always",
  fields: "",
  remember: false,
  needs_context: false,
  only_if_path: "",
  only_if_value: "",
  once_path: "",
  lookup: NO_LOOKUP,
  lookup_key_path: "",
  lookup_skip: "",
});

const form = ref<{ url: string; rules: RuleForm[] }>({ url: "", rules: [] });
const hasSaved = computed(() => Boolean(props.config?.rules?.length));

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = {
      url: props.config?.url ?? "",
      rules: (props.config?.rules ?? []).map((rule) => ({
        message: rule.message,
        event: rule.event ?? "",
        value_path: rule.value_path ?? "",
        divide_by: rule.divide_by ?? "",
        when: rule.when ?? "always",
        fields: (rule.fields ?? []).join(", "),
        remember: Boolean(rule.remember),
        needs_context: Boolean(rule.needs_context),
        only_if_path: rule.only_if_path ?? "",
        only_if_value: rule.only_if_value ?? "",
        once_path: rule.once_path ?? "",
        lookup: rule.lookup ?? NO_LOOKUP,
        lookup_key_path: rule.lookup_key_path ?? "",
        lookup_skip: (rule.lookup_skip ?? []).join(", "),
      })),
    };
  },
  { immediate: true },
);

// Ponto de partida comum em cassinos com socket.io; os nomes precisam ser conferidos no site do cliente.
const useCasinoExample = () => {
  form.value.rules = [
    { ...blankRule(), message: "game-session", fields: "game", remember: true },
    { ...blankRule(), message: "balance-change", event: "apostou", value_path: "amount", divide_by: 100, when: "down", needs_context: true },
    { ...blankRule(), message: "balance-change", event: "ganhou", value_path: "amount", divide_by: 100, when: "up", needs_context: true },
    { ...blankRule(), message: "deposit-paid", event: "depositou", value_path: "amount", divide_by: 100 },
  ];
};

// Nomes recomendados pelo Google para GA4; confira os do site no GTM.
const useGa4Example = () => {
  form.value.rules = [
    { ...blankRule(), message: "sign_up", event: "cadastrou", fields: "method" },
    { ...blankRule(), message: "place_bet", event: "apostou", value_path: "value", fields: "game" },
    { ...blankRule(), message: "deposit_started", event: "gerou_deposito", value_path: "value", fields: "payment_type" },
    { ...blankRule(), message: "purchase", event: "depositou", value_path: "value", once_path: "transaction_id" },
  ];
};

const valid = computed(() =>
  form.value.rules.every((rule) => {
    if (!rule.message.trim()) return false;
    if (!rule.event.trim() && !rule.remember) return false;
    if (rule.lookup !== NO_LOOKUP && !rule.lookup_key_path.trim()) return false;
    return rule.when === "always" || Boolean(rule.value_path.trim());
  }),
);

const payload = (): SiteSocketConfig | null => {
  if (!form.value.rules.length) return null;
  return {
    url: isDataLayer.value ? null : form.value.url.trim() || null,
    rules: form.value.rules.map((rule) => ({
      message: rule.message.trim(),
      event: rule.event.trim() || null,
      value_path: rule.value_path.trim() || null,
      divide_by: Number(rule.divide_by) > 1 ? Number(rule.divide_by) : null,
      when: rule.when,
      fields: rule.fields.split(",").map((field) => field.trim()).filter(Boolean),
      remember: rule.remember,
      needs_context: rule.needs_context,
      only_if_path: rule.only_if_path.trim() || null,
      only_if_value: rule.only_if_path.trim() ? rule.only_if_value.trim() : null,
      once_path: rule.once_path.trim() || null,
      ...(rule.lookup === NO_LOOKUP
        ? { lookup: null, lookup_key_path: null, lookup_skip: null }
        : {
            lookup: rule.lookup,
            lookup_key_path: rule.lookup_key_path.trim(),
            lookup_skip: rule.lookup_skip.split(",").map((value) => value.trim()).filter(Boolean),
          }),
    })),
  };
};
</script>
