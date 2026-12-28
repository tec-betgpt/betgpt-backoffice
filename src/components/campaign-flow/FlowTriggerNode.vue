<template>
  <FlowNodeShell
    :icon="isSchedule ? CalendarClock : isSiteTrigger ? Radar : isEmailTrigger ? Mail : Zap"
    :title="data.label"
    :description="data.description"
    :selected="selected"
    :node-id="id"
    icon-color-class="text-violet-500 dark:text-violet-400"
    icon-background-class="bg-violet-500/15"
    :width-class="isSchedule ? 'w-[270px]' : isSiteTrigger || isEmailTrigger ? 'w-[250px]' : 'w-[220px]'"
  >
    <FlowScheduleFields
      v-if="isSchedule"
      :config="data.config"
      :disabled="isReadonly"
      @update="(config) => updateNodeData(id, { config: { ...data.config, ...config } })"
    />

    <div v-else-if="isSiteTrigger" class="space-y-1">
      <Label class="text-[11px]">{{ siteField.label }} *</Label>
      <Input
        class="nodrag h-7 text-xs"
        :placeholder="siteField.placeholder"
        :disabled="isReadonly"
        :model-value="(data.config[siteField.key] as string | null) ?? ''"
        @update:model-value="updateConfig(siteField.key, $event)"
      />
    </div>

    <div v-else-if="isEmailTrigger" class="space-y-1">
      <Label class="text-[11px]">Campanha</Label>
      <Select
        :model-value="selectedCampaign"
        :disabled="isReadonly"
        @update:model-value="updateCampaign"
      >
        <SelectTrigger class="nodrag h-7 text-xs"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem :value="ANY_CAMPAIGN">Qualquer e-mail</SelectItem>
          <SelectItem v-for="campaign in campaignOptions" :key="campaign.id" :value="String(campaign.id)">
            {{ campaign.name }}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>

    <template #handles>
      <Handle type="source" :position="Position.Bottom" />
    </template>
  </FlowNodeShell>
</template>

<script setup lang="ts">
import { computed, inject, type Ref } from "vue";
import { Handle, Position, useVueFlow, type NodeProps } from "@vue-flow/core";
import { CalendarClock, Mail, Radar, Zap } from "lucide-vue-next";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import FlowNodeShell from "@/components/campaign-flow/FlowNodeShell.vue";
import FlowScheduleFields from "@/components/campaign-flow/FlowScheduleFields.vue";
import type { FlowCanvasNodeData } from "@/lib/flowDefinition";

const props = defineProps<NodeProps<FlowCanvasNodeData>>();

const { updateNodeData } = useVueFlow();
const isReadonly = inject<Ref<boolean>>("flowReadonly", { value: false } as Ref<boolean>);

const SITE_FIELDS: Record<string, { key: string; label: string; placeholder: string }> = {
  site_page_viewed: { key: "url_contains", label: "Endereço contém", placeholder: "Ex.: /deposito" },
  site_event: { key: "event_name", label: "Nome do evento", placeholder: "Ex.: clicou_deposito" },
};

const siteField = computed(() => SITE_FIELDS[props.data.nodeType]);
const isSiteTrigger = computed(() => Boolean(siteField.value));
const isSchedule = computed(() => props.data.nodeType === "schedule");

// O Select não aceita valor vazio.
const ANY_CAMPAIGN = "any";
const emailCampaigns = inject<Ref<{ id: number; name: string }[] | null> | null>("flowEmailCampaigns", null);
const isEmailTrigger = computed(() => props.data.nodeType === "email_opened" || props.data.nodeType === "email_clicked");
const selectedCampaign = computed(() => (props.data.config.campaign_id ? String(props.data.config.campaign_id) : ANY_CAMPAIGN));

// A campanha salva continua na lista mesmo se não vier na busca (ex.: mais de 100 campanhas).
const campaignOptions = computed(() => {
  const list = emailCampaigns?.value ?? [];
  const saved = Number(props.data.config.campaign_id);
  return saved && !list.some((campaign) => campaign.id === saved) ? [...list, { id: saved, name: `Campanha #${saved}` }] : list;
});

function updateCampaign(value: unknown) {
  const id = value && value !== ANY_CAMPAIGN ? Number(value) : null;
  updateNodeData(props.id, { config: { ...props.data.config, campaign_id: id } });
}

function updateConfig(key: string, value: unknown) {
  updateNodeData(props.id, { config: { ...props.data.config, [key]: String(value ?? "").trim() || null } });
}
</script>
