<template>
  <div class="nodrag space-y-2">
    <div class="space-y-1">
      <Label class="text-[11px]">Roda *</Label>
      <select
        class="h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
        :disabled="disabled"
        :value="config.mode || 'interval'"
        @change="update({ mode: ($event.target as HTMLSelectElement).value })"
      >
        <option value="interval">A cada intervalo</option>
        <option value="times">Em horários fixos</option>
      </select>
    </div>

    <div v-if="(config.mode || 'interval') === 'interval'" class="grid grid-cols-2 gap-2">
      <div class="space-y-1">
        <Label class="text-[11px]">A cada *</Label>
        <Input
          type="number"
          min="1"
          class="h-7 text-xs"
          :disabled="disabled"
          :model-value="(config.every_value as number | null) ?? ''"
          @update:model-value="(value) => update({ every_value: value === '' ? null : Number(value) })"
        />
      </div>
      <div class="space-y-1">
        <Label class="text-[11px]">Unidade *</Label>
        <select
          class="h-7 w-full rounded-md border border-input bg-background px-2 text-xs"
          :disabled="disabled"
          :value="config.every_unit || 'minutes'"
          @change="update({ every_unit: ($event.target as HTMLSelectElement).value })"
        >
          <option value="minutes">Minutos</option>
          <option value="hours">Horas</option>
        </select>
      </div>
    </div>

    <div v-else class="space-y-1">
      <Label class="text-[11px]">Horários *</Label>
      <Input
        class="h-7 text-xs"
        placeholder="Ex.: 09:00, 12:30, 18:00"
        :disabled="disabled"
        v-model="timesDraft"
        @blur="commitTimes"
        @keydown.enter.prevent="commitTimes"
      />
    </div>

    <div class="space-y-1">
      <Label class="text-[11px]">Só entre (opcional)</Label>
      <div class="flex items-center gap-1.5">
        <Input
          type="time"
          class="h-7 text-xs"
          aria-label="Início da janela"
          :disabled="disabled"
          :model-value="config.window_start ?? ''"
          @update:model-value="(value) => update({ window_start: String(value) || null })"
        />
        <span class="text-[11px] text-muted-foreground">e</span>
        <Input
          type="time"
          class="h-7 text-xs"
          aria-label="Fim da janela"
          :disabled="disabled"
          :model-value="config.window_end ?? ''"
          @update:model-value="(value) => update({ window_end: String(value) || null })"
        />
      </div>
    </div>

    <div class="space-y-1">
      <Label class="text-[11px]">Dias (nenhum marcado = todos)</Label>
      <div class="flex flex-wrap gap-1">
        <button
          v-for="(label, day) in FLOW_WEEKDAY_LABELS"
          :key="label"
          type="button"
          class="rounded border px-1.5 py-0.5 text-[10px] transition-colors disabled:cursor-not-allowed"
          :class="weekdays.includes(day) ? 'border-primary bg-primary text-primary-foreground' : 'border-input text-muted-foreground hover:bg-accent'"
          :disabled="disabled"
          :aria-pressed="weekdays.includes(day)"
          @click="toggleWeekday(day)"
        >
          {{ label }}
        </button>
      </div>
    </div>

    <label class="flex items-start gap-2 text-[11px]">
      <input
        type="checkbox"
        class="mt-0.5"
        :disabled="disabled"
        :checked="config.skip_if_running !== false"
        @change="update({ skip_if_running: ($event.target as HTMLInputElement).checked })"
      />
      <span>Pular o horário se a rodada anterior ainda não terminou</span>
    </label>

    <ul v-if="errors.length" class="space-y-0.5 text-[10px] text-destructive">
      <li v-for="error in errors" :key="error">{{ error }}</li>
    </ul>
    <p v-else class="text-[10px] text-muted-foreground">
      Próximos (Brasília): {{ nextRunsText }}
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FLOW_WEEKDAY_LABELS } from "@/contracts/campaignFlow";
import { formatSaoPauloTime, scheduleErrors, scheduleNextRuns, type FlowScheduleConfig } from "@/lib/flowSchedule";

const props = defineProps<{
  config: FlowScheduleConfig;
  disabled?: boolean;
  /** Para testes; na tela é o momento atual. */
  now?: Date;
}>();

const emit = defineEmits<{
  (e: "update", config: Record<string, unknown>): void;
}>();

const weekdays = computed(() => (Array.isArray(props.config.weekdays) ? (props.config.weekdays as number[]) : []));
const timesText = computed(() => (Array.isArray(props.config.times) ? (props.config.times as string[]).join(", ") : ""));
const timesDraft = ref(timesText.value);
watch(timesText, (value) => {
  timesDraft.value = value;
});
const errors = computed(() => scheduleErrors(props.config));

const nextRunsText = computed(() => {
  const now = props.now ?? new Date();
  const runs = scheduleNextRuns(props.config, now);
  if (runs.length === 0) return "—";
  const today = formatSaoPauloTime(now, true).slice(0, 10);
  return runs.map((run) => formatSaoPauloTime(run, formatSaoPauloTime(run, true).slice(0, 10) !== today)).join(" · ");
});

function update(config: Record<string, unknown>) {
  emit("update", config);
}

// Salva ao sair do campo, para não engolir a vírgula enquanto a pessoa digita.
function commitTimes() {
  const times = String(timesDraft.value)
    .split(/[,;\s]+/)
    .map((time) => time.trim())
    .filter(Boolean)
    .map((time) => (/^\d:\d\d$/.test(time) ? `0${time}` : time));
  update({ times });
}

function toggleWeekday(day: number) {
  const next = weekdays.value.includes(day) ? weekdays.value.filter((item) => item !== day) : [...weekdays.value, day].sort();
  update({ weekdays: next });
}
</script>
