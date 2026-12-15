// Messages exchanged between the extension's scripts

// Content script → background: commit a file to the repo
export interface UploadMessage {
  type: "upload";
  path: string;
  content: string;
  commitMessage: string;
}

// Background → content script: result of an UploadMessage
export type UploadResponse =
  | { ok: true; skipped: boolean }
  | { ok: false; error: string };

// MAIN-world script (inject.content.ts) → content script, via window.postMessage
export interface AcceptedMessage {
  type: "LC_ACCEPTED";
  submissionId: string;
}

// Anything can arrive through onMessage / postMessage, so check the shape before trusting it

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function isUploadMessage(value: unknown): value is UploadMessage {
  return (
    isRecord(value) &&
    value.type === "upload" &&
    typeof value.path === "string" &&
    typeof value.content === "string" &&
    typeof value.commitMessage === "string"
  );
}

export function isAcceptedMessage(value: unknown): value is AcceptedMessage {
  return (
    isRecord(value) && value.type === "LC_ACCEPTED" && typeof value.submissionId === "string"
  );
}

export function isUploadResponse(value: unknown): value is UploadResponse {
  if (!isRecord(value)) return false;
  return value.ok === true
    ? typeof value.skipped === "boolean"
    : value.ok === false && typeof value.error === "string";
}

// Send an UploadMessage to the background and validate what comes back
export async function sendUpload(message: UploadMessage): Promise<UploadResponse> {
  const response: unknown = await browser.runtime.sendMessage(message);
  if (!isUploadResponse(response)) {
    return { ok: false, error: "No response from the extension" };
  }
  return response;
}
