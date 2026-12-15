import api from "./base";
import type { TelegramBot, TelegramChat, TelegramDiscoveredChat } from "@/contracts/telegram";

type Envelope<T> = { success: boolean; message: string | null; data: T };

const BASE_PATH = "/marketing/telegram";

const scope = (projectId: number) => ({ project_id: projectId, filter_id: `project_${projectId}` });

export async function listTelegramBots(projectId: number): Promise<TelegramBot[]> {
  const { data } = await api.get<Envelope<{ items: TelegramBot[] }>>(`${BASE_PATH}/bots`, { params: scope(projectId), silent: true });
  return data.data.items;
}

export async function createTelegramBot(projectId: number, payload: { token: string; name?: string | null }): Promise<TelegramBot> {
  const { data } = await api.post<Envelope<TelegramBot>>(`${BASE_PATH}/bots`, { ...scope(projectId), ...payload }, { silent: true });
  return data.data;
}

export async function updateTelegramBot(bot: TelegramBot, payload: { name?: string; token?: string }): Promise<TelegramBot> {
  const { data } = await api.put<Envelope<TelegramBot>>(`${BASE_PATH}/bots/${bot.id}`, { ...scope(bot.project_id), ...payload }, { silent: true });
  return data.data;
}

export async function deleteTelegramBot(bot: TelegramBot): Promise<void> {
  await api.delete(`${BASE_PATH}/bots/${bot.id}`, { params: scope(bot.project_id), silent: true });
}

export async function checkTelegramBot(bot: TelegramBot): Promise<{ message: string | null; bot: TelegramBot }> {
  const { data } = await api.post<Envelope<TelegramBot>>(`${BASE_PATH}/bots/${bot.id}/check`, scope(bot.project_id), { silent: true });
  return { message: data.message, bot: data.data };
}

export async function discoverTelegramChats(bot: TelegramBot): Promise<TelegramDiscoveredChat[]> {
  const { data } = await api.get<Envelope<{ items: TelegramDiscoveredChat[] }>>(`${BASE_PATH}/bots/${bot.id}/discover`, {
    params: scope(bot.project_id),
    silent: true,
  });
  return data.data.items;
}

export async function listTelegramChats(projectId: number, botId?: number | null): Promise<TelegramChat[]> {
  const { data } = await api.get<Envelope<{ items: TelegramChat[] }>>(`${BASE_PATH}/chats`, {
    params: { ...scope(projectId), telegram_bot_id: botId || undefined },
    silent: true,
  });
  return data.data.items;
}

export async function createTelegramChat(
  projectId: number,
  payload: { telegram_bot_id: number; chat: string; name?: string | null },
): Promise<{ message: string | null; chat: TelegramChat }> {
  const { data } = await api.post<Envelope<TelegramChat>>(`${BASE_PATH}/chats`, { ...scope(projectId), ...payload }, { silent: true });
  return { message: data.message, chat: data.data };
}

export async function updateTelegramChat(chat: TelegramChat, payload: { name?: string; telegram_bot_id?: number }): Promise<TelegramChat> {
  const { data } = await api.put<Envelope<TelegramChat>>(`${BASE_PATH}/chats/${chat.id}`, { ...scope(chat.project_id), ...payload }, { silent: true });
  return data.data;
}

export async function deleteTelegramChat(chat: TelegramChat): Promise<void> {
  await api.delete(`${BASE_PATH}/chats/${chat.id}`, { params: scope(chat.project_id), silent: true });
}

export async function checkTelegramChat(chat: TelegramChat): Promise<{ message: string | null; chat: TelegramChat }> {
  const { data } = await api.post<Envelope<TelegramChat>>(`${BASE_PATH}/chats/${chat.id}/check`, scope(chat.project_id), { silent: true });
  return { message: data.message, chat: data.data };
}

export function apiErrorMessage(error: any, fallback: string): string {
  const response = error?.response?.data;
  const first = response?.errors ? (Object.values(response.errors).flat()[0] as string | undefined) : undefined;
  return first || response?.message || error?.message || fallback;
}
