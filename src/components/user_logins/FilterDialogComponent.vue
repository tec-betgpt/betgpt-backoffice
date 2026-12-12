<template>
  <div>
    <Button class="bg-yellow-400 text-black" @click="modal = true">
      <ListFilter />
      Filtro
    </Button>

    <Dialog v-model:open="modal">
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>
            Filtros
          </DialogTitle>
          <DialogDescription>
            Selecione os filtros desejados
          </DialogDescription>
        </DialogHeader>
        <form @submit.prevent="applyFilters">
          <div class="grid gap-4 py-4">
            <div class="grid items-center gap-4">
              <SearchableCombobox
                :model-value="user?.id ?? null"
                :options="userOptions"
                placeholder="Selecionar usuário"
                search-placeholder="Buscar usuário..."
                no-options-text="Nenhum usuário cadastrado."
                @update:model-value="(id) => (user = users.find((row) => row.id === id) ?? null)"
              />

              <Select v-model="limit">
                <SelectTrigger>
                  <SelectValue placeholder="Limite" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem v-for="page in [15, 25, 50, 100, 500, 1000, 3000]" :key="page" :value="page">
                    {{ page }} Por página
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <DialogFooter class="pt-2">
            <Button variant="ghost" @click="modal = false">
              Cancelar
            </Button>
            <Button class="bg-yellow-300" type="submit">
              Aplicar Filtros
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </div>
</template>
<script setup lang="ts">
import { ListFilter } from "lucide-vue-next";
import { computed, onMounted, ref, defineProps } from "vue";
import Users from '@/services/users';
import SearchableCombobox from "@/components/custom/SearchableCombobox.vue";

type UserRow = { id: number; first_name: string; last_name: string };

// data
const modal = ref(false);
const users = ref<UserRow[]>([]);
const user = ref<UserRow | null>(null);
const userOptions = computed(() =>
  users.value.map((row) => ({ value: row.id, label: `${row.first_name} ${row.last_name}` }))
);
const limit = ref(6);

// hooks
onMounted(() => {
  _users();
})

const props = defineProps<{ setFilters: Function }>();

// functions
const _users = async (params = {}) => {
  try {
    users.value = await Users.list(params)
  } catch (e) {
    console.error(e)
  }
}

const applyFilters = () => {
  props.setFilters({
    user_id: user.value ? user.value.id : null,
    limit: limit.value,
  });
  modal.value = false;
};
</script>
