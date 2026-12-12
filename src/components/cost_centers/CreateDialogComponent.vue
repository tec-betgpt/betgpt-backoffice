<template>
  <Button v-if="!hideTrigger" @click="openDialog" class="bg-yellow-300 text-black dark:text-white dark:bg-gray-800">
    <Plus />
    Novo Custo
  </Button>

  <Dialog v-model:open="isDialog">
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Novo Custo</DialogTitle>
        <DialogDescription>
          Crie um novo centro de custos
        </DialogDescription>
      </DialogHeader>
      <form @submit.prevent="onSubmit">
        <div class="grid gap-4 py-4">
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="name">Categoria</Label>
            <div class="col-span-3">
              <Select v-model="costForm.name">
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Marketing e Vendas">Marketing e Vendas</SelectItem>
                  <SelectItem value="Pessoal">Pessoal</SelectItem>
                  <SelectItem value="Administrativas">Administrativas</SelectItem>
                  <SelectItem value="Tecnologia">Tecnologia</SelectItem>
                  <SelectItem value="Outros">Outros</SelectItem>
                </SelectContent>
              </Select>
              <Input
                v-if="costForm.name === 'Outros'"
                v-model="costForm.otherName"
                placeholder="Digite o nome"
                class="mt-2"
              />
              <p v-if="errorFor('name')" class="text-sm text-destructive mt-1">
                {{ errorFor('name') }}
              </p>
            </div>
          </div>
          <div class="grid grid-cols-4 items-center gap-4">
            <Label for="sector_id">Setor</Label>
            <div class="col-span-3 flex flex-col gap-2">
              <FinancialCatalogSelect v-model="costForm.sector_id" kind="sector" placeholder="Opcional — selecione um setor" class="flex-1" />
              <Button type="button" variant="outline" size="sm" class="self-end" @click="costForm.sector_id = null">
                Sem setor
              </Button>
              <p v-if="errorFor('sector_id')" class="text-sm text-destructive">
                {{ errorFor('sector_id') }}
              </p>
              <p class="text-xs text-muted-foreground">
                Opcional. O centro de custo fica vinculado ao projeto atual.
              </p>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="submit" :disabled="loadingSub">
            {{ loadingSub ? "Salvando..." : "Salvar" }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import FinancialCatalogSelect from "@/components/selects/FinancialCatalogSelect.vue";
import { ref } from "vue";
import { Plus } from "lucide-vue-next";
import { toast } from "vue-sonner";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useFormErrors } from "@/composables/useFormErrors";
import CostCenter from "@/services/costCenters";

// Sem o botão, o cadastro abre por `open()`, ex.: pelo "Criar" de um seletor.
const props = defineProps<{ reload?: () => Promise<void>; hideTrigger?: boolean }>();
const emit = defineEmits<{ saved: [] }>();

const workspaceStore = useWorkspaceStore();
const { isElevate } = useWorkspaceScope();
const activeGroupProjectId = workspaceStore.activeGroupProject?.id ?? null;
const isDialog = ref(false);
const isEditing = ref(false);
const form = ref({ type: "" });
const costForm = ref<{
  name: string;
  project_id: number | null;
  sector_id: number | null;
  user_id: number | null;
  otherName?: string;
  type: string;
}>();
const loadingSub = ref(false);
const { handleError, clearErrors, errorFor } = useFormErrors();

const onSubmit = async () => {
  if (costForm.value.project_id == null && !isElevate.value) {
    toast.error("Projeto não selecionado", { description: "Selecione um workspace com projeto ativo." });
    return;
  }
  try {
    clearErrors();

    await CostCenter.store(
      isElevate.value
        ? { ...costForm.value, project_id: null, is_elevate: true }
        : { ...costForm.value, project_id: workspaceStore.activeGroupProject!.project_id },
    )
    await props.reload?.();
    emit("saved");
    isDialog.value = false;
    toast("Sucesso", { description: "Centro de custo salvo com sucesso." });
  } catch (error: any) {
    // 422: erros de campo exibidos inline; o interceptor global já faz o toast.
    if (!handleError(error)) {
      toast.error("Ops!", { description: error?.response?.data?.message ?? "Não foi possível salvar o centro de custo.", duration: 3000 });
    }
  }

  loadingSub.value = false;
}

const openDialog = async () => {
  clearErrors();
  form.value.type = "custo";
  isEditing.value = false;
  costForm.value = {
    name: "",
    user_id: null,
    sector_id: null,
    project_id: activeGroupProjectId,
    type: "custo",
  };
  isDialog.value = true;
};

defineExpose({ open: openDialog });
</script>
