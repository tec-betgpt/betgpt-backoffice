import api from "./base";

export interface Banner {
  id: number;
  name: string;
  url: string;
  mime: string;
  size: number;
  width: number;
  height: number;
  source: "backoffice" | "mcp" | "link";
  created_by: string | null;
  created_at: string;
  expires_at: string | null;
  html: string;
  markdown: string;
}

export interface BannerPage {
  items: Banner[];
  meta: { current_page: number; last_page: number; total: number };
  usage: { count: number; bytes: number };
  limits: { max_mb: number; max_files: number; types: string[]; expirations: string[]; resize: string[] };
}

export interface BannerUploadResult {
  message: string;
  items: Banner[];
  errors: { name: string; message: string }[];
}

/** Validade (`expires_in` ou `expires_at`) e redimensionamento (`resize`) do envio. */
export interface BannerOptions {
  expires_in?: string;
  expires_at?: string;
  resize?: string;
}

export interface BannerUploadLink {
  url: string;
  expires_at: string;
  max_files: number;
}

export default {
  async list(projectId: number, params: { search?: string; page?: number } = {}): Promise<BannerPage> {
    const { data } = await api.get(`/projects/${projectId}/banners`, { params });
    return data.data;
  },

  async upload(
    projectId: number,
    files: File[],
    options: BannerOptions,
    onProgress?: (percent: number) => void,
  ): Promise<BannerUploadResult> {
    const form = new FormData();
    files.forEach((file) => form.append("files[]", file));
    Object.entries(options).forEach(([key, value]) => value && form.append(key, value));
    const { data } = await api.post(`/projects/${projectId}/banners`, form, {
      headers: { "Content-Type": "multipart/form-data" },
      onUploadProgress: (event) => {
        if (onProgress && event.total) onProgress(Math.round((event.loaded / event.total) * 100));
      },
    });
    return { message: data.message, ...data.data };
  },

  async importUrl(projectId: number, url: string, name: string, options: BannerOptions): Promise<BannerUploadResult> {
    const { data } = await api.post(`/projects/${projectId}/banners`, { url, name: name || null, ...options });
    return { message: data.message, ...data.data };
  },

  async update(
    projectId: number,
    id: number,
    payload: { name?: string; expires_in?: string; expires_at?: string },
  ): Promise<Banner> {
    const { data } = await api.patch(`/projects/${projectId}/banners/${id}`, payload);
    return data.data;
  },

  async remove(projectId: number, id: number): Promise<void> {
    await api.delete(`/projects/${projectId}/banners/${id}`);
  },

  async uploadLink(projectId: number, options: BannerOptions): Promise<BannerUploadLink> {
    const { data } = await api.post(`/projects/${projectId}/banners/upload-links`, options);
    return data.data;
  },
};
