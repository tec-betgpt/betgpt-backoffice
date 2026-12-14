<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Loader2, Search, Trash2 } from "lucide-vue-next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { missions as missionsService, type MissionLead } from "@/services/gamification/missions";

const props = defineProps<{
  open: boolean;
  projectId: string;
  mission: { id: number; name: string; icon?: string | null };
}>();

const emit = defineEmits<{ "update:open": [value: boolean] }>();

const loading = ref(false);
const leads = ref<MissionLead[]>([]);
const search = ref("");
const status = ref("");
const page = ref(1);
const lastPage = ref(1);
const total = ref(0);

const STATUS_LABEL: Record<MissionLead["status"], string> = {
  in_progress: "Em andamento",
  completed: "Completada",
  claimed: "Resgatada",
};

const STATUS_CLASS: Record<MissionLead["status"], string> = {
  in_progress: "text-amber-400",
  completed: "text-emerald-400",
  claimed: "text-sky-400",
};

const title = computed(() => `${props.mission.icon ?? "🎯"} ${props.mission.name}`);

async function load() {
  if (!props.open) return;

  loading.value = true;
  try {
    const response = await missionsService.leads(props.mission.id, props.projectId, {
      page: page.value,
      search: search.value,
      status: status.value,
    });
    leads.value = response.data;
    lastPage.value = response.last_page;
    total.value = response.total;
  } catch {
    leads.value = [];
  } finally {
    loading.value = false;
  }
}

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    page.value = 1;
    search.value = "";
    status.value = "";
    void load();
  },
  { immediate: true },
);

function setStatus(value: string) {
  status.value = value;
  page.value = 1;
  void load();
}

let timer: ReturnType<typeof setTimeout> | undefined;
function onSearch(value: string) {
  search.value = value;
  page.value = 1;
  if (timer) clearTimeout(timer);
  timer = setTimeout(load, 300);
}

function changePage(delta: number) {
  const next = page.value + delta;
  if (next < 1 || next > lastPage.value) return;
  page.value = next;
  void load();
}

async function removeLead(lead: MissionLead) {
  await missionsService.removeLead(props.mission.id, lead.leadId, props.projectId);
  await load();
}
</script>

<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
      <DialogHeader>
        <DialogTitle>{{ title }}</DialogTitle>
        <DialogDescription>Leads com progresso nesta missão.</DialogDescription>
      </DialogHeader>

      <div class="space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative flex-1 min-w-52">
            <Search class="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              :model-value="search"
              placeholder="Buscar por nome, email ou telefone"
              class="pl-8"
              @update:model-value="(value) => onSearch(String(value))"
            />
          </div>
          <div class="flex gap-1">
            <Button
              v-for="tab in [
                { value: '', label: 'Todos' },
                { value: 'completed', label: 'Completaram' },
                { value: 'in_progress', label: 'Em andamento' },
              ]"
              :key="tab.value"
              size="sm"
              :variant="status === tab.value ? 'default' : 'outline'"
              @click="setStatus(tab.value)"
            >
              {{ tab.label }}
            </Button>
          </div>
        </div>

        <div class="overflow-x-auto rounded-md border border-border">
          <table class="w-full text-sm">
            <thead class="bg-muted/40 text-xs text-muted-foreground">
              <tr>
                <th class="px-3 py-2 text-left">Lead</th>
                <th class="px-3 py-2 text-left">Status</th>
                <th class="px-3 py-2 text-left">Progresso</th>
                <th class="px-3 py-2 text-left">Iniciou em</th>
                <th class="px-3 py-2 text-left">Concluída em</th>
                <th class="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              <tr v-if="loading">
                <td colspan="6" class="px-3 py-6 text-center">
                  <Loader2 class="mx-auto h-5 w-5 animate-spin text-muted-foreground" />
                </td>
              </tr>
              <tr v-else-if="!leads.length">
                <td colspan="6" class="px-3 py-6 text-center text-muted-foreground">
                  Nenhum lead encontrado.
                </td>
              </tr>
              <tr v-for="lead in leads" v-else :key="lead.leadId" class="border-t border-border">
                <td class="px-3 py-2">
                  <p class="font-medium">{{ lead.name }}</p>
                  <p class="text-xs text-muted-foreground">{{ lead.email }}</p>
                </td>
                <td class="px-3 py-2" :class="STATUS_CLASS[lead.status]">
                  {{ STATUS_LABEL[lead.status] }}
                </td>
                <td class="px-3 py-2 font-mono">{{ lead.progress }} / {{ lead.target }}</td>
                <td class="px-3 py-2 text-xs text-muted-foreground">
                  {{ lead.startedAt ? new Date(lead.startedAt).toLocaleString("pt-BR") : "—" }}
                </td>
                <td class="px-3 py-2 text-xs text-muted-foreground">
                  {{ lead.completedAt ? new Date(lead.completedAt).toLocaleString("pt-BR") : "—" }}
                </td>
                <td class="px-3 py-2 text-right">
                  <Button variant="ghost" size="icon" class="text-destructive" @click="removeLead(lead)">
                    <Trash2 class="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="flex items-center justify-between text-xs text-muted-foreground">
          <span>{{ total }} leads</span>
          <div class="flex items-center gap-2">
            <Button variant="outline" size="sm" :disabled="page <= 1" @click="changePage(-1)">
              Anterior
            </Button>
            <span>Página {{ page }} de {{ lastPage }}</span>
            <Button variant="outline" size="sm" :disabled="page >= lastPage" @click="changePage(1)">
              Próxima
            </Button>
          </div>
        </div>
      </div>
    </DialogContent>
  </Dialog>
</template>
