<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full" @paste="onPaste">
    <div class="space-y-0.5 mb-10">
      <h2 class="text-2xl font-bold tracking-tight">Banners</h2>
      <p class="text-muted-foreground">
        Imagens de {{ projectName }} hospedadas pela Elevate, com link público para usar em e-mails, pop-ups e sites.
      </p>
    </div>

    <Card v-if="!projectId">
      <CardContent class="py-10 text-center text-muted-foreground">
        Os banners são por projeto. Abra um projeto para enviar e ver as imagens.
      </CardContent>
    </Card>

    <template v-else>
      <Card>
        <CardContent class="p-6">
          <div
            class="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors cursor-pointer"
            :class="dragging ? 'border-primary bg-primary/5' : 'border-muted-foreground/25 hover:border-muted-foreground/50'"
            role="button"
            tabindex="0"
            @click="pickFiles"
            @keydown.enter.prevent="pickFiles"
            @dragover.prevent="dragging = true"
            @dragleave.prevent="dragging = false"
            @drop.prevent="onDrop"
          >
            <Spinner v-if="uploading" class="size-8 text-muted-foreground" />
            <ImageUp v-else class="size-8 text-muted-foreground" />
            <div v-if="uploading" class="w-full max-w-xs space-y-2">
              <p class="text-sm font-medium">Enviando… {{ progress }}%</p>
              <Progress :model-value="progress" />
            </div>
            <template v-else>
              <p class="text-sm font-medium">Arraste as imagens aqui, clique para escolher ou cole com Ctrl+V</p>
              <p class="text-xs text-muted-foreground">
                JPG, PNG, GIF ou WebP · até {{ limits.max_mb }} MB cada · {{ limits.max_files }} por vez
              </p>
            </template>
          </div>
          <input
            ref="fileInput"
            type="file"
            class="hidden"
            multiple
            accept="image/jpeg,image/png,image/gif,image/webp"
            @change="onFileInput"
          />
          <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" :disabled="uploading" @click="urlOpen = true">
                <Link2 class="size-4" />
                Importar de um link
              </Button>
              <Button variant="outline" size="sm" :disabled="busyLink" @click="createUploadLink">
                <Spinner v-if="busyLink" class="size-4" />
                <Terminal v-else class="size-4" />
                Link de envio (automação)
              </Button>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <Label for="banner-resize" class="text-sm font-normal text-muted-foreground">Tamanho</Label>
              <Select v-model="resize">
                <SelectTrigger id="banner-resize" class="h-9 w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="option in RESIZE_OPTIONS" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <Label for="banner-expiration" class="ml-2 text-sm font-normal text-muted-foreground">Remover depois de</Label>
              <Select v-model="expiresIn">
                <SelectTrigger id="banner-expiration" class="h-9 w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="option in EXPIRATION_OPTIONS" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
              <Input
                v-if="expiresIn === 'custom'"
                v-model="expiresAtCustom"
                type="datetime-local"
                :min="minDateTime()"
                class="h-9 w-52"
                aria-label="Data e hora da remoção"
              />
            </div>
          </div>
          <p v-if="resize !== 'none'" class="mt-2 text-xs text-muted-foreground">
            A imagem é reduzida para caber em {{ resize.replace("x", "×") }}, sem esticar nem cortar. Imagens menores e GIFs
            ficam no tamanho original.
          </p>
        </CardContent>
      </Card>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="relative w-full max-w-sm">
          <Search class="absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
          <Input v-model="search" placeholder="Buscar pelo nome" class="pl-8" />
        </div>
        <p v-if="usage.count" class="text-sm text-muted-foreground">
          {{ usage.count }} {{ usage.count === 1 ? "imagem" : "imagens" }} · {{ formatBytes(usage.bytes) }}
        </p>
      </div>

      <div v-if="isLoading" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <Card v-for="i in 8" :key="i" class="overflow-hidden">
          <Skeleton class="aspect-video w-full rounded-none" />
          <CardContent class="space-y-2 p-3">
            <Skeleton class="h-4 w-3/4" />
            <Skeleton class="h-3 w-1/2" />
          </CardContent>
        </Card>
      </div>

      <Empty v-else-if="!banners.length" class="border">
        <EmptyHeader>
          <EmptyMedia variant="icon"><Images /></EmptyMedia>
          <EmptyTitle>{{ search ? "Nenhum banner com esse nome" : "Nenhum banner ainda" }}</EmptyTitle>
          <EmptyDescription>
            {{ search ? "Tente outro termo." : "Envie a primeira imagem para ter o link público dela." }}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>

      <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <Card v-for="banner in banners" :key="banner.id" class="group overflow-hidden">
          <a :href="banner.url" target="_blank" rel="noopener" class="block bg-muted/60">
            <img
              :src="banner.url"
              :alt="banner.name"
              loading="lazy"
              class="aspect-video w-full object-contain"
            />
          </a>
          <CardContent class="space-y-3 p-3">
            <div class="min-w-0">
              <p class="truncate text-sm font-medium" :title="banner.name">{{ banner.name }}</p>
              <p class="truncate text-xs text-muted-foreground">
                {{ banner.width }}×{{ banner.height }} · {{ formatBytes(banner.size) }} · {{ formatDate(banner.created_at) }}
                <template v-if="banner.source === 'mcp'"> · via MCP</template>
                <template v-else-if="banner.source === 'link'"> · via link de envio</template>
              </p>
              <p
                v-if="banner.expires_at"
                class="mt-0.5 flex items-center gap-1 text-xs"
                :class="expiresSoon(banner.expires_at) ? 'text-destructive' : 'text-muted-foreground'"
              >
                <Clock class="size-3" />
                {{ expiresLabel(banner.expires_at) }}
              </p>
            </div>
            <div class="flex gap-2">
              <Button size="sm" variant="secondary" class="flex-1" @click="copy(banner.url, 'Link copiado')">
                <Copy class="size-4" />
                Copiar link
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger as-child>
                  <Button size="icon" variant="ghost" class="size-8" aria-label="Mais ações">
                    <MoreHorizontal class="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem @click="copy(banner.html, 'HTML copiado')">
                    <Code class="size-4" />
                    Copiar HTML
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="copy(banner.markdown, 'Markdown copiado')">
                    <FileText class="size-4" />
                    Copiar Markdown
                  </DropdownMenuItem>
                  <DropdownMenuItem as-child>
                    <a :href="banner.url" target="_blank" rel="noopener">
                      <ExternalLink class="size-4" />
                      Abrir
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem @click="startRename(banner)">
                    <Pencil class="size-4" />
                    Renomear
                  </DropdownMenuItem>
                  <DropdownMenuItem @click="startExpiration(banner)">
                    <Clock class="size-4" />
                    Alterar validade
                  </DropdownMenuItem>
                  <DropdownMenuItem class="text-destructive focus:text-destructive" @click="askDelete(banner)">
                    <Trash2 class="size-4" />
                    Excluir
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardContent>
        </Card>
      </div>

      <div v-if="meta.last_page > 1" class="flex items-center justify-center gap-3">
        <Button variant="outline" size="sm" :disabled="page <= 1 || isLoading" @click="goTo(page - 1)">Anterior</Button>
        <span class="text-sm text-muted-foreground">Página {{ meta.current_page }} de {{ meta.last_page }}</span>
        <Button variant="outline" size="sm" :disabled="page >= meta.last_page || isLoading" @click="goTo(page + 1)">
          Próxima
        </Button>
      </div>
    </template>

    <Dialog v-model:open="urlOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Importar de um link</DialogTitle>
          <DialogDescription>
            A Elevate baixa a imagem do endereço e passa a hospedar uma cópia. O link precisa ser https e público.
            <template v-if="expiresIn !== 'never'">Ela sai do ar {{ removalText(expiresIn, expiresAtCustom) }}.</template>
          </DialogDescription>
        </DialogHeader>
        <div class="grid gap-4">
          <div class="grid gap-2">
            <Label for="banner-url">Endereço da imagem</Label>
            <Input id="banner-url" v-model="urlForm.url" placeholder="https://…/banner.png" @keydown.enter="importUrl" />
          </div>
          <div class="grid gap-2">
            <Label for="banner-url-name">Nome (opcional)</Label>
            <Input id="banner-url-name" v-model="urlForm.name" placeholder="Ex.: Black Friday 1080x1080" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" @click="urlOpen = false">Cancelar</Button>
          <Button :disabled="!urlForm.url.trim() || busyUrl" @click="importUrl">
            <Spinner v-if="busyUrl" class="size-4" />
            Importar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="linkOpen">
      <DialogContent class="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Link de envio</DialogTitle>
          <DialogDescription>
            Serve para mandar imagens sem login, por automação ou terminal. Vale para um envio só e expira
            {{ uploadLink ? formatDateTime(uploadLink.expires_at) : "" }}. Quem tiver o link consegue enviar, então não
            compartilhe.
            <template v-if="expiresIn !== 'never'">
              Os banners enviados por ele saem do ar {{ removalText(expiresIn, expiresAtCustom) }}.
            </template>
          </DialogDescription>
        </DialogHeader>
        <div v-if="uploadLink" class="grid gap-4 min-w-0">
          <div class="grid gap-2 min-w-0">
            <Label>Link</Label>
            <div class="flex min-w-0 gap-2">
              <Input :model-value="uploadLink.url" readonly class="font-mono text-xs" />
              <Button variant="outline" size="icon" aria-label="Copiar link" @click="copy(uploadLink.url, 'Link copiado')">
                <Copy class="size-4" />
              </Button>
            </div>
          </div>
          <div class="grid gap-2 min-w-0">
            <Label>Exemplo com curl</Label>
            <div class="flex min-w-0 gap-2">
              <pre class="min-w-0 flex-1 overflow-x-auto rounded-md bg-muted p-3 text-xs">{{ curlExample }}</pre>
              <Button variant="outline" size="icon" aria-label="Copiar comando" @click="copy(curlExample, 'Comando copiado')">
                <Copy class="size-4" />
              </Button>
            </div>
            <p class="text-xs text-muted-foreground">
              Aceita vários arquivos em <code>files[]</code> (até {{ uploadLink.max_files }}) ou a imagem crua no corpo, com
              <code>Content-Type: image/png</code> e <code>?name=</code> no link.
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button @click="linkOpen = false">Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="renaming !== null" @update:open="(open) => !open && (renaming = null)">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Renomear banner</DialogTitle>
          <DialogDescription>O link continua o mesmo.</DialogDescription>
        </DialogHeader>
        <Input v-model="renameValue" @keydown.enter="saveRename" />
        <DialogFooter>
          <Button variant="outline" @click="renaming = null">Cancelar</Button>
          <Button :disabled="!renameValue.trim() || busyRename" @click="saveRename">
            <Spinner v-if="busyRename" class="size-4" />
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <Dialog :open="changingExpiration !== null" @update:open="(open) => !open && (changingExpiration = null)">
      <DialogContent class="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Alterar validade</DialogTitle>
          <DialogDescription>
            Conta a partir de agora. Quando vencer, a imagem sai do ar e o link para de funcionar.
          </DialogDescription>
        </DialogHeader>
        <Select v-model="expirationValue">
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="option in EXPIRATION_OPTIONS" :key="option.value" :value="option.value">
              {{
                option.value === "never"
                  ? "Nunca remover"
                  : option.value === "custom"
                    ? "Remover numa data específica"
                    : `Remover em ${option.label}`
              }}
            </SelectItem>
          </SelectContent>
        </Select>
        <Input
          v-if="expirationValue === 'custom'"
          v-model="expirationCustom"
          type="datetime-local"
          :min="minDateTime()"
          aria-label="Data e hora da remoção"
        />
        <DialogFooter>
          <Button variant="outline" @click="changingExpiration = null">Cancelar</Button>
          <Button :disabled="busyExpiration" @click="saveExpiration">
            <Spinner v-if="busyExpiration" class="size-4" />
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    <AlertDialog v-model:open="deleteOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir "{{ toDelete?.name }}"?</AlertDialogTitle>
          <AlertDialogDescription>
            A imagem sai do ar na hora. E-mails, pop-ups e sites que usam este link vão mostrar a imagem quebrada. Não dá
            para desfazer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction class="bg-destructive text-destructive-foreground hover:bg-destructive/90" @click="confirmDelete">
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import {
  Clock,
  Code,
  Copy,
  ExternalLink,
  FileText,
  ImageUp,
  Images,
  Link2,
  MoreHorizontal,
  Pencil,
  Search,
  Terminal,
  Trash2,
} from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useWorkspaceStore } from "@/stores/workspace";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import Banners, { type Banner, type BannerOptions, type BannerPage, type BannerUploadLink } from "@/services/banners";

const ACCEPTED = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const BATCH_BYTES = 40 * 1024 * 1024;
const EXPIRATION_OPTIONS = [
  { value: "never", label: "Nunca" },
  { value: "1h", label: "1 hora" },
  { value: "3h", label: "3 horas" },
  { value: "6h", label: "6 horas" },
  { value: "12h", label: "12 horas" },
  { value: "1d", label: "1 dia" },
  { value: "2d", label: "2 dias" },
  { value: "3d", label: "3 dias" },
  { value: "4d", label: "4 dias" },
  { value: "5d", label: "5 dias" },
  { value: "6d", label: "6 dias" },
  { value: "1w", label: "1 semana" },
  { value: "2w", label: "2 semanas" },
  { value: "3w", label: "3 semanas" },
  { value: "1mo", label: "1 mês" },
  { value: "2mo", label: "2 meses" },
  { value: "3mo", label: "3 meses" },
  { value: "4mo", label: "4 meses" },
  { value: "5mo", label: "5 meses" },
  { value: "6mo", label: "6 meses" },
  { value: "1y", label: "1 ano" },
  { value: "custom", label: "Data específica…" },
];
// Mesmas opções do postimages: a imagem é reduzida para caber, sem esticar.
const RESIZE_OPTIONS = [
  { value: "none", label: "Original" },
  { value: "64x64", label: "64×64 (avatar / ícone)" },
  { value: "150x150", label: "150×150 (prévia pequena)" },
  { value: "320x240", label: "320×240 (sites e e-mail)" },
  { value: "640x480", label: "640×480 (imagem pequena)" },
  { value: "800x600", label: "800×600 (imagem média)" },
  { value: "1024x768", label: "1024×768 (imagem grande)" },
  { value: "1280x720", label: "1280×720 (HD)" },
  { value: "1920x1080", label: "1920×1080 (Full HD)" },
  { value: "3840x2160", label: "3840×2160 (4K)" },
];

const workspace = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();

const banners = ref<Banner[]>([]);
const meta = ref<BannerPage["meta"]>({ current_page: 1, last_page: 1, total: 0 });
const usage = ref<BannerPage["usage"]>({ count: 0, bytes: 0 });
const limits = ref<BannerPage["limits"]>({ max_mb: 10, max_files: 20, types: [], expirations: [], resize: [] });
const isLoading = ref(true);
const page = ref(1);
const search = ref("");

const fileInput = ref<HTMLInputElement | null>(null);
const dragging = ref(false);
const uploading = ref(false);
const progress = ref(0);

const urlOpen = ref(false);
const urlForm = ref({ url: "", name: "" });
const busyUrl = ref(false);

const linkOpen = ref(false);
const busyLink = ref(false);
const uploadLink = ref<BannerUploadLink | null>(null);

const expiresIn = ref("never");
const expiresAtCustom = ref("");
const resize = ref("none");
const changingExpiration = ref<Banner | null>(null);
const expirationValue = ref("never");
const expirationCustom = ref("");
const busyExpiration = ref(false);

const renaming = ref<Banner | null>(null);
const renameValue = ref("");
const busyRename = ref(false);
const toDelete = ref<Banner | null>(null);
const deleteOpen = ref(false);

const projectId = computed(() => (workspace.isGroupWorkspace ? null : workspace.numericProjectId));
const projectName = computed(() => workspace.activeGroupProject?.name ?? "este projeto");
const curlExample = computed(() =>
  uploadLink.value ? `curl -F "files[]=@banner.png" "${uploadLink.value.url}"` : "",
);

const errorMessage = (error: unknown, fallback: string) => {
  const data = (error as any)?.response?.data;
  if ((error as any)?.response?.status === 413) return `A imagem passa do limite de ${limits.value.max_mb} MB.`;
  const firstError = data?.errors && !Array.isArray(data.errors) ? Object.values(data.errors).flat()[0] : null;
  return (typeof firstError === "string" && firstError) || data?.message || fallback;
};

const load = async () => {
  if (!projectId.value) {
    banners.value = [];
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  try {
    const result = await Banners.list(projectId.value, { search: search.value.trim() || undefined, page: page.value });
    banners.value = result.items;
    meta.value = result.meta;
    usage.value = result.usage;
    limits.value = result.limits;
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível carregar os banners.") });
  } finally {
    isLoading.value = false;
  }
};

const goTo = (next: number) => {
  page.value = next;
  load();
};

let searchTimer: ReturnType<typeof setTimeout> | undefined;
watch(search, () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    page.value = 1;
    load();
  }, 300);
});

const pickFiles = () => {
  if (!uploading.value) fileInput.value?.click();
};

const upload = async (files: File[]) => {
  if (!projectId.value || uploading.value) return;

  const images = files.filter((file) => ACCEPTED.includes(file.type));
  if (!images.length) {
    toast.error("Formato não aceito", { description: "Envie imagens JPG, PNG, GIF ou WebP." });
    return;
  }

  const maxBytes = limits.value.max_mb * 1024 * 1024;
  const tooBig = images.filter((file) => file.size > maxBytes);
  const ok = images.filter((file) => file.size <= maxBytes).slice(0, limits.value.max_files);
  if (tooBig.length) {
    toast.error("Arquivo grande demais", {
      description: `${tooBig.map((file) => file.name).join(", ")} passa de ${limits.value.max_mb} MB.`,
    });
  }
  if (!ok.length) return;
  const options = sendOptions();
  if (!options) return;

  // O servidor aceita até ~50 MB por pedido: vários arquivos grandes vão em lotes.
  const batches: File[][] = [];
  ok.forEach((file) => {
    const last = batches[batches.length - 1];
    const lastSize = last?.reduce((sum, item) => sum + item.size, 0) ?? 0;
    if (last && lastSize + file.size <= BATCH_BYTES) last.push(file);
    else batches.push([file]);
  });

  const totalBytes = ok.reduce((sum, file) => sum + file.size, 0);
  let sentBytes = 0;
  let created = 0;

  uploading.value = true;
  progress.value = 0;
  try {
    for (const batch of batches) {
      const batchBytes = batch.reduce((sum, file) => sum + file.size, 0);
      const result = await Banners.upload(projectId.value, batch, options, (percent) => {
        progress.value = Math.round(((sentBytes + (batchBytes * percent) / 100) / totalBytes) * 100);
      });
      sentBytes += batchBytes;
      created += result.items.length;
      result.errors.forEach((error) => toast.error(error.name, { description: error.message }));
    }
    toast("Sucesso", { description: created === 1 ? "Banner enviado." : `${created} banners enviados.` });
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível enviar as imagens.") });
  } finally {
    uploading.value = false;
    if (created) {
      page.value = 1;
      search.value = "";
      await load();
    }
  }
};

const onDrop = (event: DragEvent) => {
  dragging.value = false;
  upload(Array.from(event.dataTransfer?.files ?? []));
};

const onFileInput = (event: Event) => {
  const input = event.target as HTMLInputElement;
  upload(Array.from(input.files ?? []));
  input.value = "";
};

const onPaste = (event: ClipboardEvent) => {
  if (!projectId.value || urlOpen.value || linkOpen.value || renaming.value) return;
  const files = Array.from(event.clipboardData?.files ?? []);
  if (files.length) {
    event.preventDefault();
    upload(files);
  }
};

const importUrl = async () => {
  if (!projectId.value || !urlForm.value.url.trim()) return;
  const options = sendOptions();
  if (!options) return;
  busyUrl.value = true;
  try {
    const result = await Banners.importUrl(
      projectId.value,
      urlForm.value.url.trim(),
      urlForm.value.name.trim(),
      options,
    );
    toast("Sucesso", { description: result.message });
    urlOpen.value = false;
    urlForm.value = { url: "", name: "" };
    page.value = 1;
    await load();
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível importar a imagem.") });
  } finally {
    busyUrl.value = false;
  }
};

const createUploadLink = async () => {
  if (!projectId.value) return;
  const options = sendOptions();
  if (!options) return;
  busyLink.value = true;
  try {
    uploadLink.value = await Banners.uploadLink(projectId.value, options);
    linkOpen.value = true;
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível criar o link de envio.") });
  } finally {
    busyLink.value = false;
  }
};

const startRename = (banner: Banner) => {
  renaming.value = banner;
  renameValue.value = banner.name;
};

const saveRename = async () => {
  if (!projectId.value || !renaming.value || !renameValue.value.trim()) return;
  busyRename.value = true;
  try {
    const updated = await Banners.update(projectId.value, renaming.value.id, { name: renameValue.value.trim() });
    banners.value = banners.value.map((banner) => (banner.id === updated.id ? updated : banner));
    renaming.value = null;
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível renomear.") });
  } finally {
    busyRename.value = false;
  }
};

const startExpiration = (banner: Banner) => {
  changingExpiration.value = banner;
  expirationValue.value = "never";
  expirationCustom.value = "";
};

const saveExpiration = async () => {
  if (!projectId.value || !changingExpiration.value) return;
  busyExpiration.value = true;
  try {
    const expiration = expirationPayload(expirationValue.value, expirationCustom.value);
    if (!expiration) return;
    const updated = await Banners.update(projectId.value, changingExpiration.value.id, expiration);
    banners.value = banners.value.map((banner) => (banner.id === updated.id ? updated : banner));
    changingExpiration.value = null;
    toast("Sucesso", {
      description: updated.expires_at ? expiresLabel(updated.expires_at) : "O banner não expira mais.",
    });
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível alterar a validade.") });
  } finally {
    busyExpiration.value = false;
  }
};

const askDelete = (banner: Banner) => {
  toDelete.value = banner;
  deleteOpen.value = true;
};

const confirmDelete = async () => {
  const banner = toDelete.value;
  if (!projectId.value || !banner) return;
  try {
    await Banners.remove(projectId.value, banner.id);
    toast("Sucesso", { description: "Banner excluído." });
    if (banners.value.length === 1 && page.value > 1) page.value -= 1;
    await load();
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível excluir.") });
  }
};

const copy = async (text: string, title: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast(title, { description: text.length > 60 ? `${text.slice(0, 60)}…` : text });
  } catch {
    toast.error("Erro", { description: "Não foi possível copiar." });
  }
};

const formatBytes = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
};

const pad = (value: number) => String(value).padStart(2, "0");
const minDateTime = () => {
  const date = new Date(Date.now() + 5 * 60 * 1000);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

/** Validade no formato da API; null (com aviso) quando a data específica está vazia ou no passado. */
const expirationPayload = (value: string, custom: string): { expires_in?: string; expires_at?: string } | null => {
  if (value !== "custom") return { expires_in: value };
  const date = custom ? new Date(custom) : null;
  if (!date || Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) {
    toast.error("Validação", { description: "Escolha uma data e hora futuras para a remoção." });
    return null;
  }
  return { expires_at: date.toISOString() };
};

const sendOptions = (): BannerOptions | null => {
  const expiration = expirationPayload(expiresIn.value, expiresAtCustom.value);
  return expiration ? { ...expiration, resize: resize.value } : null;
};

const removalText = (value: string, custom: string) => {
  if (value === "custom") {
    return custom ? `em ${new Date(custom).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` : "na data escolhida";
  }
  return `em ${EXPIRATION_OPTIONS.find((option) => option.value === value)?.label ?? ""}`;
};

const expiresSoon = (iso: string) => new Date(iso).getTime() - Date.now() < 24 * 60 * 60 * 1000;

const expiresLabel = (iso: string) => {
  const hours = Math.max(0, Math.round((new Date(iso).getTime() - Date.now()) / 3_600_000));
  if (hours < 1) return "Expira em menos de 1 hora";
  if (hours < 24) return `Expira em ${hours} ${hours === 1 ? "hora" : "horas"}`;
  const days = Math.round(hours / 24);
  return `Expira em ${days} ${days === 1 ? "dia" : "dias"} (${new Date(iso).toLocaleDateString("pt-BR")})`;
};

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("pt-BR");
const formatDateTime = (iso: string) =>
  `às ${new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;

onMounted(load);
onWorkspaceChange(() => {
  page.value = 1;
  load();
});

useScreenContext(
  "Banners do projeto: imagens hospedadas pela Elevate com link público",
  () => ({ project_id: projectId.value ?? "", busca: search.value }),
  "/v1/projects/{project}/banners",
);
</script>
