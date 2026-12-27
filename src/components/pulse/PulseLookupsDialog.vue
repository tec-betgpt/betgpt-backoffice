<template>
  <Dialog :open="open" @update:open="emit('update:open', $event)">
    <DialogContent class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
      <DialogHeader>
        <DialogTitle>Consultas à API do site</DialogTitle>
        <DialogDescription>
          O Pulse lê uma resposta que o site já recebe da própria API (ex.: a
          lista de contas do usuário) e guarda um mapa id → valor. Nas regras do
          WebSocket ou do dataLayer, o evento ganha esse valor e pode ser
          ignorado por ele. Para achar a resposta: abra o site logado, F12 ›
          Rede › Fetch/XHR.
        </DialogDescription>
      </DialogHeader>

      <div class="space-y-4">
        <div
          v-for="(lookup, index) in form"
          :key="index"
          class="space-y-3 rounded-lg border p-4"
        >
          <div class="flex items-center justify-between gap-2">
            <p class="text-sm font-medium">Consulta {{ index + 1 }}</p>
            <Button
              size="sm"
              variant="ghost"
              class="text-destructive"
              @click="form.splice(index, 1)"
              >Remover</Button
            >
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-1.5">
              <Label>Nome *</Label>
              <Input
                v-model="lookup.name"
                class="font-mono"
                placeholder="tipo_conta"
                maxlength="40"
              />
              <p class="text-xs text-muted-foreground">
                Vira o nome do campo no evento.
              </p>
            </div>
            <div class="space-y-1.5">
              <Label>Trecho da URL da resposta *</Label>
              <Input
                v-model="lookup.url"
                class="font-mono"
                placeholder="/traderoom/bootstrap"
                maxlength="255"
              />
            </div>
            <div class="space-y-1.5">
              <Label>Onde está a lista</Label>
              <Input
                v-model="lookup.list_path"
                class="font-mono"
                placeholder="data.trading_accounts"
                maxlength="100"
              />
              <p class="text-xs text-muted-foreground">
                Vazio quando a resposta já é a lista.
              </p>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div class="space-y-1.5">
                <Label>Campo do id *</Label>
                <Input
                  v-model="lookup.key"
                  class="font-mono"
                  placeholder="id"
                  maxlength="100"
                />
              </div>
              <div class="space-y-1.5">
                <Label>Campo do valor *</Label>
                <Input
                  v-model="lookup.value"
                  class="font-mono"
                  placeholder="type"
                  maxlength="100"
                />
              </div>
            </div>
          </div>
          <label class="flex items-start gap-2 text-sm">
            <Checkbox v-model:checked="lookup.refetch" class="mt-0.5" />
            <span>
              Repetir a chamada com o token do login
              <span class="block text-xs text-muted-foreground">
                Para quando o site faz a chamada antes do Pulse carregar. Usa o
                token lido em "Jogador logado" e só fala com a API do próprio
                site.
              </span>
            </span>
          </label>
        </div>

        <Button
          size="sm"
          variant="outline"
          :disabled="form.length >= 5"
          @click="form.push(blank())"
          >Adicionar consulta</Button
        >

        <div class="rounded-md bg-muted p-3 text-xs text-muted-foreground">
          Exemplo de corretora: a lista
          <code class="font-mono text-foreground">data.trading_accounts</code>
          tem <code class="font-mono text-foreground">id</code> e
          <code class="font-mono text-foreground">type</code> (demo, bonus,
          real). Na regra de "apostou", consulte
          <code class="font-mono text-foreground">tipo_conta</code> pelo
          <code class="font-mono text-foreground">payload.account_id</code> e
          ignore <code class="font-mono text-foreground">demo</code>.
        </div>
      </div>

      <DialogFooter class="gap-2">
        <Button
          v-if="hasSaved"
          variant="ghost"
          class="mr-auto"
          :disabled="busy"
          @click="emit('save', null)"
          >Remover tudo</Button
        >
        <Button variant="outline" @click="emit('update:open', false)"
          >Cancelar</Button
        >
        <Button :disabled="busy || !valid" @click="emit('save', payload())">
          <Spinner v-if="busy" class="mr-2 size-4" />
          Salvar
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import type { SiteLookupConfig } from "@/services/siteTracking";

const props = defineProps<{
  open: boolean;
  config: SiteLookupConfig | null | undefined;
  busy: boolean;
}>();
const emit = defineEmits<{
  "update:open": [value: boolean];
  save: [config: SiteLookupConfig | null];
}>();

type LookupForm = {
  name: string;
  url: string;
  list_path: string;
  key: string;
  value: string;
  refetch: boolean;
};

const blank = (): LookupForm => ({
  name: "",
  url: "",
  list_path: "",
  key: "",
  value: "",
  refetch: false,
});

const form = ref<LookupForm[]>([]);
const hasSaved = computed(() => Boolean(props.config?.lookups?.length));

watch(
  () => props.open,
  (open) => {
    if (!open) return;
    form.value = (props.config?.lookups ?? []).map((lookup) => ({
      name: lookup.name,
      url: lookup.url,
      list_path: lookup.list_path ?? "",
      key: lookup.key,
      value: lookup.value,
      refetch: Boolean(lookup.refetch),
    }));
  },
  { immediate: true },
);

const valid = computed(() => {
  const names = form.value.map((lookup) => lookup.name.trim());
  return (
    new Set(names).size === names.length &&
    form.value.every(
      (lookup) =>
        /^[a-z][a-z0-9_]{0,39}$/.test(lookup.name.trim()) &&
        lookup.url.trim() &&
        lookup.key.trim() &&
        lookup.value.trim(),
    )
  );
});

const payload = (): SiteLookupConfig | null => {
  if (!form.value.length) return null;
  return {
    lookups: form.value.map((lookup) => ({
      name: lookup.name.trim(),
      url: lookup.url.trim(),
      list_path: lookup.list_path.trim() || null,
      key: lookup.key.trim(),
      value: lookup.value.trim(),
      refetch: lookup.refetch,
    })),
  };
};
</script>
