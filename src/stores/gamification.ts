import { defineStore } from "pinia";
import { ref } from "vue";
import { normalizeLevel, type GamificationLevel, type GamificationSettings } from "@/contracts/gamification";
import {
  settings as settingsService,
  type GamificationSupports,
} from "@/services/gamification/settings";

const DEFAULT_SUPPORTS: GamificationSupports = {
  freespin: false,
  bonus: false,
  realBalance: false,
  coupon: false,
};

export const useGamificationStore = defineStore("gamification", () => {
  const settings = ref<GamificationSettings | null>(null);
  const levels = ref<GamificationLevel[]>([]);
  const provider = ref("");
  const supports = ref<GamificationSupports>({ ...DEFAULT_SUPPORTS });
  const hasApiConfigured = ref(false);
  const loading = ref(false);
  const loadedFor = ref<string | null>(null);

  async function load(filterId: string, force = false) {
    if (!force && loadedFor.value === filterId) return;

    loading.value = true;
    try {
      const payload = await settingsService.show(filterId);
      settings.value = payload.config;
      levels.value = (payload.levels ?? []).map((level) => normalizeLevel(level));
      provider.value = payload.provider;
      supports.value = { ...DEFAULT_SUPPORTS, ...payload.supports };
      hasApiConfigured.value = payload.hasApiConfigured;
      loadedFor.value = filterId;
    } finally {
      loading.value = false;
    }
  }

  function invalidate() {
    settings.value = null;
    levels.value = [];
    provider.value = "";
    supports.value = { ...DEFAULT_SUPPORTS };
    hasApiConfigured.value = false;
    loadedFor.value = null;
  }

  return {
    settings,
    levels,
    provider,
    supports,
    hasApiConfigured,
    loading,
    loadedFor,
    load,
    invalidate,
  };
});
