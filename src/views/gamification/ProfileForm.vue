<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Plus, Trash2 } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  profileForm as profileFormService,
  slugify,
  SYSTEM_PROFILE_KEYS,
  type ProfileField,
  type ProfileForm,
} from "@/services/gamification/profileForm";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const saving = ref(false);
const formError = ref("");
const form = ref<ProfileForm>({
  enabled: false,
  rewardXp: 0,
  rewardPoints: 0,
  rewardFreeSpins: 0,
  fields: [],
});

const hasWorkspace = computed(() => Boolean(filterId.value));

function isSystem(field: ProfileField) {
  return (SYSTEM_PROFILE_KEYS as readonly string[]).includes(field.key);
}

function systemOptionsHint(field: ProfileField) {
  if (field.key === "jogo-favorito") return "As opções deste campo são preenchidas automaticamente com o catálogo de jogos disponíveis.";
  if (field.key === "provedor-favorito") return "As opções deste campo são preenchidas automaticamente com os provedores disponíveis.";
  return "As opções deste campo são preenchidas automaticamente com o catálogo de times disponíveis.";
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    form.value = await profileFormService.show(filterId.value as string);
  } catch {
    error.value = "Não foi possível carregar o formulário.";
  } finally {
    loading.value = false;
  }
}

function addField() {
  const nextId = Math.max(1000, ...form.value.fields.map((field) => field.id)) + 1;
  form.value.fields = [
    ...form.value.fields,
    {
      id: nextId,
      key: "",
      label: "",
      type: "select",
      required: true,
      active: true,
      sortOrder: form.value.fields.length,
      rewardEnabled: false,
      rewardXp: 5,
      rewardPoints: 5,
      rewardFreespin: null,
      options: [
        { value: "", label: "Opção 1" },
        { value: "", label: "Opção 2" },
      ],
    },
  ];
}

function removeField(index: number) {
  form.value.fields = form.value.fields.filter((_, position) => position !== index);
}

function updateField(index: number, patch: Partial<ProfileField>) {
  form.value.fields = form.value.fields.map((field, position) =>
    position === index ? { ...field, ...patch } : field,
  );
}

function addOption(index: number) {
  const field = form.value.fields[index];
  updateField(index, {
    options: [...(field.options ?? []), { value: "", label: `Opção ${(field.options?.length ?? 0) + 1}` }],
  });
}

function updateOption(fieldIndex: number, optionIndex: number, label: string) {
  const field = form.value.fields[fieldIndex];
  const options = (field.options ?? []).map((option, position) =>
    position === optionIndex ? { value: slugify(label), label } : option,
  );
  updateField(fieldIndex, { options });
}

function removeOption(fieldIndex: number, optionIndex: number) {
  const field = form.value.fields[fieldIndex];
  updateField(fieldIndex, {
    options: (field.options ?? []).filter((_, position) => position !== optionIndex),
  });
}

async function save() {
  const custom = form.value.fields.filter((field) => !isSystem(field) && field.label.trim().length > 0);
  const empty = form.value.fields.find((field) => !field.label.trim());
  if (empty) {
    formError.value = "Informe o nome do campo.";
    return;
  }
  const used = new Set<string>(SYSTEM_PROFILE_KEYS);
  for (const field of form.value.fields) {
    if (isSystem(field)) continue;
    const base = field.key || slugify(field.label);
    let key = base;
    let suffix = 2;
    while (used.has(key)) {
      key = `${base}-${suffix}`;
      suffix += 1;
    }
    used.add(key);
    field.key = key;
  }
  if (custom.some((field) => field.type === "select" && (field.options ?? []).filter((option) => option.label.trim()).length < 2)) {
    formError.value = "Cada campo de seleção precisa de pelo menos 2 opções.";
    return;
  }

  if (!filterId.value) return;
  saving.value = true;
  formError.value = "";
  try {
    const fields = form.value.fields.map((field, index) => ({
      ...field,
      sortOrder: index,
      key: field.key || slugify(field.label),
    }));
    await profileFormService.save(filterId.value as string, { ...form.value, fields });
    form.value.fields = fields;
    toast.success("Formulário salvo");
  } catch {
    toast.error("Não foi possível salvar o formulário.");
  } finally {
    saving.value = false;
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, load);
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader
      title="Formulário de Perfil"
      description="Configure campos personalizados para conhecer melhor os jogadores e premiar quem completar o formulário."
    >
      <template #actions>
        <Button data-test="add-field" class="whitespace-nowrap" :disabled="!canManage" @click="addField">
          <Plus class="mr-2 h-4 w-4" /> Adicionar campo
        </Button>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="3" height="h-48" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div v-else class="space-y-4">
      <div class="rounded-xl border border-border bg-card p-4">
        <h3 class="text-sm font-semibold">Campos do Formulário</h3>
        <p class="text-xs text-muted-foreground">
          Crie os campos que o lead deve preencher e a lista de opções disponíveis.
        </p>

        <div class="mt-3 flex flex-wrap items-center gap-4">
          <label class="flex items-center gap-2 text-sm">
            Formulário ativo
            <Switch v-model:checked="form.enabled" />
          </label>
          <div class="flex items-center gap-2">
            <Label class="text-xs text-muted-foreground">XP ao completar</Label>
            <Input v-model.number="form.rewardXp" type="number" min="0" class="h-8 w-20" />
          </div>
          <div class="flex items-center gap-2">
            <Label class="text-xs text-muted-foreground">Pontos ao completar</Label>
            <Input v-model.number="form.rewardPoints" type="number" min="0" class="h-8 w-20" />
          </div>
          <div class="flex items-center gap-2">
            <Label class="text-xs text-muted-foreground">Giros ao completar</Label>
            <Input v-model.number="form.rewardFreeSpins" type="number" min="0" class="h-8 w-20" />
          </div>
        </div>
      </div>

      <p v-if="formError" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
        {{ formError }}
      </p>

      <div v-for="(field, index) in form.fields" :key="field.id" class="rounded-xl border border-border bg-card p-4">
        <div class="flex flex-wrap items-center gap-2">
          <span class="font-mono text-xs text-muted-foreground">#{{ index + 1 }}</span>
          <Input
            v-model="field.label"
            :disabled="isSystem(field)"
            class="h-8 max-w-md flex-1"
            :placeholder="'Nome do campo'"
            @update:model-value="(value) => updateField(index, { label: String(value) })"
          />
          <span v-if="isSystem(field)" class="rounded border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
            Padrão do sistema
          </span>
          <span class="font-mono text-[10px] text-muted-foreground">{{ field.key || slugify(field.label) }}</span>
          <Button
            v-if="!isSystem(field)"
            variant="ghost"
            size="icon"
            class="ml-auto h-7 w-7 text-destructive"
            @click="removeField(index)"
          >
            <Trash2 class="h-3.5 w-3.5" />
          </Button>
        </div>

        <div class="mt-3 flex flex-wrap items-center gap-4">
          <label class="flex items-center gap-2 text-sm">
            Campo ativo
            <Switch
              :checked="field.active"
              @update:checked="(value) => updateField(index, { active: value })"
            />
          </label>
          <label class="flex items-center gap-2 text-sm">
            Obrigatório
            <Switch
              :checked="field.required"
              @update:checked="(value) => updateField(index, { required: value })"
            />
          </label>
        </div>

        <div class="mt-3 rounded-lg border border-border p-3">
          <label class="flex items-center justify-between text-sm">
            <span>
              Recompensa nesta pergunta
              <span class="block text-xs text-muted-foreground">
                O lead recebe uma vez quando responder esta pergunta.
              </span>
            </span>
            <Switch
              :checked="field.rewardEnabled"
              @update:checked="(value) => updateField(index, { rewardEnabled: value })"
            />
          </label>

          <div v-if="field.rewardEnabled" class="mt-3 grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label class="text-xs">XP</Label>
              <Input
                :model-value="field.rewardXp"
                type="number"
                min="0"
                class="h-8"
                @update:model-value="(value) => updateField(index, { rewardXp: Number(value) || 0 })"
              />
            </div>
            <div class="space-y-1.5">
              <Label class="text-xs">Pontos</Label>
              <Input
                :model-value="field.rewardPoints"
                type="number"
                min="0"
                class="h-8"
                @update:model-value="(value) => updateField(index, { rewardPoints: Number(value) || 0 })"
              />
            </div>
          </div>
        </div>

        <div class="mt-3">
          <template v-if="isSystem(field)">
            <p class="text-xs text-muted-foreground">{{ systemOptionsHint(field) }}</p>
          </template>
          <template v-else>
            <div class="flex items-center justify-between">
              <Label class="text-xs text-muted-foreground">Opções</Label>
              <Button variant="outline" size="sm" class="h-7" @click="addOption(index)">
                <Plus class="mr-1 h-3 w-3" /> Adicionar opção
              </Button>
            </div>
            <div class="mt-2 space-y-1">
              <div v-for="(option, optionIndex) in field.options" :key="optionIndex" class="flex items-center gap-2">
                <Input
                  :model-value="option.label"
                  class="h-8"
                  placeholder="Texto da opção"
                  @update:model-value="(value) => updateOption(index, optionIndex, String(value))"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  class="h-7 w-7 text-destructive"
                  :disabled="(field.options ?? []).length <= 2"
                  @click="removeOption(index, optionIndex)"
                >
                  <Trash2 class="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </template>
        </div>
      </div>

      <div class="sticky bottom-0 flex justify-end border-t border-border bg-background/80 py-3 backdrop-blur">
        <Button data-test="save-profile-form" :disabled="!canManage || saving" @click="save">
          Salvar formulário
        </Button>
      </div>
    </div>
  </div>
</template>
