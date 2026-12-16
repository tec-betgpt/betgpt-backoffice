/**
 * Gatilho "Por horário" das jornadas. Espelha App\Services\CampaignFlow\CampaignFlowSchedule
 * (mesmas mensagens e mesma regra), para o editor mostrar erros e próximos disparos.
 */

export type FlowScheduleConfig = {
  mode?: "interval" | "times" | string | null;
  every_value?: number | string | null;
  every_unit?: "minutes" | "hours" | string | null;
  times?: unknown;
  window_start?: string | null;
  window_end?: string | null;
  weekdays?: unknown;
  skip_if_running?: boolean | null;
};

export const FLOW_SCHEDULE_MAX_TIMES = 96;

// Brasília não tem horário de verão desde 2019.
const SAO_PAULO_OFFSET_MINUTES = -180;
const DAY = 1440;

export function scheduleMinutes(time: unknown): number | null {
  if (typeof time !== "string") return null;
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

function filled(value: unknown): boolean {
  return value !== null && value !== undefined && String(value).trim() !== "";
}

function intervalMinutes(config: FlowScheduleConfig): number {
  const value = Math.max(1, Math.trunc(Number(config.every_value) || 1));
  return config.every_unit === "hours" ? value * 60 : value;
}

export function scheduleErrors(config: FlowScheduleConfig): string[] {
  const errors: string[] = [];
  const mode = config.mode;

  if (mode !== "interval" && mode !== "times") {
    return ["Escolha se o fluxo roda a cada intervalo ou em horários fixos."];
  }

  if (mode === "interval") {
    const value = Number(config.every_value);
    if (!filled(config.every_value) || !Number.isInteger(value) || value < 1) {
      errors.push("Informe de quanto em quanto tempo o fluxo roda (mínimo 1 minuto).");
    } else if (!["minutes", "hours"].includes(String(config.every_unit ?? "minutes"))) {
      errors.push("A unidade do intervalo precisa ser minutos ou horas.");
    } else if (intervalMinutes(config) > DAY) {
      errors.push("O intervalo máximo é de 24 horas. Para menos vezes, use horários fixos.");
    }
  } else {
    const times = config.times;
    if (!Array.isArray(times) || times.length === 0) {
      errors.push("Informe ao menos um horário (HH:MM).");
    } else if (times.length > FLOW_SCHEDULE_MAX_TIMES) {
      errors.push(`Use no máximo ${FLOW_SCHEDULE_MAX_TIMES} horários fixos.`);
    } else if (times.some((time) => scheduleMinutes(time) === null)) {
      errors.push("Os horários fixos precisam estar no formato HH:MM.");
    }
  }

  if (filled(config.window_start) || filled(config.window_end)) {
    const start = scheduleMinutes(config.window_start);
    const end = scheduleMinutes(config.window_end);
    if (start === null || end === null) {
      errors.push("A janela precisa de início e fim no formato HH:MM.");
    } else if (start === end) {
      errors.push("O início e o fim da janela não podem ser iguais.");
    }
  }

  const weekdays = config.weekdays;
  if (
    weekdays !== null &&
    weekdays !== undefined &&
    (!Array.isArray(weekdays) || weekdays.some((day) => !Number.isInteger(day) || day < 0 || day > 6))
  ) {
    errors.push("Os dias da semana vão de 0 (domingo) a 6 (sábado).");
  }

  return errors;
}

function insideWindow(minute: number, start: number, end: number): boolean {
  return start < end ? minute >= start && minute <= end : minute >= start || minute <= end;
}

/** Hora local de Brasília de um instante, como minuto do dia e dia da semana. */
function saoPauloClock(moment: Date): { minuteOfDay: number; weekday: number } {
  const shifted = new Date(moment.getTime() + SAO_PAULO_OFFSET_MINUTES * 60_000);
  return { minuteOfDay: shifted.getUTCHours() * 60 + shifted.getUTCMinutes(), weekday: shifted.getUTCDay() };
}

export function scheduleIsDue(config: FlowScheduleConfig, moment: Date): boolean {
  if (scheduleErrors(config).length > 0) return false;

  const { minuteOfDay, weekday } = saoPauloClock(moment);
  const weekdays = Array.isArray(config.weekdays) ? (config.weekdays as unknown[]).filter(Number.isInteger) : [];
  if (weekdays.length > 0 && !weekdays.includes(weekday)) return false;

  const start = scheduleMinutes(config.window_start);
  const end = scheduleMinutes(config.window_end);
  if (start !== null && end !== null && !insideWindow(minuteOfDay, start, end)) return false;

  if (config.mode === "times") {
    return (config.times as unknown[]).map(scheduleMinutes).includes(minuteOfDay);
  }

  const anchor = start ?? 0;
  return (((minuteOfDay - anchor) % DAY) + DAY) % DAY % intervalMinutes(config) === 0;
}

/** Próximos disparos a partir do minuto seguinte, procurando até 8 dias adiante. */
export function scheduleNextRuns(config: FlowScheduleConfig, from: Date, count = 3): Date[] {
  if (scheduleErrors(config).length > 0) return [];

  const runs: Date[] = [];
  const start = Math.floor(from.getTime() / 60_000) + 1;

  for (let minute = start; minute < start + DAY * 8 && runs.length < count; minute += 1) {
    const moment = new Date(minute * 60_000);
    if (scheduleIsDue(config, moment)) runs.push(moment);
  }

  return runs;
}

export function formatSaoPauloTime(moment: Date, withDay: boolean): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    ...(withDay ? { weekday: "short", day: "2-digit", month: "2-digit" } : {}),
  }).format(moment);
}

export function scheduleSummary(config: FlowScheduleConfig): string {
  if (scheduleErrors(config).length > 0) return "Horário incompleto";

  const base = config.mode === "times"
    ? `Às ${(config.times as string[]).join(", ")}`
    : `A cada ${Number(config.every_value)} ${config.every_unit === "hours" ? (Number(config.every_value) === 1 ? "hora" : "horas") : (Number(config.every_value) === 1 ? "minuto" : "minutos")}`;
  const window = filled(config.window_start) ? `, das ${config.window_start} às ${config.window_end}` : "";

  return `${base}${window}`;
}
