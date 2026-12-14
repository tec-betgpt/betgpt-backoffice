<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { Copy, Eye, Pencil, Plus, Trash2 } from "lucide-vue-next";
import { toast } from "vue-sonner";
import PageHeader from "@/components/gamification/shared/PageHeader.vue";
import PageSkeleton from "@/components/gamification/shared/PageSkeleton.vue";
import EmptyWorkspace from "@/components/gamification/shared/EmptyWorkspace.vue";
import ConfirmAction from "@/components/gamification/shared/ConfirmAction.vue";
import ImageUploadField from "@/components/gamification/shared/ImageUploadField.vue";
import LevelScopeSelect from "@/components/gamification/shared/LevelScopeSelect.vue";
import TagScopeSelect from "@/components/gamification/shared/TagScopeSelect.vue";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  describeShopItem,
  emptyShopItem,
  SHOP_TYPES,
  shop as shopService,
  type ShopItem,
  type ShopItemType,
  type ShopResponse,
} from "@/services/gamification/shop";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useGamificationPermissions } from "@/composables/useGamificationPermissions";

const { filterId } = useWorkspaceScope();
const { canManage } = useGamificationPermissions();

const loading = ref(true);
const error = ref("");
const state = ref<ShopResponse>({
  items: [],
  levels: [],
  availableTags: [],
  provider: "",
  supports: { coupon: false, freespin: false, bonus: false, realBalance: false },
  hasApiConfigured: false,
});

const formOpen = ref(false);
const editing = ref<ShopItem | null>(null);
const form = ref<Partial<ShopItem>>(emptyShopItem());
const formError = ref("");
const saving = ref(false);
const viewTarget = ref<ShopItem | null>(null);

const removeTarget = ref<ShopItem | null>(null);
const removing = ref(false);

const hasWorkspace = computed(() => Boolean(filterId.value));
const sorted = computed(() =>
  [...state.value.items].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
);

function formatPoints(value: number) {
  return `${new Intl.NumberFormat("pt-BR").format(value)} pts`;
}

function stockLabel(item: ShopItem) {
  return item.stock === -1 ? "Estoque ilimitado" : `${item.stock} em estoque`;
}

function maxLabel(item: ShopItem) {
  return item.maxPurchasesPerLead > 0 ? `máx. ${item.maxPurchasesPerLead} por usuário` : "sem limite por usuário";
}

async function load() {
  if (!filterId.value) {
    loading.value = false;
    return;
  }

  loading.value = true;
  error.value = "";
  try {
    state.value = await shopService.index(filterId.value as string);
  } catch {
    error.value = "Não foi possível carregar a loja.";
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  editing.value = null;
  formError.value = "";
  form.value = emptyShopItem();
  formOpen.value = true;
}

function openEdit(item: ShopItem) {
  editing.value = item;
  formError.value = "";
  form.value = JSON.parse(JSON.stringify(item));
  formOpen.value = true;
}

function setType(type: ShopItemType) {
  form.value = { ...form.value, type };
  if (type === "freespin" && !form.value.freespinConfig) {
    form.value.freespinConfig = {
      gameCode: "",
      gameName: "",
      quantity: 10,
      betLevel: 1,
      rtp: 97,
      expirationDays: 7,
      wageringMultiplier: 3,
    };
  }
  if (type !== "freespin") form.value.freespinConfig = null;
  if (type !== "platform_credit" && type !== "real_balance") form.value.bonusAmount = null;
  if (type !== "pix") form.value.pixValue = null;
  if (type !== "gift_card") {
    form.value.giftCardPlatform = null;
    form.value.giftCardValue = null;
  }
}

function typeSupported(type: ShopItemType) {
  const supports = state.value.supports;
  if (type === "freespin") return supports.freespin;
  if (type === "coupon") return supports.coupon;
  if (type === "platform_credit") return supports.bonus;
  if (type === "real_balance") return supports.realBalance;
  return true;
}

async function save() {
  if (!form.value.name?.trim()) {
    formError.value = "Informe o nome do item.";
    return;
  }
  if (!form.value.price || form.value.price < 1) {
    formError.value = "Informe um preço em pontos maior que zero.";
    return;
  }
  if (
    (form.value.type === "platform_credit" || form.value.type === "real_balance") &&
    !(Number(form.value.bonusAmount) > 0)
  ) {
    formError.value = "Informe o valor do bônus.";
    return;
  }
  if (form.value.type === "pix" && !(Number(form.value.pixValue) > 0)) {
    formError.value = "Informe o valor do PIX.";
    return;
  }
  if (form.value.type === "freespin" && !(Number(form.value.freespinConfig?.quantity) > 0)) {
    formError.value = "Informe a quantidade de giros.";
    return;
  }

  if (!filterId.value) return;
  saving.value = true;
  try {
    if (editing.value) {
      await shopService.update(filterId.value as string, editing.value.id, form.value);
      toast.success("Item atualizado");
    } else {
      await shopService.store(filterId.value as string, form.value);
      toast.success("Item criado");
    }
    formOpen.value = false;
    await load();
  } catch {
    toast.error("Não foi possível salvar o item.");
  } finally {
    saving.value = false;
  }
}

async function duplicate(item: ShopItem) {
  if (!filterId.value) return;
  await shopService.duplicate(item.id, filterId.value as string);
  toast.success("Item duplicado");
  await load();
}

async function toggleActive(item: ShopItem) {
  if (!filterId.value) return;
  await shopService.setActive(item.id, filterId.value as string, !item.active);
  await load();
}

async function remove() {
  if (!removeTarget.value || !filterId.value) return;
  removing.value = true;
  try {
    await shopService.destroy(removeTarget.value.id, filterId.value as string);
    toast.success("Item excluído");
    removeTarget.value = null;
    await load();
  } catch {
    toast.error("Não foi possível excluir o item. Considere desativá-lo.");
  } finally {
    removing.value = false;
  }
}

function onWorkspaceOpen() {
  toast.info("Use o seletor de projeto no topo da tela.");
}

onMounted(load);
watch(filterId, () => {
  formOpen.value = false;
  viewTarget.value = null;
  removeTarget.value = null;
  editing.value = null;
  void load();
});
</script>

<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <PageHeader title="Loja de Recompensas">
      <template #actions>
        <Button variant="outline" disabled>Importar</Button>
        <Button variant="outline" disabled>Exportar</Button>
        <Button :disabled="!canManage" data-test="new-item" @click="openCreate">
          <Plus class="mr-2 h-4 w-4" /> Novo Item
        </Button>
      </template>
    </PageHeader>

    <EmptyWorkspace v-if="!hasWorkspace" @open="onWorkspaceOpen" />
    <PageSkeleton v-else-if="loading" :count="8" height="h-52" />

    <div v-else-if="error" class="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
      {{ error }}
    </div>

    <div v-else-if="!sorted.length" class="rounded-xl border border-dashed border-border p-10 text-center text-sm text-muted-foreground">
      Nenhum item na loja.
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      <div
        v-for="item in sorted"
        :key="item.id"
        class="flex flex-col gap-2 rounded-xl border border-border bg-card p-4"
        :class="!item.active && 'opacity-60'"
      >
        <div class="flex items-start gap-3">
          <span class="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-muted text-xl">
            <img v-if="item.image" :src="item.image" alt="" class="h-full w-full rounded-lg object-cover" />
            <template v-else>{{ item.icon }}</template>
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex items-start justify-between gap-1">
              <h3 class="truncate text-sm font-semibold">{{ item.name }}</h3>
              <span v-if="!item.active" class="rounded border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">
                Inativo
              </span>
            </div>
            <p class="line-clamp-2 text-xs text-muted-foreground">{{ item.description }}</p>
          </div>
        </div>

        <div class="flex items-center gap-2 text-xs">
          <span class="rounded border border-border px-2 py-0.5">{{ SHOP_TYPES[item.type]?.label ?? item.type }}</span>
          <span class="text-muted-foreground">{{ describeShopItem(item) }}</span>
        </div>

        <p class="text-lg font-bold text-amber-400">{{ formatPoints(item.price) }}</p>
        <p class="text-[11px] text-muted-foreground">{{ stockLabel(item) }} · {{ maxLabel(item) }}</p>

        <div class="mt-auto flex items-center justify-end gap-1 border-t border-border pt-2">
          <Button variant="ghost" size="icon" class="h-8 w-8" @click="viewTarget = item">
            <Eye class="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" class="h-8 w-8" :disabled="!canManage" @click="duplicate(item)">
            <Copy class="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" class="h-8 w-8" :disabled="!canManage" @click="openEdit(item)">
            <Pencil class="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" class="h-8 w-8 text-destructive" :disabled="!canManage" @click="removeTarget = item">
            <Trash2 class="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>

    <Dialog v-model:open="formOpen">
      <DialogContent class="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{{ editing ? "Editar Item da Loja" : "Novo Item da Loja" }}</DialogTitle>
          <DialogDescription>Itens são resgatados com os pontos que o jogador ganha na gamificação.</DialogDescription>
        </DialogHeader>

        <div class="space-y-3 py-2">
          <p v-if="formError" class="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-sm text-destructive">
            {{ formError }}
          </p>

          <div class="grid gap-3 sm:grid-cols-[1fr_140px]">
            <div class="space-y-1.5">
              <Label>Nome</Label>
              <Input v-model="form.name" data-test="item-name" maxlength="128" />
            </div>
            <div class="space-y-1.5">
              <Label>Preço (pts)</Label>
              <Input v-model.number="form.price" type="number" min="1" />
            </div>
          </div>

          <div class="space-y-1.5">
            <Label>Descrição</Label>
            <Textarea v-model="form.description" rows="2" maxlength="5000" />
          </div>

          <div class="grid gap-3 sm:grid-cols-[100px_1fr]">
            <div class="space-y-1.5">
              <Label>Ícone</Label>
              <Input v-model="form.icon" maxlength="32" />
            </div>
            <div class="space-y-1.5">
              <Label>Imagem</Label>
              <ImageUploadField
                :model-value="form.image ?? null"
                hint="📐 Recomendado: 200x200px (formato quadrado)"
                @update:model-value="(value) => (form.image = value)"
              />
            </div>
          </div>

          <div class="space-y-1.5">
            <Label>Tipo de Recompensa</Label>
            <div class="flex flex-wrap gap-2">
              <Button
                v-for="(meta, type) in SHOP_TYPES"
                :key="type"
                variant="outline"
                size="sm"
                :disabled="!typeSupported(type as ShopItemType)"
                :class="form.type === type ? 'border-primary bg-primary/10' : ''"
                @click="setType(type as ShopItemType)"
              >
                {{ meta.icon }} {{ meta.label }}
              </Button>
            </div>
          </div>

          <div v-if="form.type === 'platform_credit' || form.type === 'real_balance'" class="space-y-1.5">
            <Label>Valor (R$)</Label>
            <Input
              :model-value="form.bonusAmount ?? ''"
              data-test="item-bonus-amount"
              type="number"
              min="0"
              step="0.01"
              placeholder="10.00"
              @update:model-value="(value) => (form.bonusAmount = String(value))"
            />
            <p class="text-xs text-muted-foreground">
              Crédito direto na carteira. O rollover define quantas vezes o valor precisa ser apostado antes do saque.
            </p>
          </div>

          <div v-if="form.type === 'freespin'" class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Jogo</Label>
              <Input
                :model-value="form.freespinConfig?.gameName ?? ''"
                placeholder="Tigre Sortudo"
                @update:model-value="(value) => {
                  if (!form.freespinConfig) return;
                  form.freespinConfig = { ...form.freespinConfig, gameName: String(value), gameCode: String(value).toLowerCase().replace(/\s+/g, '-') };
                }"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Quantidade</Label>
              <Input
                :model-value="form.freespinConfig?.quantity ?? 10"
                type="number"
                min="1"
                @update:model-value="(value) => {
                  if (!form.freespinConfig) return;
                  form.freespinConfig = { ...form.freespinConfig, quantity: Number(value) || 1 };
                }"
              />
            </div>
            <div class="space-y-1.5">
              <Label>RTP</Label>
              <Input
                :model-value="form.freespinConfig?.rtp ?? 97"
                type="number"
                min="0"
                max="100"
                @update:model-value="(value) => {
                  if (!form.freespinConfig) return;
                  form.freespinConfig = { ...form.freespinConfig, rtp: Number(value) || 0 };
                }"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Expiração (dias)</Label>
              <Input
                :model-value="form.freespinConfig?.expirationDays ?? 7"
                type="number"
                min="1"
                @update:model-value="(value) => {
                  if (!form.freespinConfig) return;
                  form.freespinConfig = { ...form.freespinConfig, expirationDays: Number(value) || 1 };
                }"
              />
            </div>
          </div>

          <div v-if="form.type === 'pix'" class="space-y-1.5">
            <Label>Valor (R$)</Label>
            <Input
              :model-value="form.pixValue ?? ''"
              type="number"
              min="0"
              step="0.01"
              @update:model-value="(value) => (form.pixValue = String(value))"
            />
          </div>

          <div v-if="form.type === 'gift_card'" class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Plataforma</Label>
              <Input
                :model-value="form.giftCardPlatform ?? ''"
                placeholder="iFood"
                @update:model-value="(value) => (form.giftCardPlatform = String(value))"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Valor (R$)</Label>
              <Input
                :model-value="form.giftCardValue ?? ''"
                type="number"
                min="0"
                step="0.01"
                @update:model-value="(value) => (form.giftCardValue = String(value))"
              />
            </div>
          </div>

          <div v-if="form.type === 'physical'" class="flex items-center justify-between rounded-md border border-border p-3">
            <div>
              <p class="text-sm font-medium">Exige envio</p>
              <p class="text-xs text-muted-foreground">O jogador informa endereço no resgate.</p>
            </div>
            <Switch v-model:checked="form.requiresShipping" />
          </div>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="space-y-1.5">
              <Label>Estoque</Label>
              <select
                class="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                :value="(form.stock ?? -1) === -1 ? 'unlimited' : 'limited'"
                @change="form.stock = ($event.target as HTMLSelectElement).value === 'unlimited' ? -1 : 0"
              >
                <option value="unlimited">Estoque ilimitado</option>
                <option value="limited">Estoque limitado</option>
              </select>
            </div>
            <div v-if="(form.stock ?? -1) !== -1" class="space-y-1.5">
              <Label>Quantidade</Label>
              <Input v-model.number="form.stock" type="number" min="0" />
            </div>
            <div class="space-y-1.5">
              <Label>Máx. por usuário</Label>
              <Input v-model.number="form.maxPurchasesPerLead" type="number" min="0" />
            </div>
            <div class="space-y-1.5">
              <Label>Ordem</Label>
              <Input v-model.number="form.sortOrder" type="number" />
            </div>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Visível para os níveis</Label>
              <LevelScopeSelect
                :model-value="form.visibilityLevels ?? []"
                :levels="state.levels as never"
                @update:model-value="(value) => (form.visibilityLevels = value)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Pode participar (níveis)</Label>
              <LevelScopeSelect
                :model-value="form.participationLevels ?? []"
                :levels="state.levels as never"
                @update:model-value="(value) => (form.participationLevels = value)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Visível para as tags</Label>
              <TagScopeSelect
                :model-value="form.visibilityTagIds ?? []"
                :project-id="filterId as string"
                :tags="state.availableTags"
                @update:model-value="(value) => (form.visibilityTagIds = value)"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Pode participar (tags)</Label>
              <TagScopeSelect
                :model-value="form.participationTagIds ?? []"
                :project-id="filterId as string"
                :tags="state.availableTags"
                @update:model-value="(value) => (form.participationTagIds = value)"
              />
            </div>
          </div>

          <label class="flex items-center justify-between rounded-md border border-border p-3 text-sm">
            Item ativo
            <Switch v-model:checked="form.active" />
          </label>
        </div>

        <DialogFooter>
          <Button variant="outline" @click="formOpen = false">Cancelar</Button>
          <Button data-test="save-item" :disabled="saving" @click="save">
            {{ editing ? "Salvar" : "Criar Item" }}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="Boolean(viewTarget)" @update:open="(value) => !value && (viewTarget = null)">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ viewTarget?.icon }} {{ viewTarget?.name }}</DialogTitle>
          <DialogDescription>{{ viewTarget?.description }}</DialogDescription>
        </DialogHeader>
        <div class="space-y-1 text-sm">
          <p><span class="text-muted-foreground">Tipo:</span> {{ viewTarget ? SHOP_TYPES[viewTarget.type]?.label : "" }}</p>
          <p><span class="text-muted-foreground">Recompensa:</span> {{ viewTarget ? describeShopItem(viewTarget) : "" }}</p>
          <p><span class="text-muted-foreground">Preço:</span> {{ viewTarget ? formatPoints(viewTarget.price) : "" }}</p>
          <p><span class="text-muted-foreground">Estoque:</span> {{ viewTarget ? stockLabel(viewTarget) : "" }}</p>
        </div>
      </DialogContent>
    </Dialog>

    <ConfirmAction
      :open="Boolean(removeTarget)"
      title="Excluir item"
      description="Itens com resgates pendentes não podem ser excluídos — desative-o nesse caso."
      confirm-label="Excluir"
      variant="destructive"
      :busy="removing"
      @update:open="(value) => !value && (removeTarget = null)"
      @confirm="remove"
    />
  </div>
</template>
