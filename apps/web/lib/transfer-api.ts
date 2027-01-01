import { authenticatedFetch } from "./api";

export type CreateTransferRequest = {
  source_account_id: string; destination_account_id: string;
  file_ids: string[]; transfer_mode: "copy"; duplicate_policy: "ask";
};
export type CreateTransferResponse = {
  success: boolean; message: string; job_id: string; status: string;
  source_provider: string; destination_provider: string;
  transfer_mode: string; duplicate_policy: string;
  total_files: number; total_bytes: number;
};
export type TransferJob = {
  id: string; status: string; pause_reason: string | null;
  total_files: number; transferred_files: number; skipped_files: number;
  failed_files: number; total_bytes: number; transferred_bytes: number;
};
export type DuplicateMatch = { id: string; name: string; size: number; parent_id: string; sha1: string };
export type DuplicateItem = {
  item_id: string; file_name: string; file_size: number;
  relative_path: string | null; duplicate_matches: DuplicateMatch[];
  duplicate_detected_at: string; duplicate_decision: null;
};
export type DuplicateResponse = {
  job_id: string; status: string; pause_reason: string | null;
  duplicates: DuplicateItem[]; count: number;
};
export type Decision = "skip" | "proceed";
export type DecisionResponse = {
  success: boolean; job_id: string; item_id: string; decision: Decision;
  job_status: string; item_status: string; already_decided: boolean;
};
async function readResponse<T>(response: Response): Promise<T> {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = data?.detail;
    throw new Error(typeof detail === "string" ? detail : Array.isArray(detail)
      ? detail.map(item => item.msg).join(", ") : `Request failed (${response.status})`);
  }
  if (data === null) throw new Error("Invalid server response.");
  return data as T;
}
const path = (id: string) => `/api/transfers/${encodeURIComponent(id)}`;
export async function createTransferJob(payload: CreateTransferRequest) {
  return readResponse<CreateTransferResponse>(await authenticatedFetch("/api/transfers", {method: "POST", body: JSON.stringify(payload)}));
}
export async function getTransferJobs(signal?: AbortSignal) {
  return readResponse<{jobs: TransferJob[]; count: number}>(await authenticatedFetch("/api/transfers", {signal}));
}
export async function getTransferJob(jobId: string, signal?: AbortSignal) {
  return readResponse<TransferJob>(await authenticatedFetch(path(jobId), {signal}));
}
export async function getTransferItems(jobId: string) {
  return readResponse(await authenticatedFetch(`${path(jobId)}/items`));
}
export async function getTransferLogs(jobId: string) {
  return readResponse(await authenticatedFetch(`${path(jobId)}/logs`));
}
export async function getPendingDuplicates(jobId: string, signal?: AbortSignal) {
  return readResponse<DuplicateResponse>(await authenticatedFetch(`${path(jobId)}/duplicates`, {signal}));
}
export async function submitDuplicateDecision(jobId: string, itemId: string, decision: Decision) {
  return readResponse<DecisionResponse>(await authenticatedFetch(`${path(jobId)}/duplicates/${encodeURIComponent(itemId)}/decision`, {method: "POST", body: JSON.stringify({decision})}));
}
