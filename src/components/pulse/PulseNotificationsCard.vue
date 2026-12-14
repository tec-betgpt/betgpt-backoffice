<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between gap-4 space-y-0">
      <div class="space-y-1.5">
        <CardTitle class="text-base">Notificações do sino</CardTitle>
        <CardDescription>
          Mensagens que ficam no sino do site para os jogadores logados, com imagem e link.
        </CardDescription>
      </div>
      <Button size="sm" :disabled="!enabled" @click="dialogOpen = true">
        <Bell class="mr-2 h-4 w-4" />
        Nova notificação
      </Button>
    </CardHeader>
    <CardContent class="pt-0">
      <p v-if="!enabled" class="rounded-md bg-muted p-3 text-sm text-muted-foreground">
        O sino está desligado neste site. Ligue em Instalação › 7. Sino de notificações.
      </p>
      <div v-else-if="isLoading" class="space-y-3 py-2">
        <Skeleton v-for="i in 3" :key="i" class="h-10 w-full" />
      </div>
      <p v-else-if="!items.length" class="py-6 text-center text-sm text-muted-foreground">Nenhuma notificação enviada ainda.</p>
      <Table v-else>
        <TableHeader>
          <TableRow>
            <TableHead>Notificação</TableHead>
            <TableHead>Para quem</TableHead>
            <TableHead>Enviada</TableHead>
            <TableHead class="text-right">Jogadores</TableHead>
            <TableHead class="text-right">Leram</TableHead>
            <TableHead class="w-10" />
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="item in items" :key="item.id">
            <TableCell class="max-w-xs">
              <p class="truncate font-medium">{{ item.title }}</p>
              <p v-if="item.body" class="truncate text-xs text-muted-foreground">{{ item.body }}</p>
            </TableCell>
            <TableCell class="text-sm">{{ item.audience || "—" }}</TableCell>
            <TableCell class="text-sm">
              {{ formatDateTime(item.created_at) }}
              <p class="text-xs text-muted-foreground">
                {{ item.created_by || "—" }} · {{ isExpired(item) ? "saiu do sino" : `no sino até ${formatDateTime(item.expires_at!)}` }}
              </p>
            </TableCell>
            <TableCell class="text-right tabular-nums">{{ item.recipients }}</TableCell>
            <TableCell class="text-right tabular-nums">
              {{ item.reads }}
              <span v-if="item.recipients" class="text-xs text-muted-foreground">({{ Math.round((item.reads / item.recipients) * 100) }}%)</span>
            </TableCell>
            <TableCell>
              <Button size="icon" variant="ghost" class="h-8 w-8 text-muted-foreground" title="Tirar do sino" @click="removing = item">
                <Trash2 class="h-4 w-4" />
              </Button>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>

  <PulseNotificationDialog v-model:open="dialogOpen" :project-id="projectId" @sent="load" />

  <AlertDialog :open="Boolean(removing)" @update:open="(open) => !open && (removing = null)">
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Tirar do sino?</AlertDialogTitle>
        <AlertDialogDescription>"{{ removing?.title }}" some do sino de todos os jogadores, inclusive de quem ainda não leu.</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancelar</AlertDialogCancel>
        <AlertDialogAction class="bg-destructive text-destructive-foreground hover:bg-destructive/90" @click="remove">Tirar do sino</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { toast } from "vue-sonner";
import { Bell, Trash2 } from "lucide-vue-next";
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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import PulseNotificationDialog from "@/components/pulse/PulseNotificationDialog.vue";
import SiteTracking, { type PulseNotification } from "@/services/siteTracking";

const props = defineProps<{ projectId: number; enabled: boolean }>();

const items = ref<PulseNotification[]>([]);
const isLoading = ref(true);
const dialogOpen = ref(false);
const removing = ref<PulseNotification | null>(null);

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const isExpired = (item: PulseNotification) => !item.expires_at || new Date(item.expires_at).getTime() < Date.now();

const load = async () => {
  if (!props.enabled) return;
  isLoading.value = true;
  try {
    items.value = await SiteTracking.notifications(props.projectId);
  } catch {
    items.value = [];
  } finally {
    isLoading.value = false;
  }
};

const remove = async () => {
  const item = removing.value;
  removing.value = null;
  if (!item) return;
  try {
    await SiteTracking.deleteNotification(props.projectId, item.id);
    toast.success("Notificação tirada do sino");
    await load();
  } catch (error: any) {
    toast.error("Erro", { description: error?.response?.data?.message || "Não foi possível remover." });
  }
};

watch(() => [props.projectId, props.enabled], load);
onMounted(load);
</script>
