<template>
  <Table>
    <TableHeader>
      <TableRow>
        <TableHead>Descrição</TableHead>
        <TableHead class="text-right">Valor</TableHead>
        <TableHead v-if="removable" class="w-10" />
      </TableRow>
    </TableHeader>
    <TableBody>
      <TableRow v-for="(item, index) in items" :key="item.id ?? index">
        <TableCell>
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-medium">{{ item.description }}</span>
            <Badge v-if="item.manual" variant="outline" class="font-normal text-muted-foreground">Manual</Badge>
          </div>
          <div class="text-xs text-muted-foreground">
            {{ ITEM_KIND_LABELS[item.kind] ?? item.kind }}
            <template v-if="itemDetail(item)"> · {{ itemDetail(item) }}</template>
            <template v-if="item.created_by_name"> · por {{ item.created_by_name }}</template>
          </div>
        </TableCell>
        <TableCell class="whitespace-nowrap text-right tabular-nums" :class="Number(item.amount) < 0 && 'text-emerald-600 dark:text-emerald-400'">
          {{ formatMoney(item.amount) }}
        </TableCell>
        <TableCell v-if="removable" class="text-right">
          <Button
            v-if="item.manual && item.id"
            variant="ghost"
            size="icon"
            class="size-8"
            title="Remover item"
            :disabled="removingId === item.id"
            @click="emit('remove', item)"
          >
            <Spinner v-if="removingId === item.id" class="size-4" />
            <Trash2 v-else class="size-4" />
          </Button>
        </TableCell>
      </TableRow>

      <CustomTableEmpty v-if="!items.length" :colspan="removable ? 3 : 2" title="Nenhum item" />

      <template v-if="items.length">
        <TableRow v-if="subtotal !== null && subtotal !== undefined" class="hover:bg-transparent">
          <TableCell class="text-right text-muted-foreground">Subtotal</TableCell>
          <TableCell class="text-right tabular-nums">{{ formatMoney(subtotal) }}</TableCell>
          <TableCell v-if="removable" />
        </TableRow>
        <TableRow v-if="Number(discountTotal) > 0" class="hover:bg-transparent">
          <TableCell class="text-right text-muted-foreground">Descontos</TableCell>
          <TableCell class="text-right tabular-nums text-emerald-600 dark:text-emerald-400">
            − {{ formatMoney(discountTotal) }}
          </TableCell>
          <TableCell v-if="removable" />
        </TableRow>
        <TableRow class="hover:bg-transparent">
          <TableCell class="text-right font-semibold">Total</TableCell>
          <TableCell class="text-right text-base font-semibold tabular-nums">{{ formatMoney(total) }}</TableCell>
          <TableCell v-if="removable" />
        </TableRow>
      </template>
    </TableBody>
  </Table>
</template>

<script setup lang="ts">
import { Trash2 } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import { ITEM_KIND_LABELS, formatMoney, itemDetail } from "@/lib/billing";
import type { InvoiceItem } from "@/services/billing";

withDefaults(
  defineProps<{
    items: InvoiceItem[];
    total: number;
    subtotal?: number | null;
    discountTotal?: number | null;
    removable?: boolean;
    removingId?: number | null;
  }>(),
  { subtotal: null, discountTotal: null, removable: false, removingId: null },
);

const emit = defineEmits<{ remove: [item: InvoiceItem] }>();
</script>
