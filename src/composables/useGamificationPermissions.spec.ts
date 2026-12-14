import { describe, expect, it, vi } from "vitest";
import { computed } from "vue";

vi.mock("@/stores/auth", () => ({
  useAuthStore: vi.fn(),
}));

import { useAuthStore } from "@/stores/auth";
import { useGamificationPermissions } from "./useGamificationPermissions";

function withPermissions(names: string[]) {
  vi.mocked(useAuthStore).mockReturnValue({
    user: { roles: [{ permissions: names.map((name) => ({ name })) }] },
  } as never);
}

describe("useGamificationPermissions", () => {
  it("libera leitura com access-to-gamification", () => {
    withPermissions(["access-to-gamification"]);
    const permissions = useGamificationPermissions();

    expect(permissions.canAccess.value).toBe(true);
    expect(permissions.canManage.value).toBe(false);
  });

  it("libera escrita com manage-gamification", () => {
    withPermissions(["access-to-gamification", "manage-gamification"]);
    const permissions = useGamificationPermissions();

    expect(permissions.canManage.value).toBe(true);
  });

  it("nega tudo sem permissão", () => {
    withPermissions(["access-to-marketing"]);
    const permissions = useGamificationPermissions();

    expect(permissions.canAccess.value).toBe(false);
    expect(permissions.canManage.value).toBe(false);
  });
});
