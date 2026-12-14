<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Loader2 } from "lucide-vue-next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import EmojiPicker from "@/components/gamification/shared/EmojiPicker.vue";
import ImageUploadField from "@/components/gamification/shared/ImageUploadField.vue";
import {
  achievements as achievementsService,
  type Achievement,
  type AchievementCategory,
  type AchievementRarity,
} from "@/services/gamification/achievements";

const props = defineProps<{
  open: boolean;
  projectId: string;
  achievement?: Achievement | null;
}>();

const emit = defineEmits<{ "update:open": [value: boolean]; saved: [] }>();

const ICONS = ["🏅", "🥇", "🥈", "🎯", "🔥", "💎", "⚡", "👑", "💸", "🎲", "🛒", "🍀", "🎉", "🚀"];
const RARITIES: Array<{ value: AchievementRarity; label: string }> = [
  { value: "common", label: "Comum" },
  { value: "uncommon", label: "Incomum" },
  { value: "rare", label: "Raro" },
  { value: "epic", label: "Épico" },
  { value: "legendary", label: "Lendário" },
];
const CATEGORIES: Array<{ value: AchievementCategory; label: string }> = [
  { value: "milestones", label: "Marcos" },
  { value: "store", label: "Loja" },
  { value: "raffles", label: "Rifas" },
  { value: "levels", label: "Níveis" },
  { value: "missions", label: "Missões" },
  { value: "general", label: "Geral" },
];

const form = ref<Partial<Achievement>>({});
const error = ref("");
const saving = ref(false);

const isEdit = computed(() => Boolean(props.achievement?.id));
const isSystem = computed(() => Boolean(props.achievement?.systemCode));

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    error.value = "";
    form.value = props.achievement
      ? JSON.parse(JSON.stringify(props.achievement))
      : {
          name: "",
          description: "",
          icon: "🏅",
          image: null,
          rarity: "common",
          category: "general",
          sortOrder: 0,
          active: true,
        };
  },
  { immediate: true },
);

async function save() {
  if (!form.value.name?.trim()) {
    error.value = "Informe o nome da conquista.";
    return;
  }

  saving.value = true;
  try {
    if (isEdit.value) {
      await achievementsService.update(
        props.projectId,
        props.achievement!.id,
        form.value,
        props.achievement!.systemCode,
      );
      toast.success("Conquista atualizada");
    } else {
      await achievementsService.store(props.projectId, form.value);
      toast.success("Conquista criada");
    }
    emit("saved");
    emit("update:open", false);
  } catch {
    toast.error("Não foi possível salvar a conquista.");
  } finally {
    saving.value = false;
  }
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>{{ isEdit ? "Editar Conquista" : "Nova Conquista" }}</DialogTitle>
        <DialogDescription v-if="!isSystem" class="sr-only">Formulário de conquista.</DialogDescription>
        <DialogDescription v-else>
          Conquista do sistema: a regra é fixa, mas nome, descrição e aparência podem ser ajustados.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4 py-2">
        <p v-if="error" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
          {{ error }}
        </p>

        <div class="space-y-1.5">
          <Label for="achievement-name">Nome</Label>
          <Input id="achievement-name" v-model="form.name" maxlength="128" placeholder="Primeiro Depósito" />
        </div>

        <div class="space-y-1.5">
          <Label for="achievement-description">Descrição</Label>
          <Textarea id="achievement-description" v-model="form.description" rows="2" />
        </div>

        <div class="space-y-1.5">
          <Label>Ícone</Label>
          <EmojiPicker :model-value="form.icon ?? '🏅'" :presets="ICONS" @update:model-value="(value) => (form.icon = value)" />
        </div>

        <div class="space-y-1.5">
          <Label>Imagem</Label>
          <ImageUploadField
            :model-value="form.image ?? null"
            hint="Substitui o emoji padrão. Ao remover, volta para o emoji."
            @update:model-value="(value) => (form.image = value)"
          />
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label for="achievement-rarity">Raridade</Label>
            <select
              id="achievement-rarity"
              v-model="form.rarity"
              data-test="rarity-select"
              :disabled="isSystem"
              class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
            >
              <option v-for="rarity in RARITIES" :key="rarity.value" :value="rarity.value">
                {{ rarity.label }}
              </option>
            </select>
          </div>
          <div class="space-y-1.5">
            <Label for="achievement-category">Categoria</Label>
            <select
              id="achievement-category"
              v-model="form.category"
              data-test="category-select"
              :disabled="isSystem"
              class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm disabled:opacity-60"
            >
              <option v-for="category in CATEGORIES" :key="category.value" :value="category.value">
                {{ category.label }}
              </option>
            </select>
          </div>
        </div>

        <div class="space-y-1.5 sm:w-40">
          <Label for="achievement-order">Ordem</Label>
          <Input id="achievement-order" v-model.number="form.sortOrder" type="number" />
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button data-test="save-achievement" :disabled="saving" @click="save">
          <Loader2 v-if="saving" class="mr-2 h-4 w-4 animate-spin" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
