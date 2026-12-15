// Messages exchanged between the extension's scripts

// Content script → background: commit a submission to the repo
export interface UploadMessage {
  type: "upload";
  submissionId: string;
  title: string;
  lang: string;
  path: string;
  content: string;
  commitMessage: string;
}

// Content script → background: the submission couldn't be read from LeetCode,
// so there is nothing to upload, but the popup's history should show the failure
export interface UploadErrorMessage {
  type: "uploadError";
  submissionId: string;
  error: string;
}

// Popup → content script of the active tab: upload this submission now
export interface UploadSubmissionMessage {
  type: "uploadSubmission";
  submissionId: string;
}

// Result of an UploadMessage (from the background) or an UploadSubmissionMessage (from the content script)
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

function hasStrings(value: Record<string, unknown>, keys: string[]): boolean {
  return keys.every((key) => typeof value[key] === "string");
}

export function isUploadMessage(value: unknown): value is UploadMessage {
  return (
    isRecord(value) &&
    value.type === "upload" &&
    hasStrings(value, ["submissionId", "title", "lang", "path", "content", "commitMessage"])
  );
}

export function isUploadErrorMessage(value: unknown): value is UploadErrorMessage {
  return (
    isRecord(value) && value.type === "uploadError" && hasStrings(value, ["submissionId", "error"])
  );
}

export function isUploadSubmissionMessage(value: unknown): value is UploadSubmissionMessage {
  return (
    isRecord(value) && value.type === "uploadSubmission" && hasStrings(value, ["submissionId"])
  );
}

export function isAcceptedMessage(value: unknown): value is AcceptedMessage {
  return isRecord(value) && value.type === "LC_ACCEPTED" && hasStrings(value, ["submissionId"]);
}

export function isUploadResponse(value: unknown): value is UploadResponse {
  if (!isRecord(value)) return false;
  return value.ok === true
    ? typeof value.skipped === "boolean"
    : value.ok === false && typeof value.error === "string";
}

const NO_RESPONSE: UploadResponse = { ok: false, error: "No response from the extension" };

// Content script → background
export async function sendUpload(message: UploadMessage): Promise<UploadResponse> {
  const response: unknown = await browser.runtime.sendMessage(message);
  return isUploadResponse(response) ? response : NO_RESPONSE;
}

export async function sendUploadError(message: UploadErrorMessage): Promise<void> {
  await browser.runtime.sendMessage(message);
}

// Popup → content script. Throws if the tab has no live content script
// (not LeetCode, or the extension was reloaded after the tab was opened)
export async function sendUploadSubmission(
  tabId: number,
  message: UploadSubmissionMessage,
): Promise<UploadResponse> {
  const response: unknown = await browser.tabs.sendMessage(tabId, message);
  return isUploadResponse(response) ? response : NO_RESPONSE;
}
