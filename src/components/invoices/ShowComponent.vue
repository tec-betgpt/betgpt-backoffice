<template>
  <Button variant="outline" size="sm" :disabled="loading" @click="open()">
    Ver consumo
  </Button>

  <Dialog v-model:open="dialog">
    <DialogContent class="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Itens da fatura</DialogTitle>
        <DialogDescription>
          {{ invoice?.name }}
          <template v-if="invoice?.period_started_at">
            · {{ formatDate(invoice.period_started_at) }} a {{ formatDate(invoice.period_ended_at) }}
          </template>
        </DialogDescription>
      </DialogHeader>
      <InvoiceItemsTable
        v-if="invoice"
        :items="invoice.items ?? []"
        :subtotal="invoice.subtotal"
        :discount-total="invoice.discount_total"
        :total="invoice.amount"
      />
      <DialogFooter>
        <Button @click="dialog = false">Fechar</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import InvoiceItemsTable from "@/components/billing/InvoiceItemsTable.vue";
import Invoices from "@/services/invoices";
import { formatDate } from "@/lib/billing";
import type { ClientInvoice } from "@/services/billing";

const props = defineProps<{ row: ClientInvoice }>();

const dialog = ref(false);
const loading = ref(false);
const invoice = ref<ClientInvoice | null>(null);

const open = async () => {
  loading.value = true;
  try {
    invoice.value = await Invoices.show(props.row.id);
    dialog.value = true;
  } catch (e) {
    console.error(e);
  } finally {
    loading.value = false;
  }
};
</script>
