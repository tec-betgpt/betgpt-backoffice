<template>
  <div class="space-y-6">
    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <details class="max-w-2xl rounded-md border px-4 py-3 text-sm">
        <summary class="cursor-pointer font-medium">Como criar o bot</summary>
        <ol class="mt-3 list-decimal space-y-1 pl-5 text-muted-foreground">
          <li>No Telegram, abra o <strong>@BotFather</strong> e mande <code>/newbot</code>.</li>
          <li>Escolha o nome e o usuário do bot (precisa terminar em <code>bot</code>).</li>
          <li>Copie o token que o BotFather responder e cole aqui.</li>
          <li>Adicione o bot nos grupos. Em canais, ele precisa ser administrador com permissão de publicar.</li>
        </ol>
      </details>
      <div class="flex gap-2">
        <Button variant="outline" :disabled="loading" @click="emit('reload')">Atualizar</Button>
        <Button @click="openCreate">+ Cadastrar bot</Button>
      </div>
    </div>

    <Card>
      <CardContent class="pt-6">
        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bot</TableHead>
                <TableHead>Token</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead class="text-right">Grupos</TableHead>
                <TableHead>Verificado em</TableHead>
                <TableHead class="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-if="loading">
                <TableCell colspan="6" class="py-8 text-center text-muted-foreground">Carregando bots...</TableCell>
              </TableRow>
              <CustomTableEmpty v-else-if="bots.length === 0" :colspan="6" title="Nenhum bot cadastrado" />
              <TableRow v-for="bot in bots" :key="bot.id">
                <TableCell class="min-w-[200px]">
                  <div class="font-medium">{{ bot.name }}</div>
                  <a :href="`https://t.me/${bot.username}`" target="_blank" rel="noopener noreferrer" class="text-xs text-primary hover:underline">@{{ bot.username }}</a>
                </TableCell>
                <TableCell class="whitespace-nowrap font-mono text-xs text-muted-foreground">{{ bot.token_hint }}</TableCell>
                <TableCell class="min-w-[180px]">
                  <Badge v-if="bot.status === 'active'" variant="outline" class="border-emerald-300 text-emerald-700 dark:text-emerald-400">Ativo</Badge>
                  <template v-else>
                    <Badge variant="destructive">Token inválido</Badge>
                    <p v-if="bot.last_error" class="mt-1 text-xs text-muted-foreground">{{ bot.last_error }}</p>
                  </template>
                </TableCell>
                <TableCell class="text-right tabular-nums">{{ bot.chats_count ?? 0 }}</TableCell>
                <TableCell class="whitespace-nowrap text-sm text-muted-foreground">{{ formatDateTime(bot.last_checked_at) }}</TableCell>
                <TableCell>
                  <div class="flex justify-end gap-2">
                    <Button variant="outline" size="sm" :disabled="checkingId === bot.id" @click="check(bot)">
                      {{ checkingId === bot.id ? "Verificando..." : "Verificar" }}
                    </Button>
                    <Button variant="outline" size="sm" @click="openEdit(bot)">Editar</Button>
                    <Button variant="destructive" size="sm" @click="deleting = bot">Remover</Button>
                  </div>
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>

    <Dialog v-model:open="isFormOpen">
      <DialogContent class="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{{ editing ? `Editar ${editing.name}` : "Cadastrar bot" }}</DialogTitle>
          <DialogDescription>
            {{ editing ? "Troque o nome ou cole um token novo do mesmo bot (depois de revogar no BotFather)." : "Cole o token que o @BotFather enviou." }}
          </DialogDescription>
        </DialogHeader>
        <form class="space-y-4" @submit.prevent="save">
          <div class="space-y-2">
            <Label for="telegram-bot-token">{{ editing ? "Token novo (opcional)" : "Token do bot" }}</Label>
            <Input
              id="telegram-bot-token"
              v-model="form.token"
              autocomplete="off"
              class="font-mono"
              placeholder="123456789:AAH..."
            />
          </div>
          <div class="space-y-2">
            <Label for="telegram-bot-name">Nome na Elevate {{ editing ? "" : "(opcional)" }}</Label>
            <Input id="telegram-bot-name" v-model="form.name" maxlength="255" placeholder="Usa o nome do bot no Telegram" />
          </div>
          <Alert v-if="formError" variant="destructive"><AlertDescription>{{ formError }}</AlertDescription></Alert>
          <DialogFooter>
            <Button type="button" variant="outline" :disabled="saving" @click="isFormOpen = false">Cancelar</Button>
            <Button type="submit" :disabled="saving || (!editing && !form.token.trim())">
              {{ saving ? "Conferindo no Telegram..." : editing ? "Salvar" : "Cadastrar" }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <AlertDialog :open="Boolean(deleting)" @update:open="deleting = $event ? deleting : null">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover bot</AlertDialogTitle>
          <AlertDialogDescription>
            O bot <strong>@{{ deleting?.username }}</strong> sai da Elevate. Ele continua existindo no Telegram.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction :disabled="removing" @click="confirmDelete">{{ removing ? "Removendo..." : "Remover" }}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { toast } from "vue-sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import type { TelegramBot } from "@/contracts/telegram";
import { apiErrorMessage, checkTelegramBot, createTelegramBot, deleteTelegramBot, updateTelegramBot } from "@/services/telegram";
import { formatDateTime } from "./format";

const props = defineProps<{ projectId: number; bots: TelegramBot[]; loading: boolean }>();
const emit = defineEmits<{ (event: "reload"): void }>();

const isFormOpen = ref(false);
const editing = ref<TelegramBot | null>(null);
const form = reactive({ token: "", name: "" });
const formError = ref("");
const saving = ref(false);
const checkingId = ref<number | null>(null);
const deleting = ref<TelegramBot | null>(null);
const removing = ref(false);

function openCreate() {
  editing.value = null;
  Object.assign(form, { token: "", name: "" });
  formError.value = "";
  isFormOpen.value = true;
}

function openEdit(bot: TelegramBot) {
  editing.value = bot;
  Object.assign(form, { token: "", name: bot.name });
  formError.value = "";
  isFormOpen.value = true;
}

async function save() {
  saving.value = true;
  formError.value = "";
  try {
    if (editing.value) {
      await updateTelegramBot(editing.value, {
        name: form.name.trim() || editing.value.name,
        ...(form.token.trim() ? { token: form.token.trim() } : {}),
      });
      toast.success("Bot atualizado");
    } else {
      const bot = await createTelegramBot(props.projectId, { token: form.token.trim(), name: form.name.trim() || null });
      toast.success("Bot cadastrado", { description: `@${bot.username} pronto para usar.` });
    }
    isFormOpen.value = false;
    emit("reload");
  } catch (error) {
    formError.value = apiErrorMessage(error, "Não foi possível salvar o bot.");
  } finally {
    saving.value = false;
  }
}

async function check(bot: TelegramBot) {
  checkingId.value = bot.id;
  try {
    const result = await checkTelegramBot(bot);
    if (result.bot.status === "active") toast.success(result.message || "Bot funcionando.");
    else toast.error("Token inválido", { description: result.message || undefined });
    emit("reload");
  } catch (error) {
    toast.error("Não foi possível verificar", { description: apiErrorMessage(error, "Tente de novo.") });
  } finally {
    checkingId.value = null;
  }
}

async function confirmDelete() {
  if (!deleting.value) return;
  removing.value = true;
  try {
    await deleteTelegramBot(deleting.value);
    toast.success("Bot removido");
    deleting.value = null;
    emit("reload");
  } catch (error) {
    toast.error("Não foi possível remover", { description: apiErrorMessage(error, "Tente de novo.") });
  } finally {
    removing.value = false;
  }
}
</script>
