<template>
  <Dialog :open="open" @update:open="(value) => emit('update:open', value)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Cadastro da empresa · {{ project?.name }}</DialogTitle>
        <DialogDescription>
          Dados preenchidos pelo cliente no primeiro acesso. Só member-admin e member-proprietor veem esta tela.
        </DialogDescription>
      </DialogHeader>

      <div v-if="isLoading" class="grid gap-3">
        <Skeleton class="h-16 w-full" />
        <Skeleton class="h-40 w-full" />
      </div>

      <div v-else-if="view" class="grid gap-4 text-sm">
        <div v-if="view.onboarding" class="flex flex-wrap items-center gap-2 rounded-md border px-3 py-2">
          <Badge :class="statusTone">{{ statusLabel }}</Badge>
          <span class="text-muted-foreground">
            {{ view.onboarding.user.name }} · {{ view.onboarding.user.email }}
            <template v-if="view.onboarding.requested_by"> · pedido por {{ view.onboarding.requested_by }}</template>
          </span>
        </div>

        <div v-if="view.billing && view.billing.billing_cycle === 'prepaid'" class="rounded-md border">
          <div class="border-b bg-muted/40 px-3 py-2 font-semibold">Plano</div>
          <dl class="grid grid-cols-[170px_1fr] gap-x-3 gap-y-1.5 px-3 py-2.5">
            <dt class="text-muted-foreground">Plano</dt>
            <dd>{{ view.billing.plan_name ?? "—" }}</dd>
            <dt class="text-muted-foreground">Setup</dt>
            <dd>
              {{ formatMoney(view.billing.setup_fee) }}
              <template v-if="view.billing.setup_invoice">
                · {{ view.billing.setup_invoice.paid_at ? `pago em ${formatDate(view.billing.setup_invoice.paid_at)}` : "aguardando pagamento" }}
              </template>
            </dd>
            <dt class="text-muted-foreground">Recorrência</dt>
            <dd>{{ formatMoney(view.billing.recurring_fee) }} a cada 30 dias</dd>
            <dt class="text-muted-foreground">Próxima renovação</dt>
            <dd>{{ view.billing.next_renewal_on ? formatDate(view.billing.next_renewal_on) : "depois do setup" }}</dd>
            <dt class="text-muted-foreground">Cobrança da renovação</dt>
            <dd>
              <template v-if="view.billing.saved_card">
                Automática no cartão {{ view.billing.saved_card.brand ?? "" }} final {{ view.billing.saved_card.last4 ?? "—" }}
              </template>
              <template v-else>Fatura para pagar (PIX ou cartão)</template>
            </dd>
          </dl>
        </div>

        <template v-if="view.registration && !editing">
          <div v-for="block in blocks" :key="block.title" class="rounded-md border">
            <div class="border-b bg-muted/40 px-3 py-2 font-semibold">{{ block.title }}</div>
            <dl class="grid grid-cols-[170px_1fr] gap-x-3 gap-y-1.5 px-3 py-2.5">
              <template v-for="row in block.rows" :key="row[0]">
                <dt class="text-muted-foreground">{{ row[0] }}</dt>
                <dd class="break-words">{{ row[1] || "—" }}</dd>
              </template>
            </dl>
          </div>
          <p class="text-xs text-muted-foreground">
            Enviado em {{ formatDate(view.registration.completed_at) }}<template v-if="view.registration.filled_by"> por {{ view.registration.filled_by }}</template>.
          </p>
        </template>

        <div v-else-if="editing" class="grid grid-cols-6 gap-3">
          <div v-for="field in editableFields" :key="field.key" class="grid gap-1" :class="field.span">
            <Label class="text-xs">{{ field.label }}</Label>
            <Input v-model="draft[field.key]" />
            <p v-if="errorFor(field.key)" class="text-xs text-destructive">{{ errorFor(field.key) }}</p>
          </div>
        </div>

        <p v-else class="rounded-md border border-dashed px-3 py-6 text-center text-muted-foreground">
          {{ view.onboarding?.require_registration ? "O cliente ainda não enviou o cadastro." : "Este projeto não tem cadastro da empresa." }}
        </p>

        <div v-if="view.events?.length && !editing" class="rounded-md border">
          <div class="border-b bg-muted/40 px-3 py-2">
            <div class="font-semibold">Histórico</div>
            <p class="text-xs text-muted-foreground">Quem fez cada ação, de onde e quando. Clique numa linha para ver os detalhes.</p>
          </div>
          <ol class="divide-y">
            <li v-for="item in view.events" :key="item.id">
              <button
                type="button"
                class="flex w-full items-start gap-3 px-3 py-2 text-left hover:bg-muted/40"
                :aria-expanded="expanded === item.id"
                @click="expanded = expanded === item.id ? null : item.id"
              >
                <span class="w-[132px] shrink-0 tabular-nums text-xs text-muted-foreground">{{ formatDateTime(item.at) }}</span>
                <span class="min-w-0 flex-1">
                  <span class="font-medium">{{ eventLabel(item.event) }}</span>
                  <span class="block text-xs text-muted-foreground">
                    {{ eventActor(item) }}<template v-if="item.ip"> · {{ item.ip }}<template v-if="item.country"> ({{ item.country }})</template></template><template v-if="item.user_agent"> · {{ describeDevice(item.user_agent) }}</template>
                  </span>
                </span>
                <ChevronDown class="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform" :class="{ 'rotate-180': expanded === item.id }" />
              </button>
              <dl v-if="expanded === item.id" class="grid grid-cols-[170px_1fr] gap-x-3 gap-y-1 bg-muted/20 px-3 py-2 text-xs">
                <template v-for="row in eventDetails(item)" :key="row[0]">
                  <dt class="text-muted-foreground">{{ row[0] }}</dt>
                  <dd class="[overflow-wrap:anywhere]">{{ row[1] }}</dd>
                </template>
                <p v-if="!eventDetails(item).length" class="col-span-2 text-muted-foreground">Sem outros detalhes.</p>
              </dl>
            </li>
          </ol>
        </div>
      </div>

      <DialogFooter v-if="view?.registration" class="gap-2">
        <template v-if="editing">
          <Button variant="ghost" @click="editing = false">Cancelar</Button>
          <Button :disabled="isSaving" @click="save">
            <Spinner v-if="isSaving" class="mr-2" />Salvar
          </Button>
        </template>
        <template v-else>
          <Button variant="outline" :disabled="isSaving" @click="reopen">Pedir revisão ao cliente</Button>
          <Button @click="startEdit">Editar</Button>
        </template>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { ChevronDown } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFormErrors } from "@/composables/useFormErrors";
import { formatDate, formatMoney } from "@/lib/billing";
import { maskCep, maskCnpj, maskCpf, maskPhone } from "@/lib/brDocuments";
import { describeDevice, eventActor, eventDetails, eventLabel, formatDateTime } from "@/lib/onboardingEvents";
import { ProjectRegistrations, type ProjectRegistrationView, type RegistrationFields } from "@/services/onboarding";

const props = defineProps<{ open: boolean; project: { id: number; name: string } | null }>();
const emit = defineEmits<{ "update:open": [value: boolean] }>();

const { errorFor, handleError, clearErrors } = useFormErrors();
const view = ref<ProjectRegistrationView | null>(null);
const isLoading = ref(false);
const isSaving = ref(false);
const editing = ref(false);
const expanded = ref<number | null>(null);
const draft = reactive<Record<string, string>>({});

const editableFields: { key: keyof RegistrationFields; label: string; span: string }[] = [
  { key: "cnpj", label: "CNPJ", span: "col-span-3" },
  { key: "company_name", label: "Razão social", span: "col-span-3" },
  { key: "email", label: "E-mail", span: "col-span-3" },
  { key: "phone", label: "Número de contato", span: "col-span-3" },
  { key: "responsible", label: "Responsável", span: "col-span-6" },
  { key: "zip_code", label: "CEP", span: "col-span-2" },
  { key: "street", label: "Logradouro", span: "col-span-4" },
  { key: "number", label: "Número", span: "col-span-2" },
  { key: "complement", label: "Complemento", span: "col-span-4" },
  { key: "district", label: "Bairro", span: "col-span-2" },
  { key: "city", label: "Cidade", span: "col-span-3" },
  { key: "state", label: "UF", span: "col-span-1" },
  { key: "legal_name", label: "Representante legal", span: "col-span-6" },
  { key: "legal_cpf", label: "CPF", span: "col-span-3" },
  { key: "legal_rg", label: "RG", span: "col-span-3" },
  { key: "legal_email", label: "E-mail do representante", span: "col-span-3" },
  { key: "legal_phone", label: "Contato do representante", span: "col-span-3" },
];

const statusLabel = computed(() => {
  const o = view.value?.onboarding;
  if (!o) return "";
  if (o.completed_at) return `Liberado em ${formatDate(o.completed_at)}`;
  return o.step === "payment" ? "Aguardando pagamento" : "Aguardando cadastro";
});
const statusTone = computed(() =>
  view.value?.onboarding?.completed_at ? "bg-green-100 text-green-800 hover:bg-green-100" : "bg-amber-100 text-amber-800 hover:bg-amber-100",
);

const blocks = computed(() => {
  const r = view.value?.registration;
  if (!r) return [];
  const address = [
    [r.street, r.number].filter(Boolean).join(", ") + (r.complement ? ` – ${r.complement}` : ""),
    r.district,
    [r.city, r.state].filter(Boolean).join("/"),
    r.zip_code ? `CEP ${maskCep(r.zip_code)}` : "",
  ].filter(Boolean).join(" · ");

  return [
    {
      title: "Pessoa jurídica",
      rows: [
        ["Razão social", r.company_name],
        ["CNPJ", maskCnpj(r.cnpj ?? "")],
        ["E-mail", r.email],
        ["Número de contato", maskPhone(r.phone ?? "")],
        ["Responsável", r.responsible],
        ["Endereço", address],
      ],
    },
    {
      title: "Representante legal",
      rows: [
        ["Nome", r.legal_name],
        ["CPF", maskCpf(r.legal_cpf ?? "")],
        ["RG", r.legal_rg],
        ["E-mail", r.legal_email],
        ["Número de contato", maskPhone(r.legal_phone ?? "")],
      ],
    },
  ];
});

async function load() {
  if (!props.project) return;
  isLoading.value = true;
  editing.value = false;
  try {
    view.value = await ProjectRegistrations.show(props.project.id);
  } catch {
    view.value = null;
    toast.error("Não foi possível carregar o cadastro da empresa.");
  } finally {
    isLoading.value = false;
  }
}

function startEdit() {
  clearErrors();
  for (const field of editableFields) draft[field.key] = String(view.value?.registration?.[field.key] ?? "");
  editing.value = true;
}

async function save() {
  if (!props.project) return;
  isSaving.value = true;
  clearErrors();
  try {
    view.value = await ProjectRegistrations.update(props.project.id, { ...draft });
    editing.value = false;
    toast.success("Cadastro atualizado.");
  } catch (error) {
    handleError(error);
  } finally {
    isSaving.value = false;
  }
}

async function reopen() {
  if (!props.project) return;
  isSaving.value = true;
  try {
    view.value = await ProjectRegistrations.reopen(props.project.id);
    toast.success("No próximo acesso o cliente revisa e confirma o cadastro.");
  } finally {
    isSaving.value = false;
  }
}

watch(
  () => [props.open, props.project?.id],
  ([open]) => {
    if (open) load();
  },
  { immediate: true },
);
</script>
