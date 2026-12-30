import { defineStore } from "pinia";
import api from "@/services/base";
import Auth from "@/services/auth";
import { useMarketingApiKeysStore } from "@/stores/marketingApiKeys";
import { useProjectApiKeysStore } from "@/stores/projectApiKeys";

const IMPERSONATION_KEY = "betgpt_impersonating";
const LEGACY_ADMIN_BACKUP_KEY = "betgpt_admin_auth_backup";

// A simulação fica só na aba dela (sessionStorage): o localStorage continua com o admin.
function impersonationToken() {
  return sessionStorage.getItem(IMPERSONATION_KEY);
}

export const useAuthStore = defineStore("auth", {
  state: () => ({
    user: null,
    token: null,
    loading: false,
    isImpersonating: false,
    requiresSecurityQuestions: false,
    twoFactorData: {
      token: "",
      authMethod: "",
    },
  }),
  actions: {
    setUserData(user, token, { impersonating = false } = {}) {
      this.user = user;
      this.token = token;
      this.isImpersonating = impersonating;

      if (impersonating) {
        sessionStorage.setItem(IMPERSONATION_KEY, token);
      } else {
        localStorage.setItem("authToken", token);
      }
      api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
    },
    setTwoFactorData(token, authMethod){
        this.twoFactorData.authMethod = authMethod;
        this.twoFactorData.token = token;
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;

    },
    setRequiresSecurityQuestions(value) {
      this.requiresSecurityQuestions = value;
    },

    clearUserData() {
      const wasImpersonating = this.isImpersonating;
      this.user = null;
      this.token = null;
      this.isImpersonating = false;
      this.requiresSecurityQuestions = false;

      sessionStorage.removeItem(IMPERSONATION_KEY);
      if (!wasImpersonating) {
        localStorage.removeItem("authToken");
        localStorage.removeItem("token");
      }
      delete api.defaults.headers.common["Authorization"];

      // Remove listas, erros e qualquer secret efêmero de API keys.
      useMarketingApiKeysStore().reset();
      useProjectApiKeysStore().reset();
    },

    /** Encerra a simulação nesta aba. Retorna se ainda há sessão do admin para voltar. */
    async exitImpersonation() {
      try {
        await Auth.logout();
      } catch (_) {
        // o token da simulação pode já ter expirado
      }
      this.clearUserData();
      return Boolean(localStorage.getItem("authToken"));
    },
    clearTwoFactorData() {
      this.twoFactorData.authMethod = null;
      this.twoFactorData.token = null;
    },
    async fetchUser() {
      this.loading = true;
      try {
        const data = await Auth.user()

        if (data.data) {
          this.setUserData(data.data, this.token, {
            impersonating: this.isImpersonating,
          });
        } else {
          this.clearUserData();
        }
      } catch (error) {
        this.clearUserData();
        console.error("Erro ao buscar o usuário:", error);
      } finally {
        this.loading = false;
      }
    },

    async logout() {
      try {
        await Auth.logout();
        this.clearUserData();
      } catch (error) {
        console.error("Erro ao fazer logout:", error);
      }
    },

    async restoreSession() {
      // Restos da versão que guardava a simulação no localStorage, compartilhado entre abas.
      if (localStorage.getItem(IMPERSONATION_KEY)) {
        localStorage.removeItem(IMPERSONATION_KEY);
        const backup = localStorage.getItem(LEGACY_ADMIN_BACKUP_KEY);
        try {
          const admin = backup ? JSON.parse(backup) : null;
          if (admin?.token) localStorage.setItem("authToken", admin.token);
          else localStorage.removeItem("authToken");
        } catch (_) {
          localStorage.removeItem("authToken");
        }
      }
      localStorage.removeItem(LEGACY_ADMIN_BACKUP_KEY);

      const impersonating = impersonationToken();
      const token = impersonating ?? localStorage.getItem("authToken");
      this.isImpersonating = Boolean(impersonating);
      if (token) {
        this.token = token;
        api.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      }
    },
  },
});
