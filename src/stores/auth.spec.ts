import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";

vi.mock("@/services/auth", () => ({ default: { logout: vi.fn().mockResolvedValue({}), user: vi.fn() } }));

import api from "@/services/base";
import { useAuthStore } from "@/stores/auth";

const admin = { id: 2, name: "Admin" };
const client = { id: 4, name: "Cliente" };

describe("simulação de acesso", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    delete api.defaults.headers.common["Authorization"];
    setActivePinia(createPinia());
  });

  it("não troca o token do admin que as outras abas usam", () => {
    const auth = useAuthStore();
    auth.setUserData(admin, "admin-token");
    auth.setUserData(client, "sim-token", { impersonating: true });

    expect(localStorage.getItem("authToken")).toBe("admin-token");
    expect(api.defaults.headers.common["Authorization"]).toBe("Bearer sim-token");
    expect(auth.isImpersonating).toBe(true);
  });

  it("outra aba que recarrega continua como admin", async () => {
    useAuthStore().setUserData(client, "sim-token", { impersonating: true });
    localStorage.setItem("authToken", "admin-token");
    sessionStorage.clear();

    setActivePinia(createPinia());
    const other = useAuthStore();
    await other.restoreSession();

    expect(other.token).toBe("admin-token");
    expect(other.isImpersonating).toBe(false);
  });

  it("a aba da simulação continua simulando ao recarregar", async () => {
    localStorage.setItem("authToken", "admin-token");
    useAuthStore().setUserData(client, "sim-token", { impersonating: true });

    setActivePinia(createPinia());
    const same = useAuthStore();
    await same.restoreSession();

    expect(same.token).toBe("sim-token");
    expect(same.isImpersonating).toBe(true);
  });

  it("sair da simulação mantém a sessão do admin", async () => {
    localStorage.setItem("authToken", "admin-token");
    const auth = useAuthStore();
    auth.setUserData(client, "sim-token", { impersonating: true });

    await expect(auth.exitImpersonation()).resolves.toBe(true);
    expect(localStorage.getItem("authToken")).toBe("admin-token");
    expect(sessionStorage.length).toBe(0);
    expect(auth.isImpersonating).toBe(false);
  });

  it("recupera o admin de quem ficou preso na versão antiga", async () => {
    localStorage.setItem("authToken", "sim-token");
    localStorage.setItem("betgpt_impersonating", "1");
    localStorage.setItem("betgpt_admin_auth_backup", JSON.stringify({ token: "admin-token", user: admin }));

    const auth = useAuthStore();
    await auth.restoreSession();

    expect(auth.token).toBe("admin-token");
    expect(auth.isImpersonating).toBe(false);
    expect(localStorage.getItem("betgpt_impersonating")).toBeNull();
    expect(localStorage.getItem("betgpt_admin_auth_backup")).toBeNull();
  });
});
