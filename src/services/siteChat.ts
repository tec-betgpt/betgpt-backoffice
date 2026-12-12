import api from "./base";
import type { PulseSocketConfig } from "@/lib/pulseSocket";

export type SiteConversationStatus = "bot" | "waiting" | "human" | "closed";

export interface SiteChatSettings {
  is_enabled: boolean;
  bot_enabled: boolean;
  title: string;
  bot_name: string;
  welcome_message: string | null;
  instructions: string | null;
  color: string | null;
  ai_available?: boolean;
}

export interface SiteConversation {
  id: number;
  status: SiteConversationStatus;
  player_id: number | null;
  player_name: string | null;
  player_email: string | null;
  page: string | null;
  handoff_reason: string | null;
  assigned_user: string | null;
  assigned_user_id: number | null;
  unread_count: number;
  last_message: { from: string; body: string } | null;
  last_message_at: string | null;
  created_at: string | null;
}

export interface SiteChatMessage {
  id: number;
  from: "player" | "bot" | "agent" | "system";
  body: string;
  at: string | null;
  agent?: string | null;
}

export interface SiteChatInbox {
  settings: SiteChatSettings;
  realtime: PulseSocketConfig | null;
  channel: string | null;
  conversations: SiteConversation[];
}

export default {
  async inbox(projectId: number, status: "open" | "closed" = "open"): Promise<SiteChatInbox> {
    const { data } = await api.get(`/projects/${projectId}/site-chat`, { params: { status } });
    return data.data;
  },

  async saveSettings(projectId: number, settings: SiteChatSettings): Promise<SiteChatSettings> {
    const { data } = await api.put(`/projects/${projectId}/site-chat/settings`, settings);
    return data.data;
  },

  async conversation(projectId: number, id: number): Promise<{ conversation: SiteConversation; messages: SiteChatMessage[] }> {
    const { data } = await api.get(`/projects/${projectId}/site-chat/conversations/${id}`);
    return data.data;
  },

  async reply(projectId: number, id: number, body: string): Promise<SiteChatMessage> {
    const { data } = await api.post(`/projects/${projectId}/site-chat/conversations/${id}/messages`, { body });
    return data.data;
  },

  async action(projectId: number, id: number, action: "take" | "release" | "close"): Promise<void> {
    await api.post(`/projects/${projectId}/site-chat/conversations/${id}/${action}`);
  },
};
