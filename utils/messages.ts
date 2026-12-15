// Messages exchanged between the content script and the background

export interface UploadMessage {
  type: "upload";
  path: string;
  content: string;
  commitMessage: string;
}

export type UploadResponse =
  | { ok: true; skipped: boolean }
  | { ok: false; error: string };

// Posted by the MAIN-world script (inject.content.ts) to the content script via window.postMessage
export interface AcceptedMessage {
  type: "LC_ACCEPTED";
  submissionId: string;
}
