import { RESERVED_VARIABLE_NAMES } from "@/lib/templateFunctions";

/** Código inicial do nó "Código JavaScript". */
export const FLOW_CODE_STARTER = `// O que o return devolve vira variável nos próximos nós: {{giros}}, {{validade}}.
const giros = [7, 8, 10, 12, 15, 20, 25][Math.floor(Math.random() * 7)];
const validade = new Date(Date.now() + 5 * 60000).toLocaleTimeString("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

return { giros, validade };
`;

const NAME = /^[a-z_][a-z0-9_]*$/;

/**
 * Lê as chaves do último "return { ... }" (ou "return [{ json: { ... } }]", do n8n) para sugerir
 * as variáveis antes de testar. É uma estimativa: o teste devolve as chaves de verdade.
 */
export function guessCodeOutputs(code: string): string[] {
  const matches = [...code.matchAll(/return\s*(?:\[\s*\{\s*json\s*:\s*)?\{([^{}]*)\}/g)];
  const body = matches.at(-1)?.[1];
  if (body === undefined) return [];

  const names = body
    .split(",")
    .map((part) => part.trim().match(/^["']?([A-Za-z_$][\w$]*)["']?\s*(?::|$)/)?.[1] ?? "")
    .filter((name) => NAME.test(name) && !RESERVED_VARIABLE_NAMES.includes(name));

  return [...new Set(names)];
}

/** Variáveis que os nós de código do fluxo produzem: as do último teste ou, sem teste, as estimadas. */
export function flowCodeOutputs(nodes: { data?: { nodeType?: string; config?: Record<string, unknown> } }[]): string[] {
  const names = nodes
    .filter((node) => node.data?.nodeType === "run_code")
    .flatMap((node) => {
      const tested = node.data?.config?.outputs;
      return Array.isArray(tested) && tested.length > 0
        ? tested.map(String)
        : guessCodeOutputs(String(node.data?.config?.code ?? ""));
    });

  return [...new Set(names)];
}
