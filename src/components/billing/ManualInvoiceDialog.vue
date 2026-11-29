<template>
  <Dialog :open="open" @update:open="(value) => emit('update:open', value)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Nova fatura avulsa</DialogTitle>
        <DialogDescription>Cobrança fora da mensalidade. Vai para o dono da conta como qualquer fatura.</DialogDescription>
      </DialogHeader>

      <form id="manual-invoice-form" class="grid gap-4" @submit.prevent="save">
        <div class="grid gap-4 sm:grid-cols-2">
          <div class="grid content-start gap-1.5">
            <Label>Conta</Label>
            <SearchableCombobox
              v-model="userId"
              :options="account ? [account] : []"
              :load-options="searchAccounts"
              placeholder="Escolha a conta"
              search-placeholder="Buscar conta..."
              empty-text="Nenhuma conta encontrada."
              content-class="w-[320px]"
            />
          </div>
          <div class="grid content-start gap-1.5">
            <Label for="manual-due">Vencimento</Label>
            <Input id="manual-due" v-model="dueAt" type="date" />
            <p v-if="errorFor('due_at')" class="text-xs text-destructive">{{ errorFor("due_at") }}</p>
          </div>
        </div>

        <div class="grid gap-1.5">
          <Label for="manual-name">Nome <span class="font-normal text-muted-foreground">(opcional)</span></Label>
          <Input id="manual-name" v-model="name" placeholder="Ex.: Implantação do projeto" />
          <p v-if="errorFor('name')" class="text-xs text-destructive">{{ errorFor("name") }}</p>
        </div>

        <div class="grid gap-2">
          <Label>Itens</Label>
          <div v-for="(item, index) in items" :key="index" class="grid gap-1">
            <div class="flex items-start gap-2">
              <Input v-model="item.description" placeholder="Descrição" class="flex-1" />
              <Input v-model="item.amount" type="number" step="0.01" min="0.01" placeholder="Valor (R$)" class="w-36" />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                title="Remover item"
                :disabled="items.length === 1"
                @click="items.splice(index, 1)"
              >
                <Trash2 class="size-4" />
              </Button>
            </div>
            <p v-if="errorFor(`items.${index}.description`) || errorFor(`items.${index}.amount`)" class="text-xs text-destructive">
              {{ errorFor(`items.${index}.description`) || errorFor(`items.${index}.amount`) }}
            </p>
          </div>
          <p v-if="errorFor('items')" class="text-xs text-destructive">{{ errorFor("items") }}</p>
          <div class="flex items-center justify-between gap-2">
            <Button type="button" variant="outline" size="sm" @click="items.push({ description: '', amount: '' })">
              <Plus />
              Adicionar item
            </Button>
            <span class="text-sm">Total: <b class="tabular-nums">{{ formatMoney(total) }}</b></span>
          </div>
        </div>
      </form>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button type="submit" form="manual-invoice-form" :disabled="isSaving">
          <Spinner v-if="isSaving" class="size-4" />
          Criar fatura
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Plus, Trash2 } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import SearchableCombobox, { type SearchableComboboxOption } from "@/components/custom/SearchableCombobox.vue";
import { useFormErrors } from "@/composables/useFormErrors";
import { formatMoney, toNumber } from "@/lib/billing";
import Billing, { type InvoiceDetail } from "@/services/billing";

const props = defineProps<{
  open: boolean;
  /** Conta já escolhida no filtro da lista. */
  account?: SearchableComboboxOption | null;
}>();

const emit = defineEmits<{
  "update:open": [value: boolean];
  created: [invoice: InvoiceDetail];
}>();

const { errorFor, handleError, clearErrors } = useFormErrors();

const userId = ref<string | number | null>(null);
const dueAt = ref("");
const name = ref("");
const items = ref<{ description: string; amount: string | number }[]>([]);
const isSaving = ref(false);

const total = computed(() => items.value.reduce((sum, item) => sum + (toNumber(item.amount) ?? 0), 0));

const searchAccounts = async (term: string): Promise<SearchableComboboxOption[]> => {
  const result = await Billing.accounts({ search: term || undefined, per_page: 20 });
  return result.data.map((account) => ({ value: account.id, label: `${account.name} · ${account.email}` }));
};

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    userId.value = props.account?.value ?? null;
    dueAt.value = "";
    name.value = "";
    items.value = [{ description: "", amount: "" }];
    clearErrors();
  },
);

const save = async () => {
  if (!userId.value) {
    toast.error("Validação", { description: "Escolha a conta da fatura." });
    return;
  }
  isSaving.value = true;
  clearErrors();
  try {
    const result = await Billing.createInvoice(Number(userId.value), {
      due_at: dueAt.value,
      name: name.value.trim() || undefined,
      items: items.value.map((item) => ({ description: item.description.trim(), amount: toNumber(item.amount) ?? 0 })),
    });
    toast("Sucesso", { description: result.message || "Fatura criada." });
    emit("update:open", false);
    emit("created", result.invoice);
  } catch (error) {
    handleError(error);
  } finally {
    isSaving.value = false;
  }
};
</script>
