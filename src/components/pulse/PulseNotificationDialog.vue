<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Nova mensagem no Inbox</DialogTitle>
        <DialogDescription>Aparece no Inbox do site para os jogadores logados. Quem está no site vê na hora.</DialogDescription>
      </DialogHeader>

      <div class="grid gap-6 md:grid-cols-[minmax(0,1fr)_240px]">
        <div class="space-y-4">
          <div class="space-y-1.5">
            <Label>Título *</Label>
            <Input v-model="form.title" maxlength="120" placeholder="Bônus de quarta" />
          </div>
          <div class="space-y-1.5">
            <Label>Texto</Label>
            <Textarea v-model="form.body" rows="3" maxlength="500" placeholder="Deposite hoje e ganhe 10% a mais." />
          </div>
          <div class="space-y-1.5">
            <Label>Imagem (opcional)</Label>
            <div class="flex gap-2">
              <Input v-model="form.image_url" class="font-mono text-xs" placeholder="https://..." maxlength="1024" />
              <Button type="button" variant="outline" :disabled="isUploading" @click="fileInput?.click()">
                <Spinner v-if="isUploading" class="mr-2 size-4" />
                Enviar
              </Button>
              <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="upload" />
            </div>
            <p class="text-xs text-muted-foreground">A imagem enviada fica guardada em Banners.</p>
          </div>
          <div class="grid gap-4 sm:grid-cols-[minmax(0,1fr)_140px]">
            <div class="space-y-1.5">
              <Label>Link (opcional)</Label>
              <Input v-model="form.link_url" class="font-mono text-xs" placeholder="https://meusite.com/promocoes" maxlength="1024" />
            </div>
            <div class="space-y-1.5">
              <Label>Texto do botão</Label>
              <Input v-model="form.link_label" maxlength="40" placeholder="Ver mais" :disabled="!form.link_url" />
            </div>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Para quem</Label>
              <Select v-model="audience">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="option in audienceOptions" :key="option.value" :value="option.value">{{ option.label }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-1.5">
              <Label>Fica no Inbox por</Label>
              <Select v-model="expires">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="option in expiresOptions" :key="option.value" :value="option.value">{{ option.label }}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div v-if="audience === 'target_audience'" class="space-y-1.5">
            <Label>Público alvo</Label>
            <TargetAudienceSelect v-model="audienceId" :filter-id="projectId" />
          </div>
          <p v-if="audience === 'everyone'" class="text-xs text-muted-foreground">
            Vale também para quem se cadastrar depois, enquanto a mensagem estiver no Inbox.
          </p>
        </div>

        <div class="space-y-1.5">
          <Label>Prévia</Label>
          <div class="overflow-hidden rounded-xl border bg-white text-[13px] text-neutral-900 shadow-sm">
            <div class="border-b px-3 py-2 text-sm font-bold">Notificações</div>
            <div class="space-y-1 bg-green-50 px-3 py-3">
              <img v-if="previewImage" :src="previewImage" alt="" class="mb-2 w-full rounded-lg" />
              <p class="font-semibold">{{ form.title || "Título da notificação" }}</p>
              <p v-if="form.body" class="whitespace-pre-wrap text-neutral-600">{{ form.body }}</p>
              <span v-if="form.link_url" class="mt-2 inline-block rounded-md bg-green-600 px-3 py-1 text-xs font-semibold text-white">
                {{ form.link_label || "Ver mais" }}
              </span>
              <p class="pt-1 text-xs text-neutral-400">agora</p>
            </div>
          </div>
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" @click="emit('update:open', false)">Cancelar</Button>
        <Button :disabled="isSending || !valid" @click="send">
          <Spinner v-if="isSending" class="mr-2 size-4" />
          Enviar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import TargetAudienceSelect from "@/components/selects/TargetAudienceSelect.vue";
import Banners from "@/services/banners";
import SiteTracking, { type PulseList } from "@/services/siteTracking";

const props = defineProps<{ open: boolean; projectId: number }>();
const emit = defineEmits<{ "update:open": [value: boolean]; sent: [] }>();

const audienceOptions = [
  { value: "everyone", label: "Todos os jogadores" },
  { value: "online", label: "Online agora" },
  { value: "active", label: "Ativos agora no site" },
  { value: "target_audience", label: "Um público alvo" },
];

const expiresOptions = [
  { value: "1", label: "1 dia" },
  { value: "3", label: "3 dias" },
  { value: "7", label: "7 dias" },
  { value: "30", label: "30 dias" },
];

const blank = () => ({ title: "", body: "", image_url: "", link_url: "", link_label: "" });
const form = ref(blank());
const audience = ref("everyone");
const audienceId = ref<number | null>(null);
const expires = ref("7");
const isSending = ref(false);
const isUploading = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = blank();
    audience.value = "everyone";
    audienceId.value = null;
    expires.value = "7";
  },
);

const previewImage = computed(() => (/^https:\/\//.test(form.value.image_url) ? form.value.image_url : null));

const valid = computed(() => Boolean(form.value.title.trim()) && (audience.value !== "target_audience" || Boolean(audienceId.value)));

const upload = async (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
  (event.target as HTMLInputElement).value = "";
  if (!file) return;
  isUploading.value = true;
  try {
    const result = await Banners.upload(props.projectId, [file], {});
    if (result.items[0]) form.value.image_url = result.items[0].url;
    else toast.error("Erro", { description: result.errors[0]?.message || "Não foi possível enviar a imagem." });
  } catch (error: any) {
    toast.error("Erro", { description: error?.response?.data?.message || "Não foi possível enviar a imagem." });
  } finally {
    isUploading.value = false;
  }
};

const send = async () => {
  isSending.value = true;
  try {
    const isList = audience.value === "online" || audience.value === "active";
    const result = await SiteTracking.sendNotification(props.projectId, {
      title: form.value.title.trim(),
      body: form.value.body.trim() || null,
      image_url: form.value.image_url.trim() || null,
      link_url: form.value.link_url.trim() || null,
      link_label: form.value.link_label.trim() || null,
      target: isList ? "list" : (audience.value as "everyone" | "target_audience"),
      list: isList ? (audience.value as PulseList) : null,
      target_audience_id: audience.value === "target_audience" ? audienceId.value : null,
      expires_days: Number(expires.value),
    });
    toast.success("Notificação enviada", { description: result.message });
    emit("update:open", false);
    emit("sent");
  } catch (error: any) {
    const data = error?.response?.data;
    const first = data?.errors ? (Object.values(data.errors)[0] as string[] | undefined)?.[0] : null;
    toast.error("Erro", { description: first || data?.message || "Não foi possível enviar a notificação." });
  } finally {
    isSending.value = false;
  }
};
</script>
