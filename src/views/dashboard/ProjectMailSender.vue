<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="space-y-0.5 mb-10">
      <h2 class="text-2xl font-bold tracking-tight">Remetente de e-mail</h2>
      <p class="text-muted-foreground">
        O endereço que aparece no "De:" dos e-mails de campanha de {{ projectName }}. O envio continua pela Elevate.
      </p>
    </div>

    <Card v-if="!projectId">
      <CardContent class="py-10 text-center text-muted-foreground">
        O remetente é por projeto. Abra um projeto para configurar.
      </CardContent>
    </Card>

    <template v-else-if="isLoading">
      <CardSkeleton :actions="1" :rows="0" />
      <CardSkeleton>
        <div class="grid max-w-xl gap-4">
          <div v-for="i in 3" :key="i" class="space-y-2">
            <Skeleton class="h-4 w-32" />
            <Skeleton class="h-9 w-full" />
          </div>
          <Skeleton class="h-9 w-20" />
        </div>
      </CardSkeleton>
    </template>

    <template v-else-if="state">
      <Card>
        <CardHeader class="flex flex-row items-start justify-between gap-4 space-y-0">
          <div class="space-y-1">
            <CardTitle class="text-base">Situação</CardTitle>
            <CardDescription>
              <template v-if="!sender">
                As campanhas saem como
                <span class="font-medium text-foreground">{{ formatFrom(state.default.from_name, state.default.from_address) }}</span>.
              </template>
              <template v-else-if="sender.status === 'confirmed'">
                As campanhas saem como
                <span class="font-medium text-foreground">{{ formatFrom(sender.from_name, sender.from_address) }}</span>.
              </template>
              <template v-else>
                Enquanto {{ sender.from_address }} não for confirmado, as campanhas saem como
                <span class="font-medium text-foreground">{{ formatFrom(state.default.from_name, state.default.from_address) }}</span>.
              </template>
            </CardDescription>
          </div>
          <Badge v-if="!sender" variant="outline" class="shrink-0 font-normal">Remetente da Elevate</Badge>
          <Badge v-else-if="sender.status === 'confirmed'" class="shrink-0 bg-green-600 hover:bg-green-600 text-white">
            <CheckCircle2 class="size-3.5 mr-1" />
            Confirmado
          </Badge>
          <Badge v-else class="shrink-0 bg-yellow-400 hover:bg-yellow-400 text-black">
            <Clock class="size-3.5 mr-1" />
            Aguardando confirmação
          </Badge>
        </CardHeader>

        <CardContent v-if="sender && sender.status === 'pending'" class="pt-0">
          <Alert>
            <MailCheck class="size-4" />
            <AlertTitle>Falta confirmar o endereço</AlertTitle>
            <AlertDescription>
              <template v-if="state.automatic_verification">
                Enviamos um e-mail do Postmark para <strong>{{ sender.from_address }}</strong>. Abra e clique em
                confirmar; depois volte aqui e clique em "Verificar agora".
              </template>
              <template v-else>A equipe da Elevate vai confirmar este endereço antes de liberar o envio.</template>
              <div class="mt-3 flex flex-wrap gap-2">
                <Button
                  v-if="state.automatic_verification"
                  size="sm"
                  variant="outline"
                  :disabled="busy !== null"
                  @click="checkNow"
                >
                  <Spinner v-if="busy === 'refresh'" class="size-4" />
                  <RefreshCw v-else class="size-4" />
                  Verificar agora
                </Button>
                <Button
                  v-if="state.automatic_verification"
                  size="sm"
                  variant="ghost"
                  :disabled="busy !== null"
                  @click="resend"
                >
                  <Spinner v-if="busy === 'resend'" class="size-4" />
                  Reenviar e-mail de confirmação
                </Button>
                <Button
                  v-if="state.can_confirm_manually"
                  size="sm"
                  variant="ghost"
                  :disabled="busy !== null"
                  @click="confirmManually"
                >
                  <Spinner v-if="busy === 'confirm'" class="size-4" />
                  Confirmar manualmente (Elevate)
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle class="text-base">{{ sender ? "Alterar remetente" : "Usar um remetente próprio" }}</CardTitle>
          <CardDescription>
            Use um endereço do domínio do projeto, como contato@seudominio.com. E-mails gratuitos (Gmail, Hotmail) não
            são aceitos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form class="grid gap-4 max-w-xl" @submit.prevent="save">
            <div class="grid gap-1.5">
              <Label for="sender-address">E-mail do remetente</Label>
              <Input
                id="sender-address"
                v-model="form.from_address"
                type="email"
                placeholder="contato@seudominio.com"
                autocomplete="off"
              />
            </div>
            <div class="grid gap-1.5">
              <Label for="sender-name">Nome do remetente</Label>
              <Input id="sender-name" v-model="form.from_name" :placeholder="projectName" autocomplete="off" />
              <p class="text-xs text-muted-foreground">Em branco, usamos o nome do projeto.</p>
            </div>
            <div class="grid gap-1.5">
              <Label for="sender-reply">Responder para (opcional)</Label>
              <Input
                id="sender-reply"
                v-model="form.reply_to"
                type="email"
                placeholder="suporte@seudominio.com"
                autocomplete="off"
              />
            </div>
            <p v-if="addressChanged && sender" class="text-sm text-muted-foreground">
              Ao trocar o e-mail, o novo endereço precisa ser confirmado. Até lá, as campanhas saem pelo remetente da
              Elevate.
            </p>
            <div class="flex flex-wrap gap-2">
              <Button type="submit" class="bg-yellow-400 dark:text-black hover:text-white" :disabled="busy !== null">
                <Spinner v-if="busy === 'save'" class="size-4" />
                Salvar
              </Button>
              <Button
                v-if="sender"
                type="button"
                variant="ghost"
                class="text-destructive"
                :disabled="busy !== null"
                @click="removeOpen = true"
              >
                <Trash2 class="size-4" />
                Remover remetente
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card v-if="dnsRecords.length">
        <CardHeader>
          <CardTitle class="text-base">Autenticar o domínio (recomendado)</CardTitle>
          <CardDescription>
            Não é obrigatório para enviar, mas melhora a entrega na caixa de entrada. Crie estes registros no DNS de
            {{ sender?.dns?.domain }}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div class="w-full overflow-x-auto">
            <Table class="w-full">
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Nome</TableHead>
                  <TableHead>Valor</TableHead>
                  <TableHead class="text-right">Situação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow v-for="record in dnsRecords" :key="record.type + record.name">
                  <TableCell class="font-mono text-xs">{{ record.type }}</TableCell>
                  <TableCell class="font-mono text-xs break-all">
                    <button type="button" class="hover:underline text-left" title="Copiar" @click="copy(record.name)">
                      {{ record.name }}
                    </button>
                  </TableCell>
                  <TableCell class="font-mono text-xs max-w-[420px] break-all">
                    <button type="button" class="hover:underline text-left" title="Copiar" @click="copy(record.value)">
                      {{ record.value }}
                    </button>
                  </TableCell>
                  <TableCell class="text-right">
                    <Badge v-if="record.verified" class="bg-green-600 hover:bg-green-600 text-white font-normal">
                      Verificado
                    </Badge>
                    <Badge v-else variant="outline" class="font-normal">Pendente</Badge>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </template>

    <AlertDialog v-model:open="removeOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover o remetente?</AlertDialogTitle>
          <AlertDialogDescription>
            As campanhas de {{ projectName }} voltam a sair como
            {{ formatFrom(state?.default.from_name ?? null, state?.default.from_address ?? null) }}.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction @click="remove">Remover</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { toast } from "vue-sonner";
import { CheckCircle2, Clock, MailCheck, RefreshCw, Trash2 } from "lucide-vue-next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import CardSkeleton from "@/components/custom/skeletons/CardSkeleton.vue";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
import ProjectMailSender, { type MailSenderState } from "@/services/projectMailSender";

type Busy = "save" | "refresh" | "resend" | "confirm" | "remove" | null;

const workspace = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();

const state = ref<MailSenderState | null>(null);
const isLoading = ref(true);
const busy = ref<Busy>(null);
const removeOpen = ref(false);
const form = ref({ from_address: "", from_name: "", reply_to: "" });

const projectId = computed(() => (workspace.isGroupWorkspace ? null : workspace.numericProjectId));
const projectName = computed(() => workspace.activeGroupProject?.name ?? "este projeto");
const sender = computed(() => state.value?.sender ?? null);
const addressChanged = computed(
  () => form.value.from_address.trim().toLowerCase() !== (sender.value?.from_address ?? ""),
);

const dnsRecords = computed(() => {
  const dns = sender.value?.dns;
  if (!dns) return [];

  const records: { type: string; name: string; value: string; verified: boolean }[] = [];
  if (dns.dkim_host && dns.dkim_value) {
    records.push({ type: "TXT", name: dns.dkim_host, value: dns.dkim_value, verified: dns.dkim_verified });
  }
  if (dns.return_path_domain && dns.return_path_cname) {
    records.push({
      type: "CNAME",
      name: dns.return_path_domain,
      value: dns.return_path_cname,
      verified: dns.return_path_verified,
    });
  }
  return records;
});

const formatFrom = (name: string | null, address: string | null) => {
  if (!address) return "o remetente padrão";
  return name ? `${name} <${address}>` : address;
};

const errorMessage = (error: unknown, fallback: string) => {
  const data = (error as any)?.response?.data;
  const firstError = data?.errors ? Object.values(data.errors).flat()[0] : null;
  return (firstError as string) || data?.message || fallback;
};

const apply = (next: MailSenderState) => {
  state.value = next;
  form.value = {
    from_address: next.sender?.from_address ?? "",
    from_name: next.sender?.from_name ?? "",
    reply_to: next.sender?.reply_to ?? "",
  };
};

const load = async () => {
  if (!projectId.value) {
    state.value = null;
    isLoading.value = false;
    return;
  }

  isLoading.value = true;
  try {
    apply(await ProjectMailSender.show(projectId.value));
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível carregar o remetente.") });
  } finally {
    isLoading.value = false;
  }
};

const run = async (kind: Exclude<Busy, null>, action: () => Promise<void>, fallback: string) => {
  if (!projectId.value) return;
  busy.value = kind;
  try {
    await action();
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, fallback) });
  } finally {
    busy.value = null;
  }
};

const save = () => {
  if (!form.value.from_address.trim()) {
    toast.error("Validação", { description: "Informe o e-mail do remetente." });
    return;
  }

  return run(
    "save",
    async () => {
      const result = await ProjectMailSender.save(projectId.value!, {
        from_address: form.value.from_address.trim(),
        from_name: form.value.from_name.trim() || null,
        reply_to: form.value.reply_to.trim() || null,
      });
      apply(result.state);
      toast("Sucesso", { description: result.message });
    },
    "Não foi possível salvar o remetente.",
  );
};

const checkNow = () =>
  run(
    "refresh",
    async () => {
      apply(await ProjectMailSender.refresh(projectId.value!));
      if (sender.value?.status === "confirmed") {
        toast("Sucesso", { description: "Remetente confirmado. As próximas campanhas já saem com ele." });
      } else {
        toast("Ainda não confirmado", { description: "O Postmark ainda não recebeu a confirmação do link." });
      }
    },
    "Não foi possível verificar agora.",
  );

const resend = () =>
  run(
    "resend",
    async () => {
      const result = await ProjectMailSender.resend(projectId.value!);
      toast("Sucesso", { description: result.message });
    },
    "Não foi possível reenviar a confirmação.",
  );

const confirmManually = () =>
  run(
    "confirm",
    async () => {
      const result = await ProjectMailSender.confirm(projectId.value!);
      apply(result.state);
      toast("Sucesso", { description: result.message });
    },
    "Não foi possível confirmar.",
  );

const remove = () =>
  run(
    "remove",
    async () => {
      const result = await ProjectMailSender.remove(projectId.value!);
      apply(result.state);
      toast("Sucesso", { description: result.message });
    },
    "Não foi possível remover o remetente.",
  );

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copiado", { description: text.length > 60 ? `${text.slice(0, 60)}…` : text });
  } catch {
    toast.error("Erro", { description: "Não foi possível copiar." });
  }
};

onMounted(load);
onWorkspaceChange(load);

useScreenContext(
  "Remetente dos e-mails de campanha do projeto",
  () => ({ project_id: projectId.value ?? "" }),
  "/v1/projects/{project}/mail-sender",
);
</script>
