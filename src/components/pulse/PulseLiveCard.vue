<template>
  <Card>
    <CardHeader class="flex flex-row items-start justify-between gap-4 space-y-0">
      <div class="space-y-1.5">
        <CardTitle class="text-base">Pop-ups enviados na hora</CardTitle>
        <CardDescription>
          Envie um pop-up para quem está no site agora (pela lista de jogadores) ou para um público alvo.
        </CardDescription>
      </div>
      <Button size="sm" @click="sendDialog?.open({ target: 'target_audience' })">
        <Send class="mr-2 h-4 w-4" />
        Enviar para um público
      </Button>
    </CardHeader>
    <CardContent class="pt-0">
      <div v-if="isLoading" class="space-y-3 py-2">
        <Skeleton v-for="i in 3" :key="i" class="h-10 w-full" />
      </div>
      <p v-else-if="!sends.length" class="py-6 text-center text-sm text-muted-foreground">
        Nenhum envio ainda. Abra "Jogadores online agora" e clique em Enviar pop-up.
      </p>
      <Table v-else>
        <TableHeader>
          <TableRow>
            <TableHead>Pop-up</TableHead>
            <TableHead>Enviado</TableHead>
            <TableHead class="text-right">Jogadores</TableHead>
            <TableHead class="text-right">Entregues</TableHead>
            <TableHead class="text-right">Viram</TableHead>
            <TableHead class="text-right">Cliques</TableHead>
            <TableHead class="text-right">Fechou</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow v-for="send in sends" :key="send.id">
            <TableCell class="font-medium">{{ send.popup || "Template excluído" }}</TableCell>
            <TableCell class="text-sm">
              {{ formatDateTime(send.created_at) }}
              <p class="text-xs text-muted-foreground">
                {{ send.created_by || "—" }} · {{ isExpired(send) ? "encerrado" : `vale até ${formatDateTime(send.expires_at)}` }}
              </p>
            </TableCell>
            <TableCell class="text-right tabular-nums">{{ send.total }}</TableCell>
            <TableCell class="text-right tabular-nums">{{ send.delivered }}</TableCell>
            <TableCell class="text-right tabular-nums">{{ send.shown }}</TableCell>
            <TableCell class="text-right tabular-nums">
              {{ send.clicked }}
              <span v-if="send.shown" class="text-xs text-muted-foreground">({{ Math.round((send.clicked / send.shown) * 100) }}%)</span>
            </TableCell>
            <TableCell class="text-right tabular-nums">{{ send.closed }}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </CardContent>
  </Card>

  <PulseSendPopupDialog ref="sendDialog" :project-id="projectId" @sent="load" />
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { Send } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import PulseSendPopupDialog from "@/components/pulse/PulseSendPopupDialog.vue";
import SiteTracking, { type PulseDelivery } from "@/services/siteTracking";

const props = defineProps<{ projectId: number }>();

const sends = ref<PulseDelivery[]>([]);
const isLoading = ref(true);
const sendDialog = ref<InstanceType<typeof PulseSendPopupDialog> | null>(null);

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const isExpired = (send: PulseDelivery) => new Date(send.expires_at).getTime() < Date.now();

const load = async () => {
  isLoading.value = true;
  try {
    sends.value = await SiteTracking.deliveries(props.projectId);
  } catch {
    sends.value = [];
  } finally {
    isLoading.value = false;
  }
};

watch(() => props.projectId, load);
onMounted(load);

defineExpose({ load });
</script>
