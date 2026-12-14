import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/services/gamification/media", () => ({
  uploadGamificationMedia: vi.fn(),
}));

import { uploadGamificationMedia } from "@/services/gamification/media";
import ImageUploadField from "./ImageUploadField.vue";

function fileInput(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('input[type="file"]');
}

describe("ImageUploadField", () => {
  beforeEach(() => {
    vi.mocked(uploadGamificationMedia).mockReset();
  });

  it("sobe o arquivo e emite a url retornada", async () => {
    vi.mocked(uploadGamificationMedia).mockResolvedValue({ url: "https://x/y.png" });
    const wrapper = mount(ImageUploadField, { props: { modelValue: null } });

    const input = fileInput(wrapper);
    const file = new File(["x"], "logo.png", { type: "image/png" });
    Object.defineProperty(input.element, "files", { value: [file] });

    await input.trigger("change");
    await vi.waitFor(() => expect(wrapper.emitted("update:modelValue")).toBeTruthy());

    expect(uploadGamificationMedia).toHaveBeenCalledWith(file);
    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["https://x/y.png"]);
  });

  it("emite URL digitada manualmente", async () => {
    const wrapper = mount(ImageUploadField, { props: { modelValue: null } });

    await wrapper.get('[data-test="url-toggle"]').trigger("click");
    await wrapper.get('[data-test="url-input"]').setValue("https://cdn/x.png");
    await wrapper.get('[data-test="url-input"]').trigger("blur");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual(["https://cdn/x.png"]);
  });

  it("remove a imagem e exibe a dica", async () => {
    const wrapper = mount(ImageUploadField, {
      props: { modelValue: "https://x/y.png", hint: "📐 Recomendado: 800x240px" },
    });

    expect(wrapper.text()).toContain("📐 Recomendado: 800x240px");

    await wrapper.get('[data-test="remove"]').trigger("click");

    expect(wrapper.emitted("update:modelValue")?.at(-1)).toEqual([null]);
  });
});
