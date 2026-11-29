<template>
  <div class="flex min-h-[60vh] items-center justify-center px-4 py-10">
    <div class="flex max-w-md flex-col items-center gap-3 text-center">
      <span class="flex size-12 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
        <Lock class="size-6" />
      </span>
      <h2 class="text-xl font-semibold tracking-tight">Conta suspensa</h2>
      <p class="text-sm text-muted-foreground">Esta conta está suspensa por falta de pagamento.</p>
      <template v-if="canSeeInvoices">
        <Button as-child class="mt-1">
          <router-link :to="{ name: 'invoices.index' }">
            <ReceiptText />
            Ver faturas
          </router-link>
        </Button>
        <InvoiceDueNoticeComponent class="mt-4 w-full text-left" @released="suspension.clear()" />
      </template>
      <p v-else class="text-xs text-muted-foreground">
        Fale com o proprietário, o administrador ou o financeiro da conta para regularizar.
      </p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Lock, ReceiptText } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import InvoiceDueNoticeComponent from "@/components/invoices/InvoiceDueNoticeComponent.vue";
import { useBillingSuspensionStore } from "@/stores/billingSuspension";
import { useNavAccess } from "@/navigation/access";
import { INVOICES_PERMISSION } from "@/navigation/registry";

const suspension = useBillingSuspensionStore();
const { hasPermission } = useNavAccess();
const canSeeInvoices = computed(() => hasPermission([INVOICES_PERMISSION]));
</script>
