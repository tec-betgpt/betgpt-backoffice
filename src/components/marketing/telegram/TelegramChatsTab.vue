<template>
  <div class="space-y-6">
    <Alert v-if="!loading && bots.length === 0">
      <AlertTitle>Cadastre um bot primeiro</AlertTitle>
      <AlertDescription>Os grupos são ligados a um bot, que é quem posta as mensagens.</AlertDescription>
    </Alert>

    <div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
      <div class="w-full space-y-2 md:max-w-xs">
        <Label>Bot</Label>
        <Select v-model="botFilter">
          <SelectTrigger><SelectValue placeholder="Todos os bots" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os bots</SelectItem>
            <SelectItem v-for="bot in bots" :key="bot.id" :value="String(bot.id)">{{ bot.name }} (@{{ bot.username }})</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button variant="outline" :disabled="loading" @click="emit('reload')">Atualizar</Button>
        <Button variant="outline" :disabled="bots.length === 0" @click="openDiscover">Buscar grupos do bot</Button>
        <Button :disabled="bots.length === 0" @click="openCreate()">+ Adicionar grupo</Button>
      </div>
    </div>

    <Card>
      <CardContent class="pt-6">
        <div class="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Grupo</TableHead>
                <TableHead>ID</TableHead>
                <TableHead>Bot</TableHead>
                <TableHead class="text-right">Membros</TableHead>
                <TableHead>Envio</TableHead>
                <TableHead class="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow v-if="loading">
                <TableCell colspan="6" class="py-8 text-center text-muted-foreground">Carregando grupos...</TableCell>
              </TableRow>
              <CustomTableEmpty v-else-if="visibleChats.length === 0" :colspan="6" title="Nenhum grupo cadastrado" />
              <TableRow v-for="chat in visibleChats" :key="chat.id">
                <TableCell class="min-w-[220px]">
                  <div class="font-medium">{{ chat.name }}</div>
                  <div class="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="secondary" class="px-1.5 py-0 text-[10px]">{{ TELEGRAM_CHAT_TYPE_LABELS[chat.type] }}</Badge>
                    <span v-if="chat.title && chat.title !== chat.name">{{ chat.title }}</span>
                    <a v-if="chat.username" :href="`https://t.me/${chat.username}`" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">@{{ chat.username }}</a>
                  </div>
                </TableCell>
                <TableCell class="font-mono text-xs">{{ chat.chat_id }}</TableCell>
                <TableCell class="whitespace-nowrap text-sm">{{ chat.bot ? `@${chat.bot.username}` : "—" }}</TableCell>
                <TableCell class="text-right tabular-nums">{{ chat.member_count?.toLocaleString("pt-BR") ?? "—" }}</TableCell>
                <TableCell class="min-w-[200px]">
                  <Badge v-if="chat.can_post" variant="outline" class="border-emerald-300 text-emerald-700 dark:text-emerald-400">Bot pode postar</Badge>
                  <template v-else>
                    <Badge variant="destructive">Bot não posta</Badge>
                    <p v-if="chat.last_error" class="mt-1 max-w-xs text-xs text-muted-foreground">{{ chat.last_error }}</p>
                  </template>
                  <p class="mt-1 text-[11px] text-muted-foreground">Verificado em {{ formatDateTime(chat.last_checked_at) }}</p>
                </TableCell>
                <TableCell>
                  <div class="flex justify-end gap-2">
                    <Button variant="outline" size="sm" :disabled="checkingId === chat.id" @click="check(chat)">
                      {{ checkingId === chat.id ? "Verificando..." : "Verificar" }}
                    </Button>
                    <Button variant="outline" size="sm" @click="openEdit(chat)">Editar</Button>
                    <Button variant="destructive" size="sm" @click="deleting = chat">Remover</Button>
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
          <DialogTitle>{{ editing ? `Editar ${editing.name}` : "Adicionar grupo" }}</DialogTitle>
          <DialogDescription>
            {{ editing ? "Troque o nome ou o bot que posta neste grupo." : "A Elevate confere no Telegram se o bot está no grupo e pode postar." }}
          </DialogDescription>
        </DialogHeader>
        <form class="space-y-4" @submit.prevent="save">
          <div class="space-y-2">
            <Label>Bot</Label>
            <Select v-model="form.botId">
              <SelectTrigger><SelectValue placeholder="Escolha o bot" /></SelectTrigger>
              <SelectContent>
                <SelectItem v-for="bot in bots" :key="bot.id" :value="String(bot.id)">{{ bot.name }} (@{{ bot.username }})</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div v-if="!editing" class="space-y-2">
            <Label for="telegram-chat-ref">Grupo ou canal</Label>
            <Input id="telegram-chat-ref" v-model="form.chat" autocomplete="off" placeholder="-1001234567890, @meucanal ou t.me/meucanal" />
            <p class="text-xs text-muted-foreground">
              Grupo privado: adicione o bot, mande uma mensagem no grupo e use <strong>Buscar grupos do bot</strong>.
            </p>
          </div>
          <div class="space-y-2">
            <Label for="telegram-chat-name">Nome na Elevate {{ editing ? "" : "(opcional)" }}</Label>
            <Input id="telegram-chat-name" v-model="form.name" maxlength="255" placeholder="Usa o nome do grupo no Telegram" />
          </div>
          <Alert v-if="formError" variant="destructive"><AlertDescription>{{ formError }}</AlertDescription></Alert>
          <DialogFooter>
            <Button type="button" variant="outline" :disabled="saving" @click="isFormOpen = false">Cancelar</Button>
            <Button type="submit" :disabled="saving || !form.botId || (!editing && !form.chat.trim())">
              {{ saving ? "Conferindo no Telegram..." : editing ? "Salvar" : "Adicionar" }}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <Dialog v-model:open="isDiscoverOpen">
      <DialogContent class="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Buscar grupos do bot</DialogTitle>
          <DialogDescription>
            Mostra os grupos em que o bot recebeu algo nas últimas 24 horas. Se o grupo não aparecer, mande uma mensagem nele ou adicione o bot de novo.
          </DialogDescription>
        </DialogHeader>
        <div class="space-y-4">
          <div class="flex items-end gap-2">
            <div class="flex-1 space-y-2">
              <Label>Bot</Label>
              <Select v-model="discoverBotId">
                <SelectTrigger><SelectValue placeholder="Escolha o bot" /></SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="bot in bots" :key="bot.id" :value="String(bot.id)">{{ bot.name }} (@{{ bot.username }})</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="outline" :disabled="discovering || !discoverBotId" @click="discover">
              {{ discovering ? "Buscando..." : "Buscar" }}
            </Button>
          </div>
          <Alert v-if="discoverError" variant="destructive"><AlertDescription>{{ discoverError }}</AlertDescription></Alert>
          <p v-else-if="discovered && discovered.length === 0" class="py-4 text-center text-sm text-muted-foreground">
            Nenhum grupo nas últimas 24 horas.
          </p>
          <ul v-else-if="discovered" class="divide-y rounded-md border">
            <li v-for="item in discovered" :key="item.chat_id" class="flex items-center justify-between gap-3 px-3 py-2">
              <div class="min-w-0">
                <div class="truncate text-sm font-medium">{{ item.title || item.chat_id }}</div>
                <div class="text-xs text-muted-foreground">
                  {{ TELEGRAM_CHAT_TYPE_LABELS[item.type] }} · <span class="font-mono">{{ item.chat_id }}</span>
                </div>
              </div>
              <Badge v-if="item.already_added" variant="secondary">Já cadastrado</Badge>
              <Button v-else size="sm" variant="outline" :disabled="addingId === item.chat_id" @click="addDiscovered(item)">
                {{ addingId === item.chat_id ? "Adicionando..." : "Adicionar" }}
              </Button>
            </li>
          </ul>
        </div>
      </DialogContent>
    </Dialog>

    <AlertDialog :open="Boolean(deleting)" @update:open="deleting = $event ? deleting : null">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remover grupo</AlertDialogTitle>
          <AlertDialogDescription>
            <strong>{{ deleting?.name }}</strong> sai da Elevate. O grupo e o bot continuam no Telegram.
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
import { computed, reactive, ref } from "vue";
import { toast } from "vue-sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import { TELEGRAM_CHAT_TYPE_LABELS, type TelegramBot, type TelegramChat, type TelegramDiscoveredChat } from "@/contracts/telegram";
import {
  apiErrorMessage,
  checkTelegramChat,
  createTelegramChat,
  deleteTelegramChat,
  discoverTelegramChats,
  updateTelegramChat,
} from "@/services/telegram";
import { formatDateTime } from "./format";

const props = defineProps<{ projectId: number; bots: TelegramBot[]; chats: TelegramChat[]; loading: boolean }>();
const emit = defineEmits<{ (event: "reload"): void }>();

const botFilter = ref("all");
const visibleChats = computed(() =>
  botFilter.value === "all" ? props.chats : props.chats.filter((chat) => String(chat.telegram_bot_id) === botFilter.value),
);

const isFormOpen = ref(false);
const editing = ref<TelegramChat | null>(null);
const form = reactive({ botId: "", chat: "", name: "" });
const formError = ref("");
const saving = ref(false);
const checkingId = ref<number | null>(null);
const deleting = ref<TelegramChat | null>(null);
const removing = ref(false);

const isDiscoverOpen = ref(false);
const discoverBotId = ref("");
const discovered = ref<TelegramDiscoveredChat[] | null>(null);
const discoverError = ref("");
const discovering = ref(false);
const addingId = ref<string | null>(null);

function defaultBotId(): string {
  if (botFilter.value !== "all") return botFilter.value;
  return props.bots.length === 1 ? String(props.bots[0].id) : "";
}

function openCreate() {
  editing.value = null;
  Object.assign(form, { botId: defaultBotId(), chat: "", name: "" });
  formError.value = "";
  isFormOpen.value = true;
}

function openEdit(chat: TelegramChat) {
  editing.value = chat;
  Object.assign(form, { botId: String(chat.telegram_bot_id), chat: chat.chat_id, name: chat.name });
  formError.value = "";
  isFormOpen.value = true;
}

async function save() {
  saving.value = true;
  formError.value = "";
  try {
    if (editing.value) {
      await updateTelegramChat(editing.value, { name: form.name.trim() || editing.value.name, telegram_bot_id: Number(form.botId) });
      toast.success("Grupo atualizado");
    } else {
      const result = await createTelegramChat(props.projectId, {
        telegram_bot_id: Number(form.botId),
        chat: form.chat.trim(),
        name: form.name.trim() || null,
      });
      notifyAdded(result.chat, result.message);
    }
    isFormOpen.value = false;
    emit("reload");
  } catch (error) {
    formError.value = apiErrorMessage(error, "Não foi possível salvar o grupo.");
  } finally {
    saving.value = false;
  }
}

function notifyAdded(chat: TelegramChat, message: string | null) {
  if (chat.can_post) toast.success(message || "Grupo cadastrado.");
  else toast.warning(message || "Grupo cadastrado, mas o bot ainda não pode postar nele.", { description: chat.last_error || undefined });
}

async function check(chat: TelegramChat) {
  checkingId.value = chat.id;
  try {
    const result = await checkTelegramChat(chat);
    if (result.chat.can_post) toast.success(result.message || "O bot pode postar neste grupo.");
    else toast.error("O bot não pode postar", { description: result.message || undefined });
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
    await deleteTelegramChat(deleting.value);
    toast.success("Grupo removido");
    deleting.value = null;
    emit("reload");
  } catch (error) {
    toast.error("Não foi possível remover", { description: apiErrorMessage(error, "Tente de novo.") });
  } finally {
    removing.value = false;
  }
}

function openDiscover() {
  discoverBotId.value = defaultBotId();
  discovered.value = null;
  discoverError.value = "";
  isDiscoverOpen.value = true;
  if (discoverBotId.value) discover();
}

async function discover() {
  const bot = props.bots.find((item) => String(item.id) === discoverBotId.value);
  if (!bot) return;
  discovering.value = true;
  discoverError.value = "";
  try {
    discovered.value = await discoverTelegramChats(bot);
  } catch (error) {
    discovered.value = null;
    discoverError.value = apiErrorMessage(error, "Não foi possível buscar os grupos.");
  } finally {
    discovering.value = false;
  }
}

async function addDiscovered(item: TelegramDiscoveredChat) {
  addingId.value = item.chat_id;
  try {
    const result = await createTelegramChat(props.projectId, { telegram_bot_id: Number(discoverBotId.value), chat: item.chat_id });
    item.already_added = true;
    notifyAdded(result.chat, result.message);
    emit("reload");
  } catch (error) {
    toast.error("Não foi possível adicionar", { description: apiErrorMessage(error, "Tente de novo.") });
  } finally {
    addingId.value = null;
  }
}
</script>
