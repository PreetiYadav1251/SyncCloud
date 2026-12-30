
import { authenticatedFetch } from "./api";

export type CreateTransferRequest = {
  source_account_id: string;
  destination_account_id: string;
  file_ids: string[];
  transfer_mode: "copy";
  duplicate_policy: "ask";
};

export type CreateTransferResponse = {
  success: boolean;
  message: string;
  job_id: string;
  status: string;
  source_provider: string;
  destination_provider: string;
  transfer_mode: string;
  duplicate_policy: string;
  total_files: number;
  total_bytes: number;
};

async function readResponse<T>(
  response: Response
): Promise<T> {
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.detail;

    throw new Error(
      typeof detail === "string"
        ? detail
        : Array.isArray(detail)
          ? detail.map((item) => item.msg).join(", ")
          : `Request failed (${response.status})`
    );
  }

  if (data === null) {
    throw new Error("Invalid server response.");
  }

  return data as T;
}

// Create a persistent transfer job
export async function createTransferJob(
  payload: CreateTransferRequest
): Promise<CreateTransferResponse> {
  const response = await authenticatedFetch(
    "/api/transfers",
    {
      method: "POST",
      body: JSON.stringify(payload),
    }
  );

  return readResponse<CreateTransferResponse>(response);
}

// Get all transfer jobs
export async function getTransferJobs() {
  const response = await authenticatedFetch(
    "/api/transfers"
  );

  return readResponse(response);
}

// Get a single transfer job
export async function getTransferJob(jobId: string) {
  const response = await authenticatedFetch(
    `/api/transfers/${encodeURIComponent(jobId)}`
  );

  return readResponse(response);
}

// Get transfer items
export async function getTransferItems(jobId: string) {
  const response = await authenticatedFetch(
    `/api/transfers/${encodeURIComponent(jobId)}/items`
  );

  return readResponse(response);
}

// Get transfer logs
export async function getTransferLogs(jobId: string) {
  const response = await authenticatedFetch(
    `/api/transfers/${encodeURIComponent(jobId)}/logs`
  );

  return readResponse(response);
}
