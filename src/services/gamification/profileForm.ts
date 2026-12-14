import api from "@/services/base";
import type { FreespinConfig } from "@/contracts/gamification";

export type ProfileFieldType = "select" | "text" | "number";

export type ProfileFieldOption = { value: string; label: string };

export type ProfileField = {
  id: number;
  key: string;
  label: string;
  type: ProfileFieldType;
  required: boolean;
  active: boolean;
  sortOrder: number;
  rewardEnabled: boolean;
  rewardXp: number;
  rewardPoints: number;
  rewardFreespin: Partial<FreespinConfig> | null;
  options: ProfileFieldOption[];
};

export type ProfileForm = {
  enabled: boolean;
  rewardXp: number;
  rewardPoints: number;
  rewardFreeSpins: number;
  fields: ProfileField[];
};

export const SYSTEM_PROFILE_KEYS = [
  "jogo-favorito",
  "provedor-favorito",
  "time-coracao",
] as const;

export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const profileForm = {
  async show(filterId: string): Promise<ProfileForm> {
    const { data } = await api.get<{ profileForm?: ProfileForm }>("/gamification/profile-form", {
      params: { filter_id: filterId },
    });

    return (
      data.profileForm ?? {
        enabled: false,
        rewardXp: 0,
        rewardPoints: 0,
        rewardFreeSpins: 0,
        fields: [],
      }
    );
  },

  async save(filterId: string, form: ProfileForm): Promise<void> {
    await api.put("/gamification/profile-form", { filter_id: filterId, ...form });
  },
};

export default profileForm;
