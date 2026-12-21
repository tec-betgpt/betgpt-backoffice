<template>
  <Button @click="openDialog()" size="icon" variant="ghost" :disabled="isLoading.show">
    <Spinner v-if="isLoading.show" class="h-4 w-4 animate-spin" />
    <PencilLine v-else />
  </Button>

  <Dialog v-model:open="isDialog">
    <DialogContent class="max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Editar Serviço</DialogTitle>
        <DialogDescription>
          Editar esse serviço/plano irá atualizar os valores das novas faturas.
        </DialogDescription>
      </DialogHeader>
      <form @submit.prevent="onSubmit">
        <div class="grid gap-4 py-4">
          <div class="gap-4">
            <Label for="name">Nome</Label>
            <Input v-model="form.name" placeholder="Digite aqui" class="mt-2" />
          </div>

          <div class="grid grid-cols-2 items-center gap-4 my-2">
            <Label class="mb-2">Cobrança</Label>
            <Select v-model="form.billing_cycle">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="monthly">Mensal, pelo mês fechado</SelectItem>
                <SelectItem value="prepaid">Pré-paga, a cada 30 dias</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <NumberField
            v-if="form.billing_cycle === 'prepaid'"
            id="setup_fee"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :step="0.01"
            :min="0"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.setup_fee"
          >
            <Label for="setup_fee" class="mb-2">Setup sugerido (R$)</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>

          <NumberField
            id="monthly_fee"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :step="0.01"
            :min="0"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.monthly_fee"
          >
            <Label for="monthly_fee" class="mb-2">{{ form.billing_cycle === 'prepaid' ? "Recorrência sugerida (R$)" : "Valor fixo sugerido (R$)" }}</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>

          <NumberField
            id="included_usage"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :step="0.01"
            :min="0"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.included_usage"
          >
            <Label for="included_usage" class="mb-2">Franquia sugerida (R$)</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
          <p class="-mt-2 text-xs text-muted-foreground">Preenchem o contrato quando este plano é escolhido para uma conta.</p>

          <NumberField
            class="grid grid-cols-2 items-center gap-4 my-2"
            id="price_user_project"
            :step="0.01"
            :default-value="1"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.price_project"
          >
            <Label for="price_user_project" class="mb-2">Preço por Projeto</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>

          <NumberField
            id="price_user_project"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :step="0.01"
            :default-value="1"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.price_user_project"
          >
            <Label for="price_user_project" class="mb-2">Usuário por Projeto</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>

          <NumberField
            id="price_ai_token"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :step="0.01"
            :default-value="1"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.price_ai_token"
          >
            <Label for="price_ai_token" class="mb-2">Token/I.A.</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>

          <NumberField
            id="price_email"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :step="0.01"
            :default-value="1"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.price_email"
          >
            <Label for="price_email" class="mb-2">Preço por E-mail</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>

          <NumberField
            id="price_sync_google_analytics"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :step="0.01"
            :default-value="1"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.price_sync_google_analytics"
          >
            <Label for="price_sync_google_analytics" class="mb-2">Sincronização Google Analytics</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>

          <NumberField
            id="price_sms_funnel"
            :step="0.01"
            :min="0"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :default-value="0.01"
            :format-options="{
              style: 'currency',
              currency: 'BRL',
              minimumFractionDigits: 2
            }"
            v-model="form.price_sms_funnel"
          >
            <Label for="price_sms_funnel" class="mb-2">Sincronização SMS Funnel®</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>

          <NumberField
            id="price_percent_by_deposit"
            class="grid grid-cols-2 items-center gap-4 my-2"
            :step="0.01"
            :min="0"
            :default-value="0.05"
            :format-options="{
              minimumFractionDigits: 2
            }"
            v-model="form.price_percent_by_deposit"
          >
            <Label for="price_percent_by_deposit" class="mb-2">Percentual por Entrada (%)</Label>
            <NumberFieldContent>
              <NumberFieldDecrement />
              <NumberFieldInput />
              <NumberFieldIncrement />
            </NumberFieldContent>
          </NumberField>
        </div>
        <DialogFooter>
          <Button type="submit" :disabled="isLoading.onSubmit">
            {{ isLoading.onSubmit ? "Atualizando..." : "Atualizar" }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import {ref, watch} from "vue";
import { PencilLine } from "lucide-vue-next";
import { toast } from "vue-sonner";
import Services from "@/services/services";
import {
  NumberField,
  NumberFieldContent,
  NumberFieldDecrement,
  NumberFieldIncrement, NumberFieldInput
} from "@/components/ui/number-field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {Dialog} from "@/components/ui/dialog";
import {Spinner} from "@/components/ui/spinner";

const props = defineProps<{
  row: any,
  reload: () => Promise<void>
}>();

const isLoading = ref({
  onSubmit: false,
  show: false
});
const isDialog = ref(false);
const form = ref({
  name: '',
  is_active: 1,
  monthly_fee: 0,
  setup_fee: 0,
  billing_cycle: 'monthly',
  included_usage: 0,
  price_project: 0,
  price_user_project: 0,
  price_ai_token: 0,
  price_email: 0,
  price_sync_google_analytics: 0,
  price_sms_funnel: 0,
  price_percent_by_deposit: 0.01
});

const onSubmit = async () => {
  isLoading.value.onSubmit = true

  try {
    await Services.update(props.row.id, form.value)
    await props.reload();
    isDialog.value = false;
    toast("Sucesso", { description: "Serviço atualizado com sucesso." });
  } catch (error: any) {
    toast.error("Ops!", { description: error.response.data.message, duration: 3000 });
  }

  isLoading.value.onSubmit = false;
}

const show = async () => {
  isLoading.value.show = true

  try {
    const service = await Services.show(props.row.id)
    form.value = {
      ...service,
      monthly_fee: Number(service.monthly_fee ?? 0),
      setup_fee: Number(service.setup_fee ?? 0),
      billing_cycle: service.billing_cycle ?? 'monthly',
      included_usage: Number(service.included_usage ?? 0),
    }
  } catch (e) {
    console.error(e)
  }

  isLoading.value.show = false
}

const openDialog = async () => {
  await show()
  isDialog.value = true;
}
</script>
