import api from "./base";

export type MailSenderStatus = "pending" | "confirmed";

export interface MailSenderDns {
  domain: string | null;
  dkim_host: string | null;
  dkim_value: string | null;
  dkim_verified: boolean;
  return_path_domain: string | null;
  return_path_cname: string | null;
  return_path_verified: boolean;
}

export interface MailSender {
  from_address: string;
  from_name: string | null;
  reply_to: string | null;
  status: MailSenderStatus;
  dns: MailSenderDns | null;
  confirmed_at: string | null;
  checked_at: string | null;
  updated_at: string | null;
}

export interface MailSenderState {
  sender: MailSender | null;
  default: { from_address: string | null; from_name: string | null };
  automatic_verification: boolean;
  can_confirm_manually: boolean;
}

export interface MailSenderPayload {
  from_address: string;
  from_name?: string | null;
  reply_to?: string | null;
}

type Result = { message: string; state: MailSenderState };

const unwrap = ({ data }: { data: any }): Result => ({ message: data.message, state: data.data });

export default {
  async show(projectId: number): Promise<MailSenderState> {
    return unwrap(await api.get(`/projects/${projectId}/mail-sender`)).state;
  },

  async save(projectId: number, payload: MailSenderPayload): Promise<Result> {
    return unwrap(await api.put(`/projects/${projectId}/mail-sender`, payload));
  },

  async refresh(projectId: number): Promise<MailSenderState> {
    return unwrap(await api.post(`/projects/${projectId}/mail-sender/refresh`)).state;
  },

  async resend(projectId: number): Promise<Result> {
    return unwrap(await api.post(`/projects/${projectId}/mail-sender/resend`));
  },

  async confirm(projectId: number): Promise<Result> {
    return unwrap(await api.post(`/projects/${projectId}/mail-sender/confirm`));
  },

  async remove(projectId: number): Promise<Result> {
    return unwrap(await api.delete(`/projects/${projectId}/mail-sender`));
  },
};
