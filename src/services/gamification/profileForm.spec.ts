import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { get: vi.fn(), put: vi.fn() },
}));

import api from "@/services/base";
import { profileForm, slugify, SYSTEM_PROFILE_KEYS } from "./profileForm";

describe("profileForm service", () => {
  beforeEach(() => {
    vi.mocked(api.get).mockReset();
    vi.mocked(api.put).mockReset();
  });

  it("busca o formulário do projeto", async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { profileForm: { enabled: true, fields: [] } } } as never);

    await expect(profileForm.show("project_207")).resolves.toMatchObject({ enabled: true });
    expect(api.get).toHaveBeenCalledWith("/gamification/profile-form", {
      params: { filter_id: "project_207" },
    });
  });

  it("salva o formulário inteiro", async () => {
    const form = { enabled: true, rewardXp: 0, rewardPoints: 0, rewardFreeSpins: 0, fields: [] };
    await profileForm.save("project_207", form);

    expect(api.put).toHaveBeenCalledWith("/gamification/profile-form", {
      filter_id: "project_207",
      ...form,
    });
  });

  it("gera slug sem acentos e conhece as chaves de sistema", () => {
    expect(slugify("Time do coração")).toBe("time-do-coracao");
    expect(SYSTEM_PROFILE_KEYS).toContain("jogo-favorito");
  });
});
