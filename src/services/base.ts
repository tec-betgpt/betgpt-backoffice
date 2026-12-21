import axios from "axios";
import qs from "qs";
import i18n from "@/i18n";
import { toast } from "vue-sonner";
import { useBillingSuspensionStore } from "@/stores/billingSuspension";

declare module "axios" {
  interface AxiosRequestConfig {
    /** A tela trata o erro; o interceptor não mostra toast. */
    silent?: boolean;
  }
}

const api = axios.create({
  baseURL: `${import.meta.env.VITE_PUBLIC_API_URL}/v1`,
  headers: { "App-Type": "0" },
  withCredentials: true,
  paramsSerializer: (params) => {
    return qs.stringify(params, { encode: true });
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 402 && error.response.data?.data?.code === "account_suspended") {
      try {
        useBillingSuspensionStore().flag();
      } catch {
        // sem pinia ativo (ex.: testes)
      }
      return Promise.reject(error);
    }

    if (error.response?.status === 403 && error.response.data?.data?.code === "onboarding_required") {
      if (window.location.pathname !== "/onboarding") window.location.assign("/onboarding");
      return Promise.reject(error);
    }

    if (error.config?.silent) {
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 500) {
      toast.error(i18n.global.t("internal_error"), { description: i18n.global.t("try_again_later") });
    }

    if (error.response && error.response.status === 422) {
      const fields: string[] = [];

      Object.entries(error.response.data.errors ?? {}).forEach(([key, value]) => {
        return Array.isArray(value)
          ? fields.push(value.join(", "))
          : fields.push(String(value));
      });

      if (fields.length) {
        toast.error(i18n.global.t("attention"), { description: fields.join("<br>") });
      }
    }

    if (error.code === "ERR_NETWORK") {
      toast.error(i18n.global.t("connection_error"), { description: i18n.global.t("please_verify_connection") });
    }

    if (
      error.response &&
      !error.response.data.success &&
      !error.response.data.errors &&
      error.response.data.message
    ) {
      const message = error.response.data.message;
      toast.error(i18n.global.t("error_ocurried"), {
        description: i18n.global.te(message) ? i18n.global.t(message) : message,
      });
    }

    return Promise.reject(error);
  }
);

export default api;
