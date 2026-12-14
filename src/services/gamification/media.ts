import api from "@/services/base";

export type UploadedMedia = { url: string };

/**
 * Sobe uma imagem para a gamificação (ícone de nível, banner de missão, logo,
 * prêmio etc.) e devolve a URL pública.
 */
export async function uploadGamificationMedia(file: File): Promise<UploadedMedia> {
  const form = new FormData();
  form.append("file", file);

  const { data } = await api.post<UploadedMedia>("/gamification/media", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });

  return { url: data.url };
}
