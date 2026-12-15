/**
 * Mesmo tratamento do backend (App\Services\Channels\Telegram\TelegramHtml):
 * deixa o HTML do template no subconjunto do parse_mode=HTML do Telegram.
 * A prévia usa o resultado em v-html, então tudo fora das tags permitidas sai escapado.
 */

export const TELEGRAM_MAX_LENGTH = 4096;

const ALIASES: Record<string, string> = { strong: "b", em: "i", ins: "u", strike: "s", del: "s" };
const ALLOWED = ["b", "i", "u", "s", "a", "code", "pre", "blockquote", "tg-spoiler"];
const BREAKS = ["br", "p", "div", "li"];
const NAMED_ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

export function sanitizeTelegramHtml(html: string, options: { preview?: boolean } = {}): string {
  const parts = html.replace(/\r\n?/g, "\n").split(/(<[^<>]*>)/).filter(Boolean);
  const open: string[] = [];
  let output = "";

  for (const part of parts) {
    const tag = part.startsWith("<") ? part.match(/^<\s*(\/)?\s*([a-zA-Z][a-zA-Z0-9-]*)([^>]*)>$/) : null;

    if (!tag) {
      output += escapeText(part);
      continue;
    }

    const closing = tag[1] === "/";
    const raw = tag[2].toLowerCase();
    const name = ALIASES[raw] ?? raw;

    if (BREAKS.includes(name)) {
      if (name === "br" || closing) output += "\n";
      continue;
    }

    if (!ALLOWED.includes(name)) continue;

    if (closing) {
      output += close(open, name);
      continue;
    }

    const opening = openTag(name, tag[3], options.preview ?? false);
    open.push(opening === null ? `#${name}` : name);
    output += opening ?? "";
  }

  while (open.length) {
    const name = open.pop() as string;
    output += name.startsWith("#") ? "" : `</${name}>`;
  }

  return output.trim();
}

/** Tamanho que o Telegram conta: texto sem tags e com as entidades decodificadas. */
export function telegramVisibleLength(html: string): number {
  return [...decodeEntities(sanitizeTelegramHtml(html).replace(/<[^>]*>/g, ""))].length;
}

function openTag(name: string, attributes: string, preview: boolean): string | null {
  if (name !== "a") return `<${name}>`;

  const match = attributes.match(/href\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
  if (!match) return null;

  const href = decodeEntities(match[2] ?? match[3] ?? match[4] ?? "").trim();
  if (!/^(https?:\/\/|tg:\/\/)\S+$/i.test(href)) return null;

  const extra = preview ? ' target="_blank" rel="noopener noreferrer"' : "";
  return `<a href="${escapeAttribute(href)}"${extra}>`;
}

function close(open: string[], name: string): string {
  let position = open.lastIndexOf(name);
  const hidden = open.lastIndexOf(`#${name}`);
  if (hidden > position) position = hidden;
  if (position === -1) return "";

  let output = "";
  while (open.length > position) {
    const current = open.pop() as string;
    output += current.startsWith("#") ? "" : `</${current}>`;
  }
  return output;
}

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity, code: string) => {
    if (code[0] === "#") {
      const point = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(point) && point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : entity;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? entity;
  });
}

function escapeText(text: string): string {
  return decodeEntities(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttribute(text: string): string {
  return escapeText(text).replace(/"/g, "&quot;");
}
