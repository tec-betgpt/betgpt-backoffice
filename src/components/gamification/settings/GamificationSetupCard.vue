<template>
  <Card v-if="!tracker">
    <CardHeader>
      <CardTitle class="text-base">Instalar o Elevate Gamificação</CardTitle>
      <CardDescription>
        Liga o módulo de gamificação no script único do Elevate (/t/e.js), compartilhado com o Elevate Pulse.
        Se o Pulse ainda não estiver instalado, a chave e o código do site são gerados aqui. Depois de instalado, o
        widget mostra missões, jogos, loja, rifas, torneios e check-in para os jogadores.
      </CardDescription>
    </CardHeader>
    <CardContent class="pt-0">
      <Button :disabled="isBusy" data-test="activate-tracker" @click="activate">
        <Spinner v-if="isBusy" class="mr-2 size-4" />
        Ativar e gerar o código
      </Button>
    </CardContent>
  </Card>

  <Card v-else>
    <CardHeader class="flex flex-row items-start justify-between gap-4 space-y-0">
      <div class="space-y-1">
        <CardTitle class="text-base">Instalação</CardTitle>
        <CardDescription>
          O módulo de gamificação usa o mesmo script único do Elevate Pulse (/t/e.js) e a mesma chave do projeto.
          Mudanças valem a partir da próxima página aberta.
        </CardDescription>
      </div>
      <div class="flex shrink-0 items-center gap-2 text-sm">
        <Label for="gamification-active" class="text-muted-foreground">{{ tracker.is_active ? "Ativo" : "Pausado" }}</Label>
        <Switch
          id="gamification-active"
          :model-value="tracker.is_active"
          :disabled="isBusy"
          data-test="tracker-active"
          @update:model-value="toggleActive"
        />
      </div>
    </CardHeader>
    <CardContent class="space-y-6 pt-0">
      <p class="text-xs text-muted-foreground">
        Status do script: <strong class="text-foreground">{{ statusLabel }}</strong>
        <span v-if="lastSeenAt"> · último acesso em {{ lastSeenAt }}</span>
      </p>

      <section class="space-y-2">
        <h3 class="text-sm font-medium">1. Código do site</h3>
        <p class="text-xs text-muted-foreground">
          Cole antes do &lt;/head&gt; de todas as páginas, ou numa tag "HTML personalizado" do Google Tag Manager disparada em
          todas as páginas. Este é o mesmo código do Elevate Pulse: um único script carrega os módulos ativos do projeto.
        </p>
        <div class="relative">
          <pre class="max-h-48 overflow-auto rounded-md bg-muted p-4 pr-28 text-xs whitespace-pre-wrap break-all">{{ tracker.snippet }}</pre>
          <Button size="sm" variant="outline" class="absolute right-2 top-2" @click="copy(tracker.snippet, 'Código copiado')">
            <Copy class="size-4" />
            Copiar
          </Button>
        </div>
      </section>

      <div class="divide-y rounded-lg border">
        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">2. Domínios do site</p>
            <p class="text-xs text-muted-foreground">Só esses domínios (e os subdomínios deles) podem usar esta chave pública. Compartilhado com o Elevate Pulse.</p>
            <p class="text-sm">
              <span v-if="tracker.allowed_domains.length" class="font-mono text-xs">{{ tracker.allowed_domains.join(", ") }}</span>
              <span v-else class="text-yellow-600 dark:text-yellow-400">Qualquer domínio. Recomendado informar.</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" data-test="open-domains" @click="openDomains">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">3. Jogador logado</p>
            <p class="text-xs text-muted-foreground">
              Onde o site guarda o id do jogador. Só o id sai do navegador; tokens nunca. Compartilhado com o Elevate Pulse.
            </p>
            <p class="text-sm">
              <span v-if="tracker.identify_source?.key" class="font-mono text-xs">{{ identifyLabel }}</span>
              <span v-else class="text-yellow-600 dark:text-yellow-400">Não configurado: só visitas anônimas.</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" data-test="open-identify" @click="openIdentify">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">4. Consentimento (LGPD)</p>
            <p class="text-xs text-muted-foreground">Se o site tem banner de cookies, o widget só identifica o jogador depois do aceite.</p>
            <p class="text-sm">
              <span v-if="tracker.consent_config?.mode === 'required'">Exige consentimento · {{ consentLabel }}</span>
              <span v-else class="text-muted-foreground">Não exige: identifica desde a primeira página.</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" data-test="open-consent" @click="openConsent">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">5. Ícone no site</p>
            <p class="text-xs text-muted-foreground">Onde o jogador abre a Central de Recompensas.</p>
            <p class="text-sm">
              <span v-if="tracker.launcher_config?.selector">
                {{ launcherIconLabel }} no cabeçalho ·
                <span class="font-mono text-xs">{{ tracker.launcher_config.selector }}</span>
              </span>
              <span v-else class="text-muted-foreground">Botão "Abrir recompensas" flutuando no canto de baixo</span>
            </p>
          </div>
          <Button size="sm" variant="outline" class="shrink-0" data-test="open-launcher" @click="openLauncher">Alterar</Button>
        </div>

        <div class="flex items-start justify-between gap-3 p-4">
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-sm font-medium">Chave</p>
            <p class="font-mono text-xs break-all">{{ tracker.public_key }}</p>
          </div>
          <Button size="sm" variant="ghost" class="shrink-0 text-destructive" @click="rotateOpen = true">Trocar chave</Button>
        </div>
      </div>
    </CardContent>
  </Card>

  <Dialog v-model:open="domainsOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Domínios do site</DialogTitle>
        <DialogDescription>Um por linha. Pode colar o endereço completo; guardamos só o domínio. Vazio aceita qualquer site.</DialogDescription>
      </DialogHeader>
      <Textarea v-model="domainsText" rows="5" class="font-mono text-sm" placeholder="meusite.com.br&#10;www.meusite.com" />
      <DialogFooter>
        <Button variant="outline" @click="domainsOpen = false">Cancelar</Button>
        <Button :disabled="isBusy" data-test="save-domains" @click="saveDomains">Salvar</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-model:open="identifyOpen">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Jogador logado</DialogTitle>
        <DialogDescription>Abra o site logado, inspecione (F12) e procure onde fica o id do usuário. Só o id sai do navegador; tokens nunca.</DialogDescription>
      </DialogHeader>
      <div class="space-y-4">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Onde fica</Label>
            <Select v-model="identifyForm.storage">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="localStorage">localStorage</SelectItem>
                <SelectItem value="sessionStorage">sessionStorage</SelectItem>
                <SelectItem value="cookie">Cookie</SelectItem>
                <SelectItem value="window">Variável global (window)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div class="space-y-1.5">
            <Label>{{ identifyForm.storage === "window" ? "Nome da variável" : identifyForm.storage === "cookie" ? "Nome do cookie" : "Chave" }}</Label>
            <Input v-model="identifyForm.key" class="font-mono" placeholder="user" maxlength="200" />
          </div>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label>Caminho até o id (opcional)</Label>
            <Input v-model="identifyForm.path" class="font-mono" placeholder="data.user.id" maxlength="200" />
            <p class="text-xs text-muted-foreground">Quando o valor é um objeto ou JSON. Separe por ponto.</p>
          </div>
          <div class="space-y-1.5">
            <Label>Campo do JWT (opcional)</Label>
            <Input v-model="identifyForm.jwt" class="font-mono" placeholder="sub" maxlength="100" />
            <p class="text-xs text-muted-foreground">Quando o valor é um token JWT: o campo com o id.</p>
          </div>
        </div>
        <div class="rounded-md bg-muted p-3 text-xs text-muted-foreground">
          Se o site não guarda o id em lugar nenhum, o time do site pode avisar o widget após o login:
          <code class="mt-1 block font-mono text-foreground">ElevateGamification.identify('ID_DO_JOGADOR')</code>
          e no logout <code class="font-mono text-foreground">ElevateGamification.reset()</code>.
        </div>
      </div>
      <DialogFooter class="gap-2">
        <Button variant="ghost" class="mr-auto" :disabled="isBusy" @click="saveIdentify(true)">Remover</Button>
        <Button variant="outline" @click="identifyOpen = false">Cancelar</Button>
        <Button :disabled="isBusy || !identifyForm.key.trim()" data-test="save-identify" @click="saveIdentify(false)">Salvar</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-model:open="consentOpen">
    <DialogContent class="sm:max-w-xl">
      <DialogHeader>
        <DialogTitle>Consentimento (LGPD)</DialogTitle>
        <DialogDescription>
          Com consentimento exigido, antes do aceite o widget não identifica o jogador nem mostra dados pessoais.
        </DialogDescription>
      </DialogHeader>
      <div class="space-y-4">
        <RadioGroup v-model="consentForm.mode" class="space-y-2">
          <div class="flex items-start gap-2">
            <RadioGroupItem id="eg-consent-none" value="none" class="mt-0.5" />
            <Label for="eg-consent-none" class="font-normal">Não exige: o site não pede consentimento para análise</Label>
          </div>
          <div class="flex items-start gap-2">
            <RadioGroupItem id="eg-consent-required" value="required" class="mt-0.5" />
            <Label for="eg-consent-required" class="font-normal">Exige consentimento do visitante</Label>
          </div>
        </RadioGroup>

        <template v-if="consentForm.mode === 'required'">
          <div class="space-y-1.5">
            <Label>Banner de cookies do site</Label>
            <Select :model-value="consentPreset" @update:model-value="applyPreset(String($event))">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="preset in consentPresets" :key="preset.id" :value="preset.id">{{ preset.label }}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div v-if="consentPreset === 'manual'" class="rounded-md bg-muted p-3 text-xs text-muted-foreground">
            O time do site chama, quando o visitante aceita:
            <code class="mt-1 block font-mono text-foreground">elevateGamificationConsent(true)</code>
            e quando recusa ou revoga: <code class="font-mono text-foreground">elevateGamificationConsent(false)</code>.
          </div>
          <p v-else-if="consentPreset === 'google'" class="text-xs text-muted-foreground">
            Usa o último <span class="font-mono">analytics_storage</span> enviado ao Google (gtag ou GTM).
          </p>
          <div v-else class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Onde fica</Label>
              <Select v-model="consentForm.storage" :disabled="consentPreset !== 'custom'">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cookie">Cookie</SelectItem>
                  <SelectItem value="localStorage">localStorage</SelectItem>
                  <SelectItem value="sessionStorage">sessionStorage</SelectItem>
                  <SelectItem value="window">Variável global (window)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-1.5">
              <Label>Nome</Label>
              <Input v-model="consentForm.key" class="font-mono" :disabled="consentPreset !== 'custom'" maxlength="200" />
            </div>
            <div class="space-y-1.5">
              <Label>Caminho (opcional)</Label>
              <Input v-model="consentForm.path" class="font-mono" placeholder="categorias.analise" :disabled="consentPreset !== 'custom'" maxlength="200" />
            </div>
            <div class="space-y-1.5">
              <Label>Aceitou quando contém</Label>
              <Input v-model="consentForm.match" class="font-mono" :disabled="consentPreset !== 'custom'" maxlength="200" />
            </div>
          </div>
        </template>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="consentOpen = false">Cancelar</Button>
        <Button :disabled="isBusy" data-test="save-consent" @click="saveConsent">Salvar</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <Dialog v-model:open="launcherOpen">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Ícone no site</DialogTitle>
        <DialogDescription>Como na betsync: um ícone no cabeçalho, ao lado dos dados do jogador, que abre a Central de Recompensas.</DialogDescription>
      </DialogHeader>
      <div class="space-y-4">
        <div class="space-y-1.5">
          <Label>Onde encaixar</Label>
          <Input v-model="launcherForm.selector" class="font-mono" placeholder=".user-authenticated" maxlength="200" />
          <p class="text-xs text-muted-foreground">
            Seletor CSS do elemento do cabeçalho onde o ícone entra. Vazio, ou se não achar o elemento, aparece o botão
            "Abrir recompensas" flutuando no canto de baixo.
          </p>
        </div>
        <div class="space-y-1.5">
          <Label>Ícone</Label>
          <div class="flex gap-2">
            <Button
              v-for="option in launcherIcons"
              :key="option.value"
              type="button"
              size="sm"
              :variant="launcherForm.icon === option.value ? 'default' : 'outline'"
              @click="launcherForm.icon = option.value"
            >
              <component :is="option.icon" class="mr-2 size-4" />
              {{ option.label }}
            </Button>
          </div>
        </div>
      </div>
      <DialogFooter>
        <Button variant="outline" @click="launcherOpen = false">Cancelar</Button>
        <Button :disabled="isBusy" data-test="save-launcher" @click="saveLauncher">Salvar</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <AlertDialog v-model:open="rotateOpen">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Trocar a chave?</AlertDialogTitle>
        <AlertDialogDescription>
          A chave é compartilhada com o Elevate Pulse: a atual para de funcionar na hora para Pulse e gamificação até o código novo ser instalado no site.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction class="bg-destructive text-destructive-foreground hover:bg-destructive/90" @click="rotateKey">Trocar chave</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Copy, Gamepad2, Gift, Trophy } from "lucide-vue-next";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import GamificationTracker, { type GamificationLauncherIcon, type GamificationTrackerState } from "@/services/gamificationTracker";

const props = defineProps<{ projectId: number | null }>();

const isBusy = ref(false);
const state = ref<GamificationTrackerState>({ tracker: null, status: "not_installed", last_seen_at: null });
const tracker = computed(() => state.value.tracker);

const domainsOpen = ref(false);
const domainsText = ref("");
const identifyOpen = ref(false);
const identifyForm = ref({ storage: "localStorage" as "localStorage" | "sessionStorage" | "cookie" | "window", key: "", path: "", jwt: "" });
const consentOpen = ref(false);
const launcherOpen = ref(false);
const launcherForm = ref<{ selector: string; icon: GamificationLauncherIcon }>({ selector: "", icon: "gift" });
const launcherIcons = [
  { value: "gift", label: "Presente", icon: Gift },
  { value: "gamepad", label: "Controle", icon: Gamepad2 },
  { value: "trophy", label: "Troféu", icon: Trophy },
] as const;
const launcherIconLabel = computed(
  () => launcherIcons.find((option) => option.value === (tracker.value?.launcher_config?.icon ?? "gift"))?.label ?? "Presente",
);
const consentPreset = ref("cookieyes");
type ConsentStorage = "cookie" | "localStorage" | "sessionStorage" | "window" | "google";
type ConsentPreset = { id: string; label: string; storage?: ConsentStorage; key?: string; match?: string };
const consentPresets: ConsentPreset[] = [
  { id: "cookieyes", label: "CookieYes", storage: "cookie", key: "cookieyes-consent", match: "analytics:yes" },
  { id: "onetrust", label: "OneTrust", storage: "cookie", key: "OptanonConsent", match: "C0002:1" },
  { id: "cookiebot", label: "Cookiebot", storage: "cookie", key: "CookieConsent", match: "statistics:true" },
  { id: "complianz", label: "Complianz", storage: "cookie", key: "cmplz_statistics", match: "allow" },
  { id: "google", label: "Modo de consentimento do Google", storage: "google" },
  { id: "manual", label: "O site avisa o widget pelo código" },
  { id: "custom", label: "Outro banner (configurar)" },
];
const consentForm = ref({ mode: "none" as "none" | "required", storage: "cookie" as ConsentStorage, key: "", path: "", match: "" });
const rotateOpen = ref(false);

const statusLabel = computed(() => {
  switch (state.value.status) {
    case "active": return "Ativo (recebendo acessos)";
    case "waiting": return "Aguardando instalação no site";
    case "idle": return "Ocioso (sem acessos recentes)";
    case "disabled": return "Pausado";
    default: return "Não instalado";
  }
});

const lastSeenAt = computed(() => {
  if (!state.value.last_seen_at) return "";
  return new Date(state.value.last_seen_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
});

const identifyLabel = computed(() => {
  const source = tracker.value?.identify_source;
  if (!source) return "";
  return [source.storage, source.key, source.path || null, source.jwt ? `jwt:${source.jwt}` : null].filter(Boolean).join(" › ");
});

const consentLabel = computed(() => {
  const config = tracker.value?.consent_config;
  if (!config) return "";
  const preset = consentPresets.find((item) => item.id !== "custom" && item.storage === config.storage && (item.storage === "google" || (item.key === config.key && item.match === config.match)));
  return preset?.label ?? `${config.storage ?? ""} ${config.key ?? ""}`.trim();
});

const presetFor = (config: { storage?: string | null; key?: string | null; match?: string | null } | null | undefined) => {
  if (!config?.storage) return "manual";
  const found = consentPresets.find((preset) => preset.id !== "custom" && preset.storage === config.storage && (preset.storage === "google" || (preset.key === config.key && preset.match === config.match)));
  return found?.id ?? "custom";
};

async function load() {
  if (!props.projectId) return;
  try {
    state.value = await GamificationTracker.show(props.projectId);
  } catch {
    // mantém estado vazio; o card de ativação aparece
  }
}

async function activate() {
  if (!props.projectId) return;
  isBusy.value = true;
  try {
    state.value = await GamificationTracker.activate(props.projectId);
    toast.success("Gamificação ativada");
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error) });
  } finally {
    isBusy.value = false;
  }
}

async function save(payload: Record<string, unknown>, message: string): Promise<boolean> {
  if (!props.projectId) return false;
  isBusy.value = true;
  try {
    state.value = await GamificationTracker.updateSettings(props.projectId, payload);
    toast.success(message);
    return true;
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error) });
    return false;
  } finally {
    isBusy.value = false;
  }
}

async function toggleActive(value: boolean) {
  await save({ is_active: value }, value ? "Gamificação ativa" : "Gamificação pausada");
}

function openDomains() {
  domainsText.value = (tracker.value?.allowed_domains ?? []).join("\n");
  domainsOpen.value = true;
}

function openLauncher() {
  const config = tracker.value?.launcher_config;
  launcherForm.value = { selector: config?.selector ?? "", icon: config?.icon ?? "gift" };
  launcherOpen.value = true;
}

async function saveLauncher() {
  const selector = launcherForm.value.selector.trim();
  const payload = { launcher_config: selector ? { selector, icon: launcherForm.value.icon } : null };
  if (await save(payload, selector ? "Ícone no cabeçalho salvo" : "Botão flutuante salvo")) launcherOpen.value = false;
}

async function saveDomains() {
  const domains = domainsText.value.split("\n").map((line) => line.trim()).filter(Boolean);
  if (await save({ allowed_domains: domains }, "Domínios salvos")) domainsOpen.value = false;
}

function openIdentify() {
  const source = tracker.value?.identify_source;
  identifyForm.value = {
    storage: (source?.storage as typeof identifyForm.value.storage) ?? "localStorage",
    key: source?.key ?? "",
    path: source?.path ?? "",
    jwt: source?.jwt ?? "",
  };
  identifyOpen.value = true;
}

async function saveIdentify(remove: boolean) {
  const payload = remove
    ? { identify_source: null }
    : { identify_source: { storage: identifyForm.value.storage, key: identifyForm.value.key.trim(), path: identifyForm.value.path.trim() || null, jwt: identifyForm.value.jwt.trim() || null } };
  if (await save(payload, remove ? "Identificação removida" : "Identificação salva")) identifyOpen.value = false;
}

function openConsent() {
  const config = tracker.value?.consent_config;
  consentForm.value = {
    mode: config?.mode === "required" ? "required" : "none",
    storage: (config?.storage as ConsentStorage) ?? "cookie",
    key: config?.key ?? "",
    path: config?.path ?? "",
    match: config?.match ?? "",
  };
  consentPreset.value = presetFor(config);
  consentOpen.value = true;
}

function applyPreset(id: string) {
  consentPreset.value = id;
  const preset = consentPresets.find((item) => item.id === id);
  if (preset && id !== "custom" && id !== "manual") {
    consentForm.value = {
      ...consentForm.value,
      storage: preset.storage ?? "cookie",
      key: preset.key ?? "",
      path: "",
      match: preset.match ?? "",
    };
  }
}

async function saveConsent() {
  let payload: Record<string, unknown>;
  if (consentForm.value.mode === "none") payload = { mode: "none" };
  else if (consentPreset.value === "manual") payload = { mode: "required", storage: "window", key: "__elevateGamificationConsent", path: null, match: "" };
  else if (consentPreset.value === "google") payload = { mode: "required", storage: "google", key: null, path: null, match: "" };
  else payload = { mode: "required", storage: consentForm.value.storage, key: consentForm.value.key, path: consentForm.value.path || null, match: consentForm.value.match };

  if (await save({ consent_config: payload }, "Consentimento salvo")) consentOpen.value = false;
}

async function rotateKey() {
  if (!props.projectId) return;
  isBusy.value = true;
  try {
    state.value = await GamificationTracker.rotateKey(props.projectId);
    rotateOpen.value = false;
    toast.success("Chave trocada");
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error) });
  } finally {
    isBusy.value = false;
  }
}

async function copy(text: string, message: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = document.createElement("textarea");
    area.value = text;
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  toast.success(message);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Não foi possível concluir a ação.";
}

watch(() => props.projectId, load);
onMounted(load);
</script>
