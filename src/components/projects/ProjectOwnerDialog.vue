<template>
  <Dialog :open="open" @update:open="(value) => emit('update:open', value)">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Dono da conta · {{ project?.name }}</DialogTitle>
        <DialogDescription>
          O dono é quem recebe e paga as faturas deste projeto. A equipe do projeto não recebe fatura.
        </DialogDescription>
      </DialogHeader>

      <div class="grid gap-4">
        <div class="grid gap-1.5">
          <Label>Dono atual</Label>
          <Skeleton v-if="isLoading" class="h-12 w-full" />
          <div v-else-if="owner?.owner" class="rounded-md border px-3 py-2 text-sm">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-medium">{{ owner.owner.name }}</span>
              <Badge v-if="owner.owner.is_member" variant="secondary" class="font-normal">Elevate</Badge>
            </div>
            <div class="text-xs text-muted-foreground">{{ owner.owner.email }}</div>
          </div>
          <p v-else class="rounded-md border border-dashed px-3 py-2 text-sm text-muted-foreground">Sem dono definido.</p>
        </div>

        <div class="grid gap-1.5">
          <Label>Novo dono</Label>
          <SearchableCombobox
            v-model="candidateId"
            :load-options="searchCandidates"
            placeholder="Buscar usuário cliente"
            search-placeholder="Nome ou e-mail..."
            empty-text="Nenhum usuário encontrado."
            content-class="w-[360px]"
          />
          <p v-if="errorFor('user_id')" class="text-xs text-destructive">{{ errorFor("user_id") }}</p>
          <p class="text-xs text-muted-foreground">Quem ainda não tem perfil no projeto entra como proprietário.</p>
        </div>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button :disabled="!canSave || isSaving" @click="save">
          <Spinner v-if="isSaving" class="size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import SearchableCombobox, { type SearchableComboboxOption } from "@/components/custom/SearchableCombobox.vue";
import { useFormErrors } from "@/composables/useFormErrors";
import Billing, { type ProjectOwner } from "@/services/billing";

const props = defineProps<{
  open: boolean;
  project: { id: number; name: string } | null;
}>();

const emit = defineEmits<{ "update:open": [value: boolean] }>();

const { errorFor, handleError, clearErrors } = useFormErrors();

const owner = ref<ProjectOwner | null>(null);
const candidateId = ref<string | number | null>(null);
const isLoading = ref(false);
const isSaving = ref(false);

const canSave = computed(
  () => Boolean(candidateId.value) && Number(candidateId.value) !== owner.value?.owner?.id,
);

const searchCandidates = async (search: string): Promise<SearchableComboboxOption[]> => {
  const candidates = await Billing.ownerCandidates(search.trim());
  return candidates.map((candidate) => ({ value: candidate.id, label: `${candidate.name} · ${candidate.email}` }));
};

const load = async () => {
  if (!props.project) return;
  isLoading.value = true;
  try {
    owner.value = await Billing.projectOwner(props.project.id);
  } catch (error) {
    console.error(error);
    owner.value = null;
  } finally {
    isLoading.value = false;
  }
};

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    owner.value = null;
    candidateId.value = null;
    clearErrors();
    load();
  },
);

const save = async () => {
  if (!props.project || !candidateId.value) return;
  isSaving.value = true;
  clearErrors();
  try {
    const result = await Billing.setProjectOwner(props.project.id, Number(candidateId.value));
    owner.value = result.owner;
    toast("Sucesso", { description: result.message || "Dono da conta atualizado." });
    emit("update:open", false);
  } catch (error) {
    handleError(error);
  } finally {
    isSaving.value = false;
  }
};
</script>
