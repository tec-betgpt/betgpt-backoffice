<template>
  <div class="min-h-screen w-full bg-background">
    <header class="flex h-20 items-center justify-between px-6">
      <img
        :src="mode == 'light' ? '/logo-elevate-square-black.png' : '/logo-elevate-square-white.png'"
        class="h-14"
        alt="Logo Elevate"
      />
      <div class="flex items-center gap-4">
        <span v-if="savedAt" class="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span class="h-1.5 w-1.5 rounded-full bg-green-600"></span>Rascunho salvo
        </span>
        <Button variant="ghost" size="sm" @click="logout">Sair</Button>
      </div>
    </header>

    <main class="mx-auto w-full max-w-[600px] px-5 pb-24 pt-2">
      <div v-if="loading" class="flex justify-center py-24">
        <LucideSpinner class="h-6 w-6 animate-spin text-muted-foreground" />
      </div>

      <div v-else-if="finished" class="py-16 text-center">
        <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-green-600 dark:bg-green-950/50 dark:text-green-400">
          <Check class="h-7 w-7" />
        </div>
        <h1 class="text-2xl font-semibold tracking-tight">Tudo certo!</h1>
        <p class="mt-1 text-muted-foreground">
          {{ state?.require_registration ? "Cadastro concluído." : "Plano ativo." }} Liberando a Elevate para você…
        </p>
      </div>

      <template v-else-if="state?.required">
        <!-- Pagamento do setup -->
        <template v-if="screen === 'payment'">
          <h1 class="text-2xl font-semibold tracking-tight">Olá, {{ firstName }} 👋</h1>
          <p class="mb-7 mt-1.5 leading-relaxed text-muted-foreground">
            Seu plano para o workspace <b class="text-foreground">{{ state.project?.name }}</b> está pronto.
            É só ativar para começar a usar a Elevate.
          </p>

          <section class="rounded-xl border p-6">
            <h2 class="text-base font-semibold">Ative o seu plano</h2>
            <p class="mb-5 text-sm text-muted-foreground">Escolha como pagar. A confirmação aparece aqui assim que o pagamento cair.</p>

            <div class="mb-5 grid gap-3 rounded-lg border p-4">
              <div class="flex items-center justify-between font-semibold">
                {{ payment?.plan_name ?? "Plano Elevate" }}
                <span class="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">{{ state.project?.name }}</span>
              </div>
              <div class="flex items-baseline justify-between text-sm">
                <span>Setup (ativação), pago hoje</span>
                <b class="text-xl tracking-tight">{{ money(payment?.setup_fee) }}</b>
              </div>
              <button
                type="button"
                class="justify-self-start text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground"
                @click="showRenewal = !showRenewal"
              >
                {{ showRenewal ? "Ocultar informações" : "Ver mais informações" }}
              </button>
              <div v-if="showRenewal" class="grid gap-1.5 border-t pt-3 text-xs leading-relaxed text-muted-foreground">
                <div class="flex items-baseline justify-between">
                  <span>Renovação a cada {{ payment?.cycle_days ?? 30 }} dias</span>
                  <span>{{ money(payment?.recurring_fee) }}</span>
                </div>
                <p>
                  A primeira renovação vence em <b class="text-foreground">{{ date(payment?.first_renewal_on) }}</b>,
                  {{ payment?.cycle_days ?? 30 }} dias depois deste pagamento.
                </p>
              </div>
            </div>

            <div v-if="payment?.paid" class="rounded-lg border border-green-200 bg-green-50 p-5 text-center text-green-950 dark:border-green-900 dark:bg-green-950/40 dark:text-green-50">
              <div class="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-white text-green-600 dark:bg-green-900/60 dark:text-green-300">
                <Check class="h-5 w-5" />
              </div>
              <b class="block">Pagamento confirmado</b>
              <span class="text-sm text-green-800 dark:text-green-300">O recibo foi para o seu e-mail.</span>
            </div>

            <template v-else>
              <div class="mb-4 inline-flex rounded-md bg-muted p-1">
                <button
                  v-for="m in methods"
                  :key="m.value"
                  type="button"
                  class="rounded px-3.5 py-1.5 text-sm"
                  :class="method === m.value ? 'bg-background font-medium shadow-sm' : 'text-muted-foreground'"
                  @click="method = m.value"
                >
                  {{ m.label }}
                </button>
              </div>

              <div v-if="method === 'pix'" class="grid items-center gap-5 sm:grid-cols-[168px_1fr]">
                <div class="flex h-[168px] w-[168px] items-center justify-center rounded-lg border bg-white p-2">
                  <img v-if="pix?.qr_code_image" :src="pix.qr_code_image" alt="QR Code PIX" class="h-full w-full" />
                  <LucideSpinner v-else-if="pixLoading" class="h-5 w-5 animate-spin text-muted-foreground" />
                  <Button v-else variant="outline" size="sm" @click="loadPix">Gerar PIX</Button>
                </div>
                <div>
                  <b class="text-sm">Pague com PIX</b>
                  <p class="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Abra o app do banco, escaneie o QR Code ou use o PIX copia e cola. A confirmação aparece aqui sozinha.
                  </p>
                  <div class="mt-2 flex gap-2">
                    <Input :model-value="pix?.copy_paste ?? ''" readonly class="font-mono text-xs text-muted-foreground" />
                    <Button variant="outline" size="sm" :disabled="!pix" @click="copyPix">{{ copied ? "Copiado ✓" : "Copiar" }}</Button>
                  </div>
                  <p v-if="pixError" class="mt-2 text-xs text-destructive">{{ pixError }}</p>
                  <div v-else class="mt-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <LucideSpinner class="h-3.5 w-3.5 animate-spin" />Aguardando o pagamento…
                  </div>
                </div>
              </div>

              <div v-else>
                <p class="mb-3 text-sm leading-relaxed text-muted-foreground">
                  Você vai para a página segura do Asaas para pagar com cartão. Quando voltar, a confirmação aparece aqui.
                  O cartão fica salvo e as renovações são cobradas nele automaticamente.
                </p>
                <Button variant="outline" :disabled="cardLoading" @click="payWithCard">
                  <LucideSpinner v-if="cardLoading" class="mr-2 h-4 w-4 animate-spin" />
                  Pagar {{ money(payment?.setup_fee) }} com cartão ↗
                </Button>
              </div>
            </template>

            <div class="mt-5 flex justify-end">
              <Button :disabled="!payment?.paid" @click="afterPayment">
                {{ state.require_registration ? "Continuar" : "Entrar na Elevate" }} →
              </Button>
            </div>
          </section>
        </template>

        <!-- Cadastro da empresa -->
        <template v-else>
          <template v-if="regStep === 'company'">
            <p v-if="state.require_payment" class="mb-2 text-xs font-medium text-green-700 dark:text-green-400">✓ Plano ativo</p>
            <h1 class="text-2xl font-semibold tracking-tight">
              <template v-if="state.require_payment">Agora, os dados da empresa</template>
              <template v-else>Olá, {{ firstName }} 👋</template>
            </h1>
            <p class="mb-7 mt-1.5 leading-relaxed text-muted-foreground">
              <template v-if="state.require_payment">Usamos esses dados no contrato e na cobrança. Você só faz isso uma vez.</template>
              <template v-else>
                Antes de liberar a Elevate para o workspace <b class="text-foreground">{{ state.project?.name }}</b>,
                precisamos de alguns dados da sua empresa. Você só faz isso uma vez.
              </template>
            </p>
          </template>

          <section v-if="regStep === 'company'" class="rounded-xl border p-6">
            <h2 class="text-base font-semibold">Dados da pessoa jurídica</h2>
            <p class="mb-5 text-sm text-muted-foreground">Digite o CNPJ: a gente busca os dados na Receita e você só confere.</p>

            <div class="grid grid-cols-6 gap-x-3 gap-y-3.5">
              <Field class="col-span-6" label="CNPJ" :error="errors.cnpj">
                <div class="relative">
                  <Input v-model="form.cnpj" inputmode="numeric" placeholder="00.000.000/0000-00" @update:model-value="onCnpj" />
                  <LucideSpinner v-if="cnpjLoading" class="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                </div>
                <p v-if="cnpjOk" class="text-xs text-green-700 dark:text-green-400">✓ CNPJ válido</p>
              </Field>

              <div v-if="form.company_name" class="col-span-6 rounded-lg border border-green-200 bg-green-50 px-3.5 py-3 text-sm leading-snug text-green-950 dark:border-green-900 dark:bg-green-950/40 dark:text-green-50">
                <b class="block">{{ form.company_name }}</b>
                <span v-if="form.trade_name" class="text-green-800 dark:text-green-300">Nome fantasia: {{ form.trade_name }}<br /></span>
                <span class="text-green-800 dark:text-green-300">Encontramos a empresa na Receita e preenchemos o que deu. Confira abaixo.</span>
              </div>

              <Field class="col-span-6 sm:col-span-3" label="E-mail da empresa" :error="errors.email">
                <Input v-model="form.email" type="email" placeholder="contato@empresa.com.br" />
              </Field>
              <Field class="col-span-6 sm:col-span-3" label="Número de contato" :error="errors.phone">
                <Input v-model="form.phone" inputmode="tel" placeholder="(00) 00000-0000" @update:model-value="(v) => (form.phone = maskPhone(String(v)))" />
              </Field>
              <Field class="col-span-6" label="Responsável" :error="errors.responsible">
                <Input v-model="form.responsible" placeholder="Quem responde pela conta no dia a dia" />
              </Field>

              <div class="col-span-6 mt-1 border-t pt-3.5 text-sm font-semibold">Endereço</div>
              <Field class="col-span-6 sm:col-span-2" label="CEP" :error="errors.zip_code">
                <div class="relative">
                  <Input v-model="form.zip_code" inputmode="numeric" placeholder="00000-000" @update:model-value="onCep" />
                  <LucideSpinner v-if="cepLoading" class="absolute right-3 top-2.5 h-4 w-4 animate-spin text-muted-foreground" />
                </div>
              </Field>
              <Field class="col-span-6 sm:col-span-4" label="Logradouro" :error="errors.street">
                <Input v-model="form.street" />
              </Field>
              <Field class="col-span-6 sm:col-span-2" label="Número" :error="errors.number">
                <Input ref="numberInput" v-model="form.number" />
              </Field>
              <Field class="col-span-6 sm:col-span-4" label="Complemento" optional :error="errors.complement">
                <Input v-model="form.complement" />
              </Field>
              <Field class="col-span-6 sm:col-span-2" label="Bairro" :error="errors.district">
                <Input v-model="form.district" />
              </Field>
              <Field class="col-span-4 sm:col-span-3" label="Cidade" :error="errors.city">
                <Input v-model="form.city" />
              </Field>
              <Field class="col-span-2 sm:col-span-1" label="UF" :error="errors.state">
                <Input v-model="form.state" maxlength="2" class="uppercase" />
              </Field>
            </div>

            <div class="mt-5 flex justify-end">
              <Button @click="goTo('legal')">Continuar →</Button>
            </div>
          </section>

          <section v-else-if="regStep === 'legal'" class="rounded-xl border p-6">
            <h2 class="text-base font-semibold">Representante legal</h2>
            <p class="mb-5 text-sm text-muted-foreground">Quem assina pela empresa: aparece no contrato.</p>

            <label class="mb-4 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed px-3.5 py-3 hover:bg-muted/40">
              <Checkbox :checked="isMe" @update:checked="toggleMe" />
              <span class="text-sm">
                <b>Sou eu o representante legal</b>
                <small class="block text-muted-foreground">Preenche nome e e-mail com os dados da sua conta.</small>
              </span>
            </label>

            <div class="grid grid-cols-6 gap-x-3 gap-y-3.5">
              <Field class="col-span-6" label="Nome do representante legal" :error="errors.legal_name">
                <Input v-model="form.legal_name" :placeholder="partnerHint" />
              </Field>
              <Field class="col-span-6 sm:col-span-3" label="CPF" :error="errors.legal_cpf">
                <Input v-model="form.legal_cpf" inputmode="numeric" placeholder="000.000.000-00" @update:model-value="(v) => (form.legal_cpf = maskCpf(String(v)))" />
                <p v-if="cpfOk" class="text-xs text-green-700 dark:text-green-400">✓ CPF válido</p>
              </Field>
              <Field class="col-span-6 sm:col-span-3" label="RG" :error="errors.legal_rg">
                <Input v-model="form.legal_rg" placeholder="00.000.000-0" />
              </Field>
              <Field class="col-span-6 sm:col-span-3" label="E-mail" :error="errors.legal_email">
                <Input v-model="form.legal_email" type="email" />
              </Field>
              <Field class="col-span-6 sm:col-span-3" label="Número de contato" :error="errors.legal_phone">
                <Input v-model="form.legal_phone" inputmode="tel" placeholder="(00) 00000-0000" @update:model-value="(v) => (form.legal_phone = maskPhone(String(v)))" />
              </Field>
            </div>

            <div class="mt-5 flex justify-between">
              <Button variant="outline" @click="regStep = 'company'">← Voltar</Button>
              <Button @click="goTo('review')">Continuar →</Button>
            </div>
          </section>

          <section v-else class="rounded-xl border p-6">
            <h2 class="text-base font-semibold">Confira antes de enviar</h2>
            <p class="mb-5 text-sm text-muted-foreground">Se algo estiver errado, clique em Editar.</p>

            <div class="grid gap-3.5">
              <div v-for="block in review" :key="block.title" class="rounded-lg border">
                <div class="flex items-center justify-between rounded-t-lg border-b bg-muted/40 px-3.5 py-2 text-sm font-semibold">
                  {{ block.title }}
                  <Button variant="ghost" size="sm" @click="regStep = block.step">Editar</Button>
                </div>
                <dl class="grid grid-cols-1 gap-x-3 gap-y-1.5 px-3.5 py-2.5 text-sm sm:grid-cols-[170px_1fr]">
                  <template v-for="row in block.rows" :key="row[0]">
                    <dt class="text-muted-foreground">{{ row[0] }}</dt>
                    <dd>{{ row[1] || "—" }}</dd>
                  </template>
                </dl>
              </div>
            </div>

            <label class="mt-4 flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed">
              <Checkbox class="mt-0.5" :checked="declared" @update:checked="(v) => (declared = !!v)" />
              <span>{{ declarationText }}</span>
            </label>
            <p v-if="errors.declaration_accepted" class="mt-1 text-xs text-destructive">{{ errors.declaration_accepted }}</p>

            <div class="mt-5 flex justify-between">
              <Button variant="outline" @click="regStep = 'legal'">← Voltar</Button>
              <Button :disabled="!declared || submitting" @click="submit">
                <LucideSpinner v-if="submitting" class="mr-2 h-4 w-4 animate-spin" />
                Confirmar e entrar na Elevate
              </Button>
            </div>
          </section>

          <p class="mt-4 text-center text-xs text-muted-foreground">
            🔒 CPF e RG ficam criptografados e só a equipe Elevate responsável pela sua conta tem acesso.
          </p>
        </template>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useColorMode } from "@vueuse/core";
import { Check, Loader2 as LucideSpinner } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/stores/auth";
import Onboarding, { type OnboardingState, type PixCharge, type RegistrationFields } from "@/services/onboarding";
import { maskCep, maskCnpj, maskCpf, maskPhone, onlyDigits, validCnpj, validCpf } from "@/lib/brDocuments";

const Field = defineComponent({
  props: { label: String, error: String, optional: Boolean },
  setup(props, { slots }) {
    return () =>
      h("div", { class: "grid content-start gap-1.5" }, [
        h(Label, { class: "text-xs font-semibold" }, () => [
          props.label,
          props.optional ? h("span", { class: "font-normal text-muted-foreground" }, " (opcional)") : null,
        ]),
        slots.default?.(),
        props.error ? h("p", { class: "text-xs text-destructive" }, props.error) : null,
      ]);
  },
});

const router = useRouter();
const authStore = useAuthStore();
const mode = useColorMode();

const loading = ref(true);
const finished = ref(false);
const state = ref<OnboardingState | null>(null);
const screen = ref<"payment" | "registration">("payment");
let paidHere = false;
const regStep = ref<"company" | "legal" | "review">("company");

const methods = [
  { value: "pix", label: "PIX" },
  { value: "card", label: "Cartão de crédito" },
] as const;
const method = ref<"pix" | "card">("pix");
const pix = ref<PixCharge | null>(null);
const pixLoading = ref(false);
const pixError = ref("");
const copied = ref(false);
const cardLoading = ref(false);
const showRenewal = ref(false);

const emptyForm = (): RegistrationFields => ({
  cnpj: "", company_name: "", trade_name: "", email: "", phone: "", responsible: "",
  zip_code: "", street: "", number: "", complement: "", district: "", city: "", state: "",
  legal_name: "", legal_cpf: "", legal_rg: "", legal_email: "", legal_phone: "",
});
const form = reactive<RegistrationFields>(emptyForm());
const errors = reactive<Record<string, string>>({});
const isMe = ref(false);
const declared = ref(false);
const declarationText = computed(
  () =>
    state.value?.registration?.declaration ??
    "Declaro que as informações acima são verdadeiras e autorizo a Elevate a usá-las para cadastro, contrato e cobrança.",
);
const submitting = ref(false);
const savedAt = ref<number | null>(null);
const cnpjLoading = ref(false);
const cepLoading = ref(false);
const partnerHint = ref("");
const numberInput = ref();

let poll: ReturnType<typeof setInterval> | null = null;
let draftTimer: ReturnType<typeof setTimeout> | null = null;
let hydrating = true;

const payment = computed(() => state.value?.payment ?? null);
const firstName = computed(() => (state.value?.user?.name ?? authStore.user?.first_name ?? "").split(" ")[0]);
const cnpjSituation = ref("");
const cnpjInactive = computed(() => !!cnpjSituation.value && cnpjSituation.value !== "ATIVA");
const cnpjOk = computed(() => validCnpj(form.cnpj) && !cnpjInactive.value);
const cpfOk = computed(() => validCpf(form.legal_cpf));

const money = (value?: number | null) =>
  (value ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const date = (value?: string | null) => (value ? value.split("-").reverse().join("/") : "—");

const review = computed(() => [
  {
    title: "Pessoa jurídica",
    step: "company" as const,
    rows: [
      ["Razão social", form.company_name],
      ["CNPJ", form.cnpj],
      ["E-mail", form.email],
      ["Número de contato", form.phone],
      ["Responsável", form.responsible],
      ["Endereço", address()],
    ],
  },
  {
    title: "Representante legal",
    step: "legal" as const,
    rows: [
      ["Nome", form.legal_name],
      ["CPF", form.legal_cpf],
      ["RG", form.legal_rg],
      ["E-mail", form.legal_email],
      ["Número de contato", form.legal_phone],
    ],
  },
]);

function address() {
  const line = [form.street, form.number].filter(Boolean).join(", ") + (form.complement ? ` – ${form.complement}` : "");
  const city = [form.city, form.state?.toUpperCase()].filter(Boolean).join("/");
  return [line, form.district, city, form.zip_code ? `CEP ${form.zip_code}` : ""].filter(Boolean).join(" · ");
}

function applyState(next: OnboardingState) {
  state.value = next;

  if (!next.required) {
    finish();
    return;
  }

  // A confirmação do pagamento só fica na tela se ele caiu agora; numa revisão do cadastro vai direto ao formulário.
  if (next.step === "payment") paidHere = true;
  screen.value = next.step === "payment" || (paidHere && screen.value === "payment") ? "payment" : "registration";

  if (next.step === "payment") startPolling();
  else stopPolling();
}

function hydrateDraft(draft: Partial<RegistrationFields> | null | undefined) {
  hydrating = true;
  Object.assign(form, emptyForm());
  for (const [key, value] of Object.entries(draft ?? {})) {
    if (value != null && key in form) (form as any)[key] = String(value);
  }
  if (form.cnpj) form.cnpj = maskCnpj(form.cnpj);
  if (form.legal_cpf) form.legal_cpf = maskCpf(form.legal_cpf);
  if (form.phone) form.phone = maskPhone(form.phone);
  if (form.legal_phone) form.legal_phone = maskPhone(form.legal_phone);
  if (form.zip_code) form.zip_code = maskCep(form.zip_code);
  setTimeout(() => (hydrating = false));
}

async function load() {
  try {
    const next = await Onboarding.state();
    hydrateDraft(next.registration?.draft);
    applyState(next);
    if (next.step === "payment") loadPix();
  } catch {
    toast.error("Não foi possível carregar o primeiro acesso. Tente de novo em instantes.");
  } finally {
    loading.value = false;
  }
}

async function loadPix() {
  if (pix.value || pixLoading.value) return;
  pixLoading.value = true;
  pixError.value = "";
  try {
    pix.value = await Onboarding.pix();
  } catch (error: any) {
    if (error?.response?.status === 409) return refresh();
    pixError.value = error?.response?.data?.message ?? "Não foi possível gerar o PIX agora. Tente de novo em instantes.";
  } finally {
    pixLoading.value = false;
  }
}

async function refresh() {
  try {
    applyState(await Onboarding.state());
  } catch {
    // tenta de novo no próximo ciclo
  }
}

function startPolling() {
  if (poll) return;
  poll = setInterval(refresh, 5000);
}

function stopPolling() {
  if (poll) clearInterval(poll);
  poll = null;
}

async function copyPix() {
  if (!pix.value) return;
  await navigator.clipboard.writeText(pix.value.copy_paste);
  copied.value = true;
  setTimeout(() => (copied.value = false), 2000);
}

async function payWithCard() {
  cardLoading.value = true;
  try {
    window.open(await Onboarding.card(), "_blank", "noopener");
  } catch (error: any) {
    toast.error(error?.response?.data?.message ?? "Não foi possível abrir o pagamento com cartão.");
  } finally {
    cardLoading.value = false;
  }
}

function afterPayment() {
  if (!state.value?.require_registration || state.value.registration?.completed) {
    refresh();
    return;
  }
  screen.value = "registration";
  regStep.value = "company";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

let lastCnpj = "";
async function onCnpj(value: string | number) {
  form.cnpj = maskCnpj(String(value));
  const digits = onlyDigits(form.cnpj);
  delete errors.cnpj;

  if (digits.length < 14) {
    cnpjSituation.value = "";
    lastCnpj = "";
    return;
  }
  if (!validCnpj(digits)) {
    errors.cnpj = "CNPJ inválido. Confira os números.";
    return;
  }
  if (digits === lastCnpj) return;
  lastCnpj = digits;

  cnpjLoading.value = true;
  try {
    const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
    if (!response.ok) return;
    const d = await response.json();
    cnpjSituation.value = String(d.descricao_situacao_cadastral ?? "").toUpperCase();
    if (cnpjInactive.value) {
      errors.cnpj = inactiveMessage();
      form.company_name = "";
      form.trade_name = "";
      return;
    }
    const fill = (key: keyof RegistrationFields, v?: string | null) => {
      if (v && !form[key]) (form as any)[key] = v;
    };
    form.company_name = d.razao_social ?? "";
    form.trade_name = d.nome_fantasia ?? "";
    fill("email", (d.email ?? "").toLowerCase());
    fill("phone", d.ddd_telefone_1 ? maskPhone(String(d.ddd_telefone_1)) : "");
    fill("zip_code", d.cep ? maskCep(String(d.cep)) : "");
    fill("street", [d.descricao_tipo_de_logradouro, d.logradouro].filter(Boolean).join(" "));
    fill("number", d.numero);
    fill("complement", d.complemento);
    fill("district", d.bairro);
    fill("city", d.municipio);
    fill("state", d.uf);
    const partner = (d.qsa ?? []).find((s: any) => /administrador|diretor|presidente/i.test(s.qualificacao_socio ?? "")) ?? d.qsa?.[0];
    if (partner?.nome_socio) partnerHint.value = `Sócio-administrador na Receita: ${titleCase(partner.nome_socio)}`;
  } catch {
    // sem a Receita, o cliente preenche à mão
  } finally {
    cnpjLoading.value = false;
  }
}

async function onCep(value: string | number) {
  form.zip_code = maskCep(String(value));
  const digits = onlyDigits(form.zip_code);
  if (digits.length !== 8) return;

  cepLoading.value = true;
  try {
    const response = await fetch(`https://brasilapi.com.br/api/cep/v1/${digits}`);
    if (!response.ok) return;
    const d = await response.json();
    form.street = d.street || form.street;
    form.district = d.neighborhood || form.district;
    form.city = d.city || form.city;
    form.state = d.state || form.state;
    numberInput.value?.$el?.focus?.();
  } catch {
    // CEP fora do ar: segue manual
  } finally {
    cepLoading.value = false;
  }
}

function inactiveMessage() {
  return `Este CNPJ está ${cnpjSituation.value} na Receita. Só liberamos empresas com situação ATIVA.`;
}

function titleCase(value: string) {
  return value
    .toLowerCase()
    .replace(/(^|\s)(\S)/g, (_, a, b) => a + b.toUpperCase())
    .replace(/\b(De|Da|Do|Dos|Das|E)\b/g, (w) => w.toLowerCase());
}

function toggleMe(value: boolean | string) {
  isMe.value = !!value;
  form.legal_name = isMe.value ? state.value?.user?.name ?? "" : "";
  form.legal_email = isMe.value ? state.value?.user?.email ?? "" : "";
}

const companyFields: (keyof RegistrationFields)[] = ["cnpj", "email", "phone", "responsible", "zip_code", "street", "number", "district", "city", "state"];
const legalFields: (keyof RegistrationFields)[] = ["legal_name", "legal_cpf", "legal_rg", "legal_email", "legal_phone"];

function check(fields: (keyof RegistrationFields)[]) {
  fields.forEach((f) => delete errors[f]);
  for (const f of fields) {
    if (!String(form[f] ?? "").trim()) errors[f] = "Preencha este campo.";
  }
  if (fields.includes("cnpj") && form.cnpj && !validCnpj(form.cnpj)) errors.cnpj = "CNPJ inválido. Confira os números.";
  else if (fields.includes("cnpj") && cnpjInactive.value) errors.cnpj = inactiveMessage();
  if (fields.includes("legal_cpf") && form.legal_cpf && !validCpf(form.legal_cpf)) errors.legal_cpf = "CPF inválido. Confira os números.";
  if (fields.includes("state") && form.state && form.state.trim().length !== 2) errors.state = "Use a sigla, com 2 letras.";
  return fields.every((f) => !errors[f]);
}

function goTo(step: "legal" | "review") {
  if (!check(step === "legal" ? companyFields : legalFields)) return;
  regStep.value = step;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function submit() {
  if (!check([...companyFields, ...legalFields])) {
    regStep.value = companyFields.some((f) => errors[f]) ? "company" : "legal";
    return;
  }

  submitting.value = true;
  try {
    applyState(await Onboarding.submit({ ...form }, declared.value));
  } catch (error: any) {
    const fieldErrors = error?.response?.data?.errors ?? {};
    for (const [key, value] of Object.entries(fieldErrors)) errors[key] = Array.isArray(value) ? String(value[0]) : String(value);
    if (Object.keys(fieldErrors).length) {
      regStep.value = companyFields.some((f) => errors[f]) ? "company" : "legal";
    } else {
      toast.error(error?.response?.data?.message ?? "Não foi possível enviar o cadastro.");
    }
  } finally {
    submitting.value = false;
  }
}

function finish() {
  stopPolling();
  finished.value = true;
  if (authStore.user) authStore.user.onboarding_pending = false;
  setTimeout(() => router.replace("/"), 1800);
}

watch(
  form,
  () => {
    if (hydrating || screen.value !== "registration") return;
    if (draftTimer) clearTimeout(draftTimer);
    draftTimer = setTimeout(async () => {
      try {
        await Onboarding.saveDraft({ ...form });
        savedAt.value = Date.now();
        setTimeout(() => (savedAt.value = null), 1600);
      } catch {
        // o rascunho é só conforto: o envio valida tudo de novo
      }
    }, 800);
  },
  { deep: true },
);

watch(method, (value) => {
  if (value === "pix") loadPix();
});

async function logout() {
  stopPolling();
  await authStore.logout();
  router.push("/login");
}

onMounted(() => {
  if (!authStore.user) {
    router.replace("/login");
    return;
  }
  load();
});

onBeforeUnmount(() => {
  stopPolling();
  if (draftTimer) clearTimeout(draftTimer);
});
</script>
