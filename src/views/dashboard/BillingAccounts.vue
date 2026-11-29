<template>
  <div class="w-full space-y-6 p-10 pb-16 max-[450px]:p-2">
    <div class="space-y-0.5">
      <h2 class="text-2xl font-bold tracking-tight">Contas e cobrança</h2>
      <p class="text-muted-foreground">
        Contrato, situação e faturas de cada conta. A conta é o dono dos projetos e é quem paga.
      </p>
    </div>

    <Card>
      <CardContent class="flex flex-col gap-4 py-4">
        <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
          <Input v-model="search" class="sm:max-w-xs" placeholder="Buscar por nome, e-mail ou projeto..." />
          <Select v-model="status">
            <SelectTrigger class="sm:w-[200px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem :value="ALL">Todas as situações</SelectItem>
              <SelectItem v-for="option in ACCOUNT_STATUS_OPTIONS" :key="option.value" :value="option.value">
                {{ option.label }}
              </SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" class="sm:ml-auto" title="Atualizar" :disabled="isLoading" @click="fetchAccounts()">
            <RefreshCw class="size-4" :class="isLoading && 'animate-spin'" />
          </Button>
        </div>

        <div class="w-full overflow-x-auto">
          <Table class="w-full">
            <TableHeader>
              <TableRow>
                <TableHead class="min-w-[220px]">Conta</TableHead>
                <TableHead class="min-w-[160px]">Contrato</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead class="text-right">Em aberto</TableHead>
                <TableHead class="text-right">Vencido</TableHead>
                <TableHead class="whitespace-nowrap">Próximo vencimento</TableHead>
                <TableHead class="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="isLoading && !accounts.length">
                <TableRow v-for="i in 5" :key="i">
                  <TableCell v-for="j in 7" :key="j">
                    <Skeleton class="my-1 h-4 w-full bg-gray-300" />
                  </TableCell>
                </TableRow>
              </template>

              <template v-else>
                <TableRow v-for="account in accounts" :key="account.id">
                  <TableCell>
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-medium">{{ account.name }}</span>
                      <Badge v-if="account.is_member" variant="secondary" class="font-normal">Elevate</Badge>
                    </div>
                    <div class="text-xs text-muted-foreground">{{ account.email }}</div>
                    <div v-if="account.projects.length" class="mt-1 flex flex-wrap gap-1">
                      <Badge
                        v-for="project in account.projects.slice(0, 3)"
                        :key="project.id"
                        variant="outline"
                        class="px-1.5 py-0 text-[11px] font-normal"
                      >
                        {{ project.name }}
                      </Badge>
                      <Badge v-if="account.projects.length > 3" variant="outline" class="px-1.5 py-0 text-[11px] font-normal text-muted-foreground">
                        +{{ account.projects.length - 3 }}
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <template v-if="contractSummary(account.contract)">
                      <div class="whitespace-nowrap tabular-nums">
                        {{ contractSummary(account.contract)!.fee }}
                        <span v-if="contractSummary(account.contract)!.usage" class="text-muted-foreground">+ consumo</span>
                      </div>
                      <div v-if="contractSummary(account.contract)!.plan" class="text-xs text-muted-foreground">
                        {{ contractSummary(account.contract)!.plan }}
                      </div>
                    </template>
                    <span v-else class="text-muted-foreground">—</span>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      class="whitespace-nowrap"
                      :class="BILLING_TONE_CLASSES[accountStatusInfo(account).tone]"
                      :title="account.contract?.suspension_reason ?? undefined"
                    >
                      {{ accountStatusInfo(account).label }}
                    </Badge>
                  </TableCell>
                  <TableCell class="whitespace-nowrap text-right tabular-nums">{{ formatMoney(account.open_amount) }}</TableCell>
                  <TableCell
                    class="whitespace-nowrap text-right tabular-nums"
                    :class="Number(account.overdue_amount) > 0 && 'font-medium text-red-600 dark:text-red-400'"
                  >
                    {{ formatMoney(account.overdue_amount) }}
                  </TableCell>
                  <TableCell class="whitespace-nowrap">{{ formatDate(account.next_due_at) }}</TableCell>
                  <TableCell class="text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger as-child>
                        <Button variant="ghost" size="icon" :disabled="busyId === account.id">
                          <Spinner v-if="busyId === account.id" class="size-4" />
                          <MoreHorizontal v-else class="size-4" />
                          <span class="sr-only">Ações</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem @click="openContract(account)">
                          <FileSignature class="mr-2 size-4" />
                          Contrato
                        </DropdownMenuItem>
                        <DropdownMenuItem @click="viewInvoices(account)">
                          <ReceiptText class="mr-2 size-4" />
                          Ver faturas
                        </DropdownMenuItem>
                        <DropdownMenuItem :disabled="!account.contract" @click="generate(account)">
                          <FilePlus2 class="mr-2 size-4" />
                          Gerar faturas pendentes
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem v-if="account.status === 'suspended'" @click="askReactivate(account)">
                          <LockOpen class="mr-2 size-4" />
                          Reativar
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          v-else
                          class="text-red-600 focus:text-red-600"
                          :disabled="!account.contract"
                          @click="askSuspend(account)"
                        >
                          <Lock class="mr-2 size-4" />
                          Suspender
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>

                <CustomTableEmpty
                  v-if="!accounts.length"
                  :colspan="7"
                  title="Nenhuma conta encontrada"
                  :description="search || status !== ALL ? 'Tente outra busca ou situação.' : undefined"
                />
              </template>
            </TableBody>
          </Table>
        </div>

        <CustomPagination
          :select-page="fetchAccounts"
          :pages="pages"
          :per_pages="perPage"
          @update:perPages="(value) => (perPage = Number(value))"
        />
      </CardContent>
    </Card>

    <ContractDialog v-model:open="contractOpen" :account="selected" :plans="plans" @saved="onSaved" />

    <AlertDialog v-model:open="suspendOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Suspender {{ selected?.name }}?</AlertDialogTitle>
          <AlertDialogDescription>
            Os usuários cliente perdem o acesso aos workspaces dos projetos da conta até a reativação. Faturas e PIX
            continuam liberados.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div class="grid gap-1.5">
          <Label for="suspend-reason">Motivo <span class="font-normal text-muted-foreground">(opcional)</span></Label>
          <Textarea id="suspend-reason" v-model="suspendReason" rows="2" />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button class="bg-red-600 hover:bg-red-700" :disabled="isActing" @click="confirmSuspend">
            <Spinner v-if="isActing" class="size-4" />
            Suspender
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    <AlertDialog v-model:open="reactivateOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Reativar {{ selected?.name }}?</AlertDialogTitle>
          <AlertDialogDescription>A equipe da conta volta a acessar os workspaces normalmente.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <Button :disabled="isActing" @click="confirmReactivate">
            <Spinner v-if="isActing" class="size-4" />
            Reativar
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { watchDebounced } from "@vueuse/core";
import { toast } from "vue-sonner";
import {
  FilePlus2,
  FileSignature,
  Lock,
  LockOpen,
  MoreHorizontal,
  ReceiptText,
  RefreshCw,
} from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import CustomPagination from "@/components/custom/CustomPagination.vue";
import ContractDialog from "@/components/billing/ContractDialog.vue";
import { useScreenContext } from "@/composables/useScreenContext";
import {
  ACCOUNT_STATUS_OPTIONS,
  BILLING_TONE_CLASSES,
  accountStatusInfo,
  contractSummary,
  formatDate,
  formatMoney,
} from "@/lib/billing";
import Billing, { type AccountStatus, type BillingAccount, type BillingPlan } from "@/services/billing";

const ALL = "all";

const router = useRouter();

const accounts = ref<BillingAccount[]>([]);
const plans = ref<BillingPlan[]>([]);
const isLoading = ref(true);
const search = ref("");
const status = ref<string>(ALL);
const perPage = ref(20);
const pages = ref({ current: 1, last: 0, total: 0 });

const selected = ref<BillingAccount | null>(null);
const busyId = ref<number | null>(null);
const contractOpen = ref(false);
const suspendOpen = ref(false);
const reactivateOpen = ref(false);
const suspendReason = ref("");
const isActing = ref(false);

const fetchAccounts = async (page = pages.value.current) => {
  isLoading.value = true;
  try {
    const result = await Billing.accounts({
      search: search.value.trim() || undefined,
      status: status.value === ALL ? undefined : (status.value as AccountStatus),
      page,
      per_page: perPage.value,
    });
    accounts.value = result.data;
    pages.value = { current: result.meta.current_page, last: result.meta.last_page, total: result.meta.total };
  } catch (error) {
    console.error(error);
  } finally {
    isLoading.value = false;
  }
};

const fetchPlans = async () => {
  try {
    plans.value = await Billing.plans();
  } catch (error) {
    console.error(error);
  }
};

const replaceAccount = (account: BillingAccount) => {
  const index = accounts.value.findIndex((item) => item.id === account.id);
  if (index >= 0) accounts.value[index] = account;
};

const openContract = (account: BillingAccount) => {
  selected.value = account;
  contractOpen.value = true;
};

const onSaved = (account: BillingAccount) => {
  if (account) replaceAccount(account);
  else fetchAccounts();
};

const viewInvoices = (account: BillingAccount) => {
  router.push({ name: "billing.invoices", query: { user_id: String(account.id) } });
};

const generate = async (account: BillingAccount) => {
  busyId.value = account.id;
  try {
    const result = await Billing.generate(account.id);
    toast("Faturas", { description: result.message });
    if (result.created > 0) await fetchAccounts();
  } catch (error) {
    console.error(error);
  } finally {
    busyId.value = null;
  }
};

const askSuspend = (account: BillingAccount) => {
  selected.value = account;
  suspendReason.value = "";
  suspendOpen.value = true;
};

const askReactivate = (account: BillingAccount) => {
  selected.value = account;
  reactivateOpen.value = true;
};

const confirmSuspend = async () => {
  const account = selected.value;
  if (!account) return;
  isActing.value = true;
  try {
    const result = await Billing.suspend(account.id, suspendReason.value.trim() || undefined);
    replaceAccount(result.account);
    suspendOpen.value = false;
    toast("Sucesso", { description: result.message || `${account.name} foi suspensa.` });
  } catch (error) {
    console.error(error);
  } finally {
    isActing.value = false;
  }
};

const confirmReactivate = async () => {
  const account = selected.value;
  if (!account) return;
  isActing.value = true;
  try {
    const result = await Billing.reactivate(account.id);
    replaceAccount(result.account);
    reactivateOpen.value = false;
    toast("Sucesso", { description: result.message || `${account.name} foi reativada.` });
  } catch (error) {
    console.error(error);
  } finally {
    isActing.value = false;
  }
};

watchDebounced(search, () => fetchAccounts(1), { debounce: 400 });
watch([status, perPage], () => fetchAccounts(1));

onMounted(() => {
  fetchAccounts(1);
  fetchPlans();
});

useScreenContext(
  "Contas e cobrança - contrato, situação e faturas de cada conta",
  () => ({ page: pages.value.current, search: search.value, status: status.value }),
  "/v1/admin/billing/accounts",
);
</script>
