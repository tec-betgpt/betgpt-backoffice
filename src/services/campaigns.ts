import api from "./base.js";
import { postWithIdempotency } from "./idempotency";
import { normalizeCampaignPayload } from "./campaignPayload";
import campaignExecutionService from "@/services/campaignExecution";
import type {
  CampaignAnyEstimateResponse,
  CampaignApiResponse,
  CampaignAudiencePreviewPayload,
  CampaignAudiencePreviewResponse,
  CampaignConversions,
  CampaignSiteVisits,
  CampaignDetail,
  CampaignDispatchesResponse,
  CampaignListParams,
  CampaignListResponse,
  CampaignStorePayload,
  CampaignSummaryPeriod,
  CampaignSummaryResponse,
  CampaignUpdatePayload,
  CampaignValidationResponse,
} from "@/contracts/campaigns";
import type {
  FlowCatalogResponse,
  FlowCodeRunResult,
  FlowRecoveryReport,
  FlowScheduleReport,
  FlowRecoveryReportParams,
  FlowStatsResponse,
} from "@/contracts/campaignFlow";

function unwrapResponse<T>(response: T | CampaignApiResponse<T>): T {
  if (
    response &&
    typeof response === "object" &&
    "success" in response &&
    "data" in response &&
    response.data !== undefined
  ) {
    return response.data;
  }

  return response as T;
}

export async function listCampaigns(params: CampaignListParams = {}): Promise<CampaignListResponse> {
  const { data } = await api.get<CampaignListResponse | CampaignApiResponse<CampaignListResponse>>("/campaigns", {
    params,
  });
  return unwrapResponse(data);
}

export async function createCampaign(payload: CampaignStorePayload): Promise<CampaignDetail> {
  const data = await postWithIdempotency<CampaignDetail | CampaignApiResponse<CampaignDetail>>(
    "/campaigns",
    normalizeCampaignPayload(payload),
  );
  return unwrapResponse(data);
}

export async function getCampaign(id: number): Promise<CampaignDetail> {
  const { data } = await api.get<CampaignDetail | CampaignApiResponse<CampaignDetail>>(`/campaigns/${id}`);
  return unwrapResponse(data);
}

export async function updateCampaign(id: number, payload: CampaignUpdatePayload): Promise<void> {
  await api.put(`/campaigns/${id}`, normalizeCampaignPayload(payload));
}

export async function deleteCampaign(id: number): Promise<void> {
  await api.delete(`/campaigns/${id}`);
}

export async function validateCampaign(id: number): Promise<CampaignValidationResponse> {
  const { data } = await api.post<CampaignValidationResponse | CampaignApiResponse<CampaignValidationResponse>>(
    `/campaigns/${id}/validate-configuration`,
  );
  return unwrapResponse(data);
}

export async function estimateCampaign(id: number): Promise<CampaignAnyEstimateResponse> {
  const { data } = await api.post<CampaignAnyEstimateResponse | CampaignApiResponse<CampaignAnyEstimateResponse>>(
    `/campaigns/${id}/estimate`,
  );
  return unwrapResponse(data);
}

/**
 * A partir da Fase 3, os endpoints `/campaigns/{id}/launch|pause|resume|cancel`
 * são operacionais e devem ser acessados via módulo de domínio `campaign-execution`.
 */
export async function launchCampaign(id: number): Promise<void> {
  await campaignExecutionService.launch(id);
}

export async function pauseCampaign(id: number): Promise<CampaignDetail> {
  await campaignExecutionService.pause(id);
  return getCampaign(id);
}

export async function resumeCampaign(id: number): Promise<CampaignDetail> {
  await campaignExecutionService.resume(id);
  return getCampaign(id);
}

export async function cancelCampaign(id: number): Promise<CampaignDetail> {
  await campaignExecutionService.cancel(id);
  return getCampaign(id);
}

export async function previewCampaignAudience(
  payload: CampaignAudiencePreviewPayload,
): Promise<CampaignAudiencePreviewResponse> {
  const { data } = await api.post<CampaignAudiencePreviewResponse | CampaignApiResponse<CampaignAudiencePreviewResponse>>(
    "/campaigns/audience-preview",
    payload,
  );
  return unwrapResponse(data);
}

export async function getCampaignSummary(
  projectId: number,
  period: CampaignSummaryPeriod = "30d",
): Promise<CampaignSummaryResponse> {
  const { data } = await api.get<CampaignSummaryResponse | CampaignApiResponse<CampaignSummaryResponse>>(
    "/campaigns/summary",
    { params: { project_id: projectId, period } },
  );
  return unwrapResponse(data);
}

export async function getCampaignDispatches(id: number): Promise<CampaignDispatchesResponse> {
  const { data } = await api.get<CampaignDispatchesResponse | CampaignApiResponse<CampaignDispatchesResponse>>(
    `/campaigns/${id}/dispatches`,
  );
  return unwrapResponse(data);
}

export async function getCampaignConversions(id: number, windowHours?: number): Promise<CampaignConversions> {
  const { data } = await api.get<CampaignConversions | CampaignApiResponse<CampaignConversions>>(
    `/campaigns/${id}/conversions`,
    { params: windowHours ? { window_hours: windowHours } : {} },
  );
  return unwrapResponse(data);
}

export async function getCampaignSiteVisits(id: number): Promise<CampaignSiteVisits> {
  const { data } = await api.get<CampaignSiteVisits | CampaignApiResponse<CampaignSiteVisits>>(
    `/campaigns/${id}/site-visits`,
  );
  return unwrapResponse(data);
}

export async function getFlowCatalog(): Promise<FlowCatalogResponse> {
  const { data } = await api.get<FlowCatalogResponse | CampaignApiResponse<FlowCatalogResponse>>(
    "/campaign-flow/catalog",
  );
  return unwrapResponse(data);
}

export async function getFlowStats(campaignId: number): Promise<FlowStatsResponse> {
  const { data } = await api.get<FlowStatsResponse | CampaignApiResponse<FlowStatsResponse>>(
    `/campaigns/${campaignId}/flow/stats`,
  );
  return unwrapResponse(data);
}

export async function getFlowReport(
  campaignId: number,
  params: FlowRecoveryReportParams = {},
): Promise<FlowRecoveryReport> {
  const { data } = await api.get<FlowRecoveryReport | CampaignApiResponse<FlowRecoveryReport>>(
    `/campaigns/${campaignId}/flow/report`,
    { params },
  );
  return unwrapResponse(data);
}

export async function getFlowScheduleReport(
  campaignId: number,
  params: { start_date?: string; end_date?: string } = {},
): Promise<FlowScheduleReport> {
  const { data } = await api.get<FlowScheduleReport | CampaignApiResponse<FlowScheduleReport>>(
    `/campaigns/${campaignId}/flow/schedule-report`,
    { params },
  );
  return unwrapResponse(data);
}

/** Testa o código do nó "Código JavaScript", sem salvar nada. */
export async function runFlowCode(payload: { code: string; vars?: Record<string, string>; player?: boolean }): Promise<FlowCodeRunResult> {
  const { data } = await api.post<FlowCodeRunResult | CampaignApiResponse<FlowCodeRunResult>>("/campaign-flow/run-code", payload);
  return unwrapResponse(data);
}

export default {
  index: listCampaigns,
  listCampaigns,
  createCampaign,
  getCampaign,
  updateCampaign,
  deleteCampaign,
  validateCampaign,
  estimateCampaign,
  launchCampaign,
  pauseCampaign,
  resumeCampaign,
  cancelCampaign,
  getCampaignDispatches,
  previewCampaignAudience,
  getCampaignSummary,
  getCampaignConversions,
  getCampaignSiteVisits,
  getFlowCatalog,
  getFlowStats,
  getFlowReport,
  store: createCampaign,
  show: getCampaign,
  update: updateCampaign,
  destroy: deleteCampaign,
  validateConfiguration: validateCampaign,
  estimate: estimateCampaign,
};
