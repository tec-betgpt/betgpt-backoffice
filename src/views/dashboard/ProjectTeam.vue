<template>
  <div class="space-y-6 p-10 max-[450px]:p-2 pb-16 w-full">
    <div class="grid gap-4 md:grid-cols-2 sm:grid-cols-1 mb-10">
      <div class="space-y-0.5">
        <h2 class="text-2xl font-bold tracking-tight">Equipe</h2>
        <p class="text-muted-foreground">
          Quem tem acesso a {{ projectName }} e com qual perfil.
          <router-link
            v-if="canSeeRoles"
            :to="{ name: rolesRoute }"
            class="whitespace-nowrap font-medium text-primary hover:underline"
          >
            Ver perfis
          </router-link>
        </p>
      </div>
      <div class="flex flex-col justify-end sm:flex-row gap-2 w-full">
        <Button
          v-if="projectId"
          class="bg-yellow-400 dark:text-black hover:text-white"
          :disabled="!assignableRoles.length"
          @click="openAdd"
        >
          <UserPlus />
          Adicionar pessoa
        </Button>
      </div>
    </div>

    <Card>
      <CardContent class="py-4 flex flex-col gap-4">
        <div class="w-full overflow-x-auto">
          <Table class="w-full">
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead class="min-w-[200px]">Perfil</TableHead>
                <TableHead class="text-right">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <template v-if="isLoading">
                <TableRow v-for="i in 4" :key="i">
                  <TableCell v-for="j in 4" :key="j">
                    <Skeleton class="h-4 w-full bg-gray-300 my-1" />
                  </TableCell>
                </TableRow>
              </template>

              <template v-else>
                <TableRow v-for="person in people" :key="person.id">
                  <TableCell>
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-medium">{{ fullName(person) }}</span>
                      <Badge v-if="person.is_self" variant="secondary" class="font-normal">Você</Badge>
                      <Badge v-if="person.is_owner" variant="outline" class="font-normal">Dono da conta</Badge>
                      <Badge v-if="person.via_group" variant="outline" class="font-normal text-muted-foreground">
                        Pelo grupo
                      </Badge>
                    </div>
                  </TableCell>
                  <TableCell class="text-muted-foreground">{{ person.email }}</TableCell>
                  <TableCell>
                    <Select
                      v-if="person.manageable"
                      :model-value="currentRoleId(person)"
                      :disabled="savingId === person.id"
                      @update:model-value="(value) => changeRole(person, value)"
                    >
                      <SelectTrigger class="h-8 w-full max-w-[240px]">
                        <SelectValue placeholder="Sem perfil" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem v-for="role in assignableRoles" :key="role.id" :value="String(role.id)">
                          {{ roleLabel(role) }}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <span v-else class="text-sm">
                      {{ person.roles.length ? person.roles.map(roleLabel).join(", ") : "Sem perfil" }}
                    </span>
                  </TableCell>
                  <TableCell class="text-right">
                    <Button
                      v-if="person.manageable"
                      variant="ghost"
                      size="icon"
                      title="Tirar do projeto"
                      @click="askRemove(person)"
                    >
                      <UserMinus class="size-4" />
                    </Button>
                    <span v-else class="text-xs text-muted-foreground">{{ lockedReason(person) }}</span>
                  </TableCell>
                </TableRow>

                <CustomTableEmpty
                  v-if="!people.length"
                  :colspan="4"
                  :title="projectId ? 'Ninguém na equipe ainda' : 'Equipe é por projeto'"
                  :description="
                    projectId
                      ? 'Adicione as pessoas que vão usar este projeto e escolha o perfil de cada uma.'
                      : 'Abra um projeto para ver a equipe. Em grupos, as pessoas ficam na Gestão do grupo.'
                  "
                />
              </template>
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>

    <Dialog v-model:open="addOpen">
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Adicionar pessoa</DialogTitle>
          <DialogDescription>
            Quem ainda não tem cadastro recebe a senha por e-mail. Quem já tem passa a ver {{ projectName }}.
          </DialogDescription>
        </DialogHeader>
        <form class="grid gap-4" @submit.prevent="submitAdd">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="grid gap-1.5">
              <Label for="team-first-name">Nome</Label>
              <Input id="team-first-name" v-model="form.first_name" autocomplete="off" />
            </div>
            <div class="grid gap-1.5">
              <Label for="team-last-name">Sobrenome</Label>
              <Input id="team-last-name" v-model="form.last_name" autocomplete="off" />
            </div>
          </div>
          <div class="grid gap-1.5">
            <Label for="team-email">E-mail</Label>
            <Input id="team-email" v-model="form.email" type="email" autocomplete="off" />
          </div>
          <div class="grid gap-1.5">
            <Label for="team-role">Perfil</Label>
            <Select v-model="form.role_id">
              <SelectTrigger id="team-role">
                <SelectValue placeholder="Escolha um perfil" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem v-for="role in assignableRoles" :key="role.id" :value="String(role.id)">
                  {{ roleLabel(role) }}
                </SelectItem>
              </SelectContent>
            </Select>
            <p class="text-xs text-muted-foreground">Só aparecem perfis com permissões que você também tem.</p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" @click="addOpen = false">Cancelar</Button>
            <Button type="submit" :disabled="isSaving">
              <Spinner v-if="isSaving" class="mr-2 size-4" />
              Adicionar
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>

    <AlertDialog v-model:open="removeOpen">
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Tirar {{ removing ? fullName(removing) : "" }} do projeto?</AlertDialogTitle>
          <AlertDialogDescription>
            A pessoa perde o acesso a {{ projectName }}. A conta dela e os outros projetos continuam como estão.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction class="bg-red-600 hover:bg-red-700" @click="confirmRemove">Tirar do projeto</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { useI18n } from "vue-i18n";
import { toast } from "vue-sonner";
import { UserMinus, UserPlus } from "lucide-vue-next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import CustomTableEmpty from "@/components/custom/CustomTableEmpty.vue";
import { useWorkspaceStore } from "@/stores/workspace";
import { useAuthStore } from "@/stores/auth";
import { useWorkspaceScope } from "@/composables/useWorkspaceScope";
import { useScreenContext } from "@/composables/useScreenContext";
import ProjectTeam, { type TeamPerson, type TeamRole } from "@/services/projectTeam";

const router = useRouter();
const auth = useAuthStore();
const { t } = useI18n();
const workspace = useWorkspaceStore();
const { onWorkspaceChange } = useWorkspaceScope();

const people = ref<TeamPerson[]>([]);
const assignableRoles = ref<TeamRole[]>([]);
const isLoading = ref(true);
const isSaving = ref(false);
const savingId = ref<number | null>(null);
const addOpen = ref(false);
const removeOpen = ref(false);
const removing = ref<TeamPerson | null>(null);
const form = ref({ first_name: "", last_name: "", email: "", role_id: "" });

const projectId = computed(() => (workspace.isGroupWorkspace ? null : workspace.numericProjectId));
const projectName = computed(() => workspace.activeGroupProject?.name ?? "este projeto");
const rolesRoute = computed(() => (router.hasRoute("workspace.roles") ? "workspace.roles" : "roles"));
const canSeeRoles = computed(() => {
  const user: any = auth.user;
  if (user?.access_type === "member") return true;
  return (user?.roles ?? []).some(
    (role: any) =>
      Number(role.pivot?.project_id) === projectId.value &&
      role.permissions?.some((p: any) => p.name === "access-to-roles"),
  );
});

const fullName = (person: TeamPerson) => [person.first_name, person.last_name].filter(Boolean).join(" ") || person.email;

const roleLabel = (role: TeamRole) => {
  const title = (role.title ?? "").trim();
  return title && title !== role.name ? title : t(`role-${role.name}`);
};

const currentRoleId = (person: TeamPerson) => (person.roles[0] ? String(person.roles[0].id) : undefined);

const lockedReason = (person: TeamPerson) => {
  if (person.is_self) return "É você";
  if (person.is_owner) return "Dono da conta";
  if (person.via_group) return "Altere no grupo";
  return "Sem permissão";
};

const errorMessage = (error: unknown, fallback: string) =>
  (error as any)?.response?.data?.message || fallback;

const load = async () => {
  if (!projectId.value) {
    people.value = [];
    assignableRoles.value = [];
    isLoading.value = false;
    return;
  }
  isLoading.value = true;
  try {
    const [team, roles] = await Promise.all([ProjectTeam.index(projectId.value), ProjectTeam.roles(projectId.value)]);
    people.value = team;
    assignableRoles.value = roles;
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível carregar a equipe.") });
  } finally {
    isLoading.value = false;
  }
};

const openAdd = () => {
  form.value = { first_name: "", last_name: "", email: "", role_id: "" };
  addOpen.value = true;
};

const submitAdd = async () => {
  if (!projectId.value) return;
  const { first_name, last_name, email, role_id } = form.value;
  if (!first_name.trim() || !last_name.trim() || !email.trim() || !role_id) {
    toast.error("Validação", { description: "Preencha nome, sobrenome, e-mail e perfil." });
    return;
  }
  isSaving.value = true;
  try {
    const result = await ProjectTeam.store(projectId.value, {
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      email: email.trim(),
      role_id: Number(role_id),
    });
    addOpen.value = false;
    toast("Sucesso", { description: result.message });
    await load();
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível adicionar a pessoa.") });
  } finally {
    isSaving.value = false;
  }
};

const changeRole = async (person: TeamPerson, value: unknown) => {
  if (!projectId.value || !value || String(value) === currentRoleId(person)) return;
  savingId.value = person.id;
  try {
    await ProjectTeam.update(projectId.value, person.id, Number(value));
    toast("Sucesso", { description: `Perfil de ${fullName(person)} atualizado.` });
    await load();
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível trocar o perfil.") });
  } finally {
    savingId.value = null;
  }
};

const askRemove = (person: TeamPerson) => {
  removing.value = person;
  removeOpen.value = true;
};

const confirmRemove = async () => {
  const person = removing.value;
  removeOpen.value = false;
  if (!projectId.value || !person) return;
  try {
    await ProjectTeam.destroy(projectId.value, person.id);
    toast("Sucesso", { description: `${fullName(person)} saiu do projeto.` });
    await load();
  } catch (error) {
    toast.error("Erro", { description: errorMessage(error, "Não foi possível tirar a pessoa do projeto.") });
  }
};

onMounted(load);
onWorkspaceChange(load);

useScreenContext(
  "Equipe do projeto - quem tem acesso e com qual perfil",
  () => ({ project_id: projectId.value ?? "" }),
  "/v1/projects/{project}/team",
);
</script>
