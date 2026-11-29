<template>
  <div class="flex min-h-[60vh] items-center justify-center px-4 py-10">
    <div class="flex max-w-md flex-col items-center gap-3 text-center">
      <span class="flex size-12 items-center justify-center rounded-full bg-red-500/10 text-red-600 dark:text-red-400">
        <Lock class="size-6" />
      </span>
      <h2 class="text-xl font-semibold tracking-tight">Conta suspensa</h2>
      <p class="text-sm text-muted-foreground">Esta conta está suspensa por falta de pagamento.</p>
      <Button as-child class="mt-1">
        <router-link :to="{ name: 'invoices.index' }">
          <ReceiptText />
          Ver faturas
        </router-link>
      </Button>
      <p class="text-xs text-muted-foreground">Se não é você quem paga, fale com o dono da conta.</p>
      <InvoiceDueNoticeComponent class="mt-4 w-full text-left" @released="suspension.clear()" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Lock, ReceiptText } from "lucide-vue-next";
import { Button } from "@/components/ui/button";
import InvoiceDueNoticeComponent from "@/components/invoices/InvoiceDueNoticeComponent.vue";
import { useBillingSuspensionStore } from "@/stores/billingSuspension";

const suspension = useBillingSuspensionStore();
</script>
