/** Marketing › Telegram (API: /v1/marketing/telegram/…). */

export type TelegramBotStatus = "active" | "invalid";

export interface TelegramBot {
  id: number;
  project_id: number;
  name: string;
  username: string;
  telegram_user_id: number;
  /** Só o id do bot e os 4 últimos caracteres do token. */
  token_hint: string;
  status: TelegramBotStatus;
  last_error: string | null;
  last_checked_at: string | null;
  chats_count: number | null;
  created_at: string | null;
}

export type TelegramChatType = "group" | "supergroup" | "channel";

export interface TelegramChat {
  id: number;
  project_id: number;
  telegram_bot_id: number;
  bot: { id: number; name: string; username: string } | null;
  chat_id: string;
  name: string;
  title: string | null;
  type: TelegramChatType;
  username: string | null;
  member_count: number | null;
  can_post: boolean;
  bot_status: string | null;
  last_error: string | null;
  last_checked_at: string | null;
  created_at: string | null;
}

export interface TelegramDiscoveredChat {
  chat_id: string;
  title: string | null;
  type: TelegramChatType;
  username: string | null;
  already_added: boolean;
}

export const TELEGRAM_CHAT_TYPE_LABELS: Record<TelegramChatType, string> = {
  group: "Grupo",
  supergroup: "Supergrupo",
  channel: "Canal",
};
