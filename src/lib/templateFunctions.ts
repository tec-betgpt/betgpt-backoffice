/**
 * Mesmas funções de template da API (App\Services\Templates\TemplateFunctions), para a prévia e a validação:
 * {{sortear:7,8,10}}, {{sortear:giros=7,8,10}}, {{numero:1-100}}, {{hora:+5min}}, {{data:+1d}}.
 */

export const TEMPLATE_FUNCTIONS_TIMEZONE = "America/Sao_Paulo";
const MAX_OPTIONS = 100;
const PATTERN = /\{\{\s*(sortear|numero|hora|data)\s*(?::([^{}]*?))?\s*\}\}/gu;
const NAMED_PATTERN = /\{\{\s*([a-z_][a-z0-9_]*)\s*\}\}/g;
export const RESERVED_VARIABLE_NAMES = [
  "name", "first_name", "last_name", "email", "phone", "external_id",
  "valor", "link", "link_pagamento", "meu_link",
  "sortear", "numero", "hora", "data",
];

type Call = {
  fn: string;
  name: string | null;
  options: string[];
  min: number;
  max: number;
  offset: { amount: number; unit: "min" | "h" | "d" } | null;
};

export type RandomInt = (min: number, max: number) => number;

export const mathRandomInt: RandomInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));

/** Gerador com semente, para a prévia não mudar a cada tecla. */
export function seededRandomInt(seed: number): RandomInt {
  let state = seed >>> 0;
  return (min, max) => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    const unit = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    return min + Math.floor(unit * (max - min + 1));
  };
}

export function applyTemplateFunctions(
  template: string,
  options: { randomInt?: RandomInt; now?: Date; named?: Record<string, string> } = {},
): string {
  const randomInt = options.randomInt ?? mathRandomInt;
  const now = options.now ?? new Date();
  const named = options.named ?? {};

  const body = template.replace(PATTERN, (whole, fn: string, argument?: string) => {
    const call = parse(fn, argument ?? "");
    if (typeof call === "string") return whole;

    const value = evaluate(call, randomInt, now);
    if (call.name) named[call.name] = value;
    return value;
  });

  if (Object.keys(named).length === 0) return body;
  return body.replace(NAMED_PATTERN, (whole, name: string) => (name in named ? named[name] : whole));
}

export function templateFunctionErrors(template: string | null | undefined): string[] {
  if (!template || !template.includes("{{")) return [];

  const errors = new Set<string>();
  for (const match of template.matchAll(PATTERN)) {
    const call = parse(match[1], match[2] ?? "");
    if (typeof call === "string") errors.add(call);
  }
  return [...errors];
}

function parse(fn: string, rawArgument: string): Call | string {
  let argument = rawArgument.trim();
  const call: Call = { fn, name: null, options: [], min: 0, max: 0, offset: null };
  const display = `{{${fn}${argument !== "" ? `:${argument}` : ""}}}`;

  if (fn === "sortear" || fn === "numero") {
    const named = argument.match(/^([a-z_][a-z0-9_]*)\s*=\s*([\s\S]*)$/);
    if (named) {
      if (RESERVED_VARIABLE_NAMES.includes(named[1])) {
        return `O nome "${named[1]}" em ${display} já é usado por outra variável. Escolha outro.`;
      }
      call.name = named[1];
      argument = named[2].trim();
    } else if (/^[^=,]+=/.test(argument)) {
      return `Nome inválido em ${display}. Use letras minúsculas, números e _ (ex.: giros=7,8,10).`;
    }
  }

  if (fn === "sortear") {
    const options = argument.split(",").map((option) => option.trim()).filter(Boolean);
    if (options.length === 0) return `Informe as opções de ${display}, separadas por vírgula (ex.: {{sortear:7,8,10}}).`;
    if (options.length > MAX_OPTIONS) return `O {{sortear}} aceita até ${MAX_OPTIONS} opções.`;
    call.options = options;
    return call;
  }

  if (fn === "numero") {
    const range = argument.match(/^(\d{1,9})\s*-\s*(\d{1,9})$/);
    if (!range) return `Use {{numero:mínimo-máximo}} (ex.: {{numero:1-100}}). Veio ${display}.`;
    call.min = Number(range[1]);
    call.max = Number(range[2]);
    if (call.min > call.max) return `Em ${display} o mínimo é maior que o máximo.`;
    return call;
  }

  if (argument === "") return call;

  const offset = argument.match(/^([+-])\s*(\d{1,4})\s*(min|h|d)$/);
  if (!offset) return `Use {{${fn}:+5min}}, {{${fn}:+1h}} ou {{${fn}:+1d}}. Veio ${display}.`;
  call.offset = { amount: Number(`${offset[1]}${offset[2]}`), unit: offset[3] as "min" | "h" | "d" };
  return call;
}

function evaluate(call: Call, randomInt: RandomInt, now: Date): string {
  if (call.fn === "sortear") return call.options[randomInt(0, call.options.length - 1)];
  if (call.fn === "numero") return String(randomInt(call.min, call.max));

  const minutes = !call.offset ? 0 : call.offset.amount * { min: 1, h: 60, d: 1440 }[call.offset.unit];
  const moment = new Date(now.getTime() + minutes * 60_000);
  const format = call.fn === "hora"
    ? { hour: "2-digit", minute: "2-digit", hourCycle: "h23" } as const
    : { day: "2-digit", month: "2-digit" } as const;

  return new Intl.DateTimeFormat("pt-BR", { timeZone: TEMPLATE_FUNCTIONS_TIMEZONE, ...format }).format(moment);
}
