<template>
  <Dialog v-model:open="isOpen">
    <DialogContent class="max-w-lg">
      <DialogHeader>
        <DialogTitle>Enviar pop-up agora</DialogTitle>
        <DialogDescription>{{ targetLabel }}</DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <div v-if="target.target === 'target_audience'" class="space-y-2">
          <Label>Público alvo</Label>
          <Select
            :model-value="audienceId ? String(audienceId) : ''"
            @update:model-value="(value) => (audienceId = Number(value))"
          >
            <SelectTrigger><SelectValue placeholder="Escolha um público" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="audience in audiences" :key="audience.id" :value="String(audience.id)">{{ audience.name }}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div class="space-y-2">
          <Label>Pop-up</Label>
          <Select :model-value="assetId ? String(assetId) : ''" @update:model-value="(value) => (assetId = Number(value))">
            <SelectTrigger><SelectValue placeholder="Escolha um template" /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="asset in popups" :key="asset.id" :value="String(asset.id)">{{ asset.name }}</SelectItem>
            </SelectContent>
          </Select>
          <p v-if="!isLoading && !popups.length" class="text-xs text-muted-foreground">
            Nenhum template de pop-up neste projeto. Crie em
            <RouterLink :to="{ name: 'marketing.popups' }" class="text-primary underline">Marketing › PopUps</RouterLink>.
          </p>
        </div>

        <div class="space-y-2">
          <Label>Vale por</Label>
          <Select v-model="expires">
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem v-for="option in expiresOptions" :key="option.value" :value="option.value">{{ option.label }}</SelectItem>
            </SelectContent>
          </Select>
          <p class="text-xs text-muted-foreground">
            Quem está no site recebe em até 1 minuto. Quem não está recebe quando voltar ao site dentro desse prazo.
          </p>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="isOpen = false">Cancelar</Button>
        <Button :disabled="isSending || !assetId || (target.target === 'target_audience' && !audienceId)" @click="send">
          <Spinner v-if="isSending" class="mr-2 h-4 w-4" />
          Enviar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink } from "vue-router";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { listMarketingAssets } from "@/services/marketingAssets";
import TargetAudienceService from "@/services/targetAudience";
import SiteTracking, { type PulseDeliveryTarget } from "@/services/siteTracking";

const props = defineProps<{ projectId: number }>();
const emit = defineEmits<{ sent: [] }>();

const isOpen = ref(false);
const isLoading = ref(false);
const isSending = ref(false);
const target = ref<PulseDeliveryTarget & { label?: string }>({ target: "list", list: "online" });
const popups = ref<{ id: number; name: string }[]>([]);
const audiences = ref<{ id: number; name: string }[]>([]);
const assetId = ref<number | null>(null);
const audienceId = ref<number | null>(null);
const expires = ref("30");

const expiresOptions = [
  { value: "15", label: "15 minutos" },
  { value: "30", label: "30 minutos" },
  { value: "120", label: "2 horas" },
  { value: "1440", label: "24 horas" },
  { value: "10080", label: "7 dias" },
];

const targetLabel = computed(() => {
  if (target.value.label) return target.value.label;
  return target.value.target === "target_audience" ? "Para todos os jogadores de um público alvo." : "Para os jogadores da lista.";
});

const loadOptions = async () => {
  isLoading.value = true;
  try {
    const [assetList, audienceList] = await Promise.all([
      listMarketingAssets({ project_id: props.projectId, channel: "popup", per_page: 100 }).catch(() => ({ items: [] })),
      target.value.target === "target_audience"
        ? TargetAudienceService.index({ filter_id: props.projectId, per_page: 200 }).catch(() => null)
        : Promise.resolve(null),
    ]);
    popups.value = assetList.items.map((asset: any) => ({ id: asset.id, name: asset.name }));
    audiences.value = (audienceList?.data?.target_audiences ?? []).map((audience: any) => ({ id: audience.id, name: audience.name }));
  } finally {
    isLoading.value = false;
  }
};

const open = (next: PulseDeliveryTarget & { label?: string }) => {
  target.value = next;
  assetId.value = null;
  audienceId.value = null;
  expires.value = next.target === "target_audience" ? "1440" : "30";
  isOpen.value = true;
  loadOptions();
};

const send = async () => {
  if (!assetId.value) return;
  isSending.value = true;
  try {
    const { label: _label, ...rest } = target.value;
    const result = await SiteTracking.sendPopup(props.projectId, {
      ...rest,
      target_audience_id: rest.target === "target_audience" ? audienceId.value : undefined,
      marketing_asset_id: assetId.value,
      expires_minutes: Number(expires.value),
    });
    toast.success("Pop-up enviado", { description: `${result.total} jogador(es) vão receber.` });
    isOpen.value = false;
    emit("sent");
  } catch (error: any) {
    toast.error("Erro", { description: error?.response?.data?.message || "Não foi possível enviar o pop-up." });
  } finally {
    isSending.value = false;
  }
};

defineExpose({ open });
</script>
