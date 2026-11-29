import api from "./base";

export interface TeamRole {
  id: number;
  name: string;
  title: string | null;
  scope_default: boolean;
}

export interface TeamPerson {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  status: string;
  roles: TeamRole[];
  is_owner: boolean;
  is_self: boolean;
  via_group: boolean;
  manageable: boolean;
}

export interface NewTeamPerson {
  first_name: string;
  last_name: string;
  email: string;
  role_id: number;
}

export default {
  async index(projectId: number): Promise<TeamPerson[]> {
    const { data } = await api.get(`/projects/${projectId}/team`);
    return data.data ?? [];
  },

  async roles(projectId: number): Promise<TeamRole[]> {
    const { data } = await api.get(`/projects/${projectId}/team/roles`);
    return data.data ?? [];
  },

  async store(projectId: number, person: NewTeamPerson): Promise<{ message: string; created: boolean }> {
    const { data } = await api.post(`/projects/${projectId}/team`, person);
    return { message: data.message, created: Boolean(data.data?.created) };
  },

  async update(projectId: number, userId: number, roleId: number): Promise<void> {
    await api.patch(`/projects/${projectId}/team/${userId}`, { role_id: roleId });
  },

  async destroy(projectId: number, userId: number): Promise<void> {
    await api.delete(`/projects/${projectId}/team/${userId}`);
  },
};
