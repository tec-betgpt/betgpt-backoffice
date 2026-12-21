import api from "./base";

export interface RegistrationFields {
  cnpj: string | null;
  company_name: string | null;
  trade_name: string | null;
  email: string | null;
  phone: string | null;
  responsible: string | null;
  zip_code: string | null;
  street: string | null;
  number: string | null;
  complement: string | null;
  district: string | null;
  city: string | null;
  state: string | null;
  legal_name: string | null;
  legal_cpf: string | null;
  legal_rg: string | null;
  legal_email: string | null;
  legal_phone: string | null;
}

export interface OnboardingState {
  required: boolean;
  step?: "payment" | "registration" | null;
  require_payment?: boolean;
  require_registration?: boolean;
  project?: { id: number; name: string; slug: string };
  user?: { name: string; email: string };
  payment?: {
    plan_name: string | null;
    setup_fee: number;
    recurring_fee: number;
    cycle_days: number;
    first_renewal_on: string;
    paid: boolean;
    paid_at: string | null;
    invoice_id: number | null;
    invoice_state: string | null;
  } | null;
  registration?: { completed: boolean; draft: Partial<RegistrationFields> | null; declaration?: string } | null;
}

export interface PixCharge {
  qr_code_image: string;
  copy_paste: string;
  expires_at: string | null;
}

export default {
  async state(): Promise<OnboardingState> {
    const { data } = await api.get("/onboarding", { silent: true });
    return data;
  },

  async pix(): Promise<PixCharge> {
    const { data } = await api.get("/onboarding/payment/pix", { silent: true });
    return data;
  },

  async card(): Promise<string> {
    const { data } = await api.post("/onboarding/payment/card", null, { silent: true });
    return data.url;
  },

  async saveDraft(fields: Partial<RegistrationFields>): Promise<void> {
    await api.put("/onboarding/registration", fields, { silent: true });
  },

  async submit(fields: Partial<RegistrationFields>, declarationAccepted: boolean): Promise<OnboardingState> {
    const { data } = await api.post(
      "/onboarding/registration",
      { ...fields, declaration_accepted: declarationAccepted },
      { silent: true },
    );
    return data;
  },
};

export type OnboardingEventKind =
  | "requested"
  | "discarded"
  | "viewed"
  | "pix_generated"
  | "card_opened"
  | "paid"
  | "draft_saved"
  | "submitted"
  | "released"
  | "edited"
  | "reopened";

export interface OnboardingEvent {
  id: number;
  event: OnboardingEventKind | string;
  at: string;
  user: { id: number; name: string; email: string; is_member: boolean } | null;
  ip: string | null;
  country: string | null;
  user_agent: string | null;
  details: Record<string, any>;
}

export interface ProjectRegistrationView {
  onboarding: {
    require_payment: boolean;
    require_registration: boolean;
    paid_at: string | null;
    registered_at: string | null;
    completed_at: string | null;
    step: "payment" | "registration" | null;
    user: { id: number; name: string; email: string };
    requested_by: string | null;
    requested_at: string | null;
  } | null;
  registration: (RegistrationFields & { completed_at: string; filled_by: string | null }) | null;
  events?: OnboardingEvent[];
  billing: {
    plan_name: string | null;
    billing_cycle: string;
    setup_fee: number;
    recurring_fee: number;
    cycle_anchor_on: string | null;
    next_renewal_on: string | null;
    saved_card: { brand: string | null; last4: string | null; saved_at: string | null } | null;
    setup_invoice: { id: number; amount: number; state: string; paid_at: string | null; payment_method: string | null } | null;
  } | null;
}

export const ProjectRegistrations = {
  async show(projectId: number): Promise<ProjectRegistrationView> {
    const { data } = await api.get(`/projects/${projectId}/registration`, { silent: true });
    return data.data;
  },

  async update(projectId: number, fields: Partial<RegistrationFields>): Promise<ProjectRegistrationView> {
    const { data } = await api.put(`/projects/${projectId}/registration`, fields, { silent: true });
    return data.data;
  },

  async reopen(projectId: number): Promise<ProjectRegistrationView> {
    const { data } = await api.post(`/projects/${projectId}/registration/reopen`);
    return data.data;
  },
};
