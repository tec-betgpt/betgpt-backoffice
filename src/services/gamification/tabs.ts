import api from "@/services/base";

export type WidgetTabIconType = "emoji" | "svg" | "file";

export type WidgetTab = {
  id: number;
  title: string;
  sortOrder: number;
  iconType: WidgetTabIconType;
  iconEmoji: string | null;
  iconImage: string | null;
  contentHtml: string;
  active: boolean;
  featured: boolean;
};

export type TabsResponse = { tabs: WidgetTab[] };

export const tabs = {
  async index(filterId: string): Promise<TabsResponse> {
    const { data } = await api.get<Partial<TabsResponse>>("/gamification/widget-tabs", {
      params: { filter_id: filterId },
    });
    return { tabs: data.tabs ?? [] };
  },

  async store(filterId: string, tab: Partial<WidgetTab>): Promise<WidgetTab> {
    const { data } = await api.post<{ tab: WidgetTab }>("/gamification/widget-tabs", {
      filter_id: filterId,
      ...tab,
    });
    return data.tab;
  },

  async update(filterId: string, id: number, tab: Partial<WidgetTab>): Promise<WidgetTab> {
    const { data } = await api.put<{ tab: WidgetTab }>(`/gamification/widget-tabs/${id}`, {
      filter_id: filterId,
      ...tab,
    });
    return data.tab;
  },

  async reorder(filterId: string, ids: number[]): Promise<void> {
    await api.put("/gamification/widget-tabs/order", { filter_id: filterId, ids });
  },

  async duplicate(id: number, filterId: string): Promise<void> {
    await api.post(`/gamification/widget-tabs/${id}/duplicate`, { filter_id: filterId });
  },

  async destroy(id: number, filterId: string): Promise<void> {
    await api.delete(`/gamification/widget-tabs/${id}`, { params: { filter_id: filterId } });
  },

  async generate(filterId: string, title: string, prompt: string): Promise<string> {
    const { data } = await api.post<{ html: string }>("/gamification/widget-tabs/generate", {
      filter_id: filterId,
      title,
      prompt,
    });
    return data.html;
  },
};

export const TAB_ICON_PRESETS = [
  "🏠",
  "🎯",
  "🏆",
  "🎁",
  "🛒",
  "🎟️",
  "📅",
  "🎮",
  "🎰",
  "⚡",
  "💎",
  "👑",
  "🔥",
  "⭐",
  "📊",
  "📜",
  "❓",
  "🎉",
  "💰",
  "🧩",
  "🚀",
  "🛡️",
  "❤️",
  "🎲",
];

const REMOVED_TAGS = new Set(["script", "style", "iframe", "object", "embed"]);

const ALLOWED_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "ul",
  "ol",
  "li",
  "a",
  "img",
  "h2",
  "h3",
  "h4",
  "blockquote",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "hr",
  "span",
  "code",
  "pre",
]);

/**
 * Sanitiza o HTML das abas: remove tags/atributos fora da allowlist e bloqueia
 * `javascript:` em links. O backend sanitiza de novo antes de persistir.
 */
export function sanitizeHtml(html: string): string {
  if (typeof document === "undefined") {
    return html.replace(/<script[\s\S]*?<\/script>/gi, "");
  }

  const template = document.createElement("template");
  template.innerHTML = html;

  const walk = (node: Element) => {
    for (const child of Array.from(node.children)) {
      if (REMOVED_TAGS.has(child.tagName.toLowerCase())) {
        child.remove();
        continue;
      }
      if (!ALLOWED_TAGS.has(child.tagName.toLowerCase())) {
        child.replaceWith(...Array.from(child.childNodes));
        continue;
      }

      for (const attribute of Array.from(child.attributes)) {
        const name = attribute.name.toLowerCase();
        const value = attribute.value.trim().toLowerCase();
        if (name.startsWith("on")) {
          child.removeAttribute(attribute.name);
          continue;
        }

        const scheme = value.replace(/[\u0000-\u0020\u007f]/g, "");
        if (name === "href" && !/^(https?:|mailto:|tel:|#|\/)/.test(scheme)) {
          child.removeAttribute("href");
          continue;
        }
        if (name === "src" && !/^https?:/.test(scheme) && !/^data:image\//.test(scheme)) {
          child.removeAttribute("src");
          continue;
        }
        if (name === "style" && !/^(color|text-align)\s*:/.test(value)) {
          child.removeAttribute("style");
        }
      }

      walk(child);
    }
  };

  walk(template.content as unknown as Element);
  return template.innerHTML;
}

export default tabs;
