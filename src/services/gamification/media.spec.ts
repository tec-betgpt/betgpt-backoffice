import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/base", () => ({
  default: { post: vi.fn() },
}));

import api from "@/services/base";
import { uploadGamificationMedia } from "./media";

describe("uploadGamificationMedia", () => {
  beforeEach(() => {
    vi.mocked(api.post).mockReset();
  });

  it("envia multipart para /gamification/media e devolve a url", async () => {
    vi.mocked(api.post).mockResolvedValue({ data: { url: "https://x/y.png" } } as never);

    const file = new File(["x"], "logo.png", { type: "image/png" });
    await expect(uploadGamificationMedia(file)).resolves.toEqual({ url: "https://x/y.png" });

    const [path, body, config] = vi.mocked(api.post).mock.calls[0];
    expect(path).toBe("/gamification/media");
    expect(body).toBeInstanceOf(FormData);
    expect((body as FormData).get("file")).toBe(file);
    expect(config).toMatchObject({ headers: { "Content-Type": "multipart/form-data" } });
  });
});
