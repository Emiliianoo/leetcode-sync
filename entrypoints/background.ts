import { showIdleBadge, showStatusBadge } from "@/utils/badge";
import type { GitHubError, GitHubFile, GitHubPutFileBody } from "@/utils/github";
import { recordUpload, type HistoryEntry } from "@/utils/history";
import {
  isUploadErrorMessage,
  isUploadMessage,
  type UploadMessage,
  type UploadResponse,
} from "@/utils/messages";
import { enabledSetting, getSettings } from "@/utils/settings";

export default defineBackground(() => {
  // The badge isn't saved across browser restarts, so set it every time the worker starts
  void showIdleBadge();
  enabledSetting.watch(() => void showIdleBadge());

  browser.runtime.onMessage.addListener(
    (message: unknown, _sender, sendResponse: (response: UploadResponse) => void) => {
      if (isUploadErrorMessage(message)) {
        void finish({
          submissionId: message.submissionId,
          status: "error",
          time: Date.now(),
          error: message.error,
        });
        return;
      }

      if (!isUploadMessage(message)) return;

      handleUpload(message).then(sendResponse);
      return true; // keep the channel open for the async response
    },
  );
});

async function handleUpload(message: UploadMessage): Promise<UploadResponse> {
  const entry: HistoryEntry = {
    submissionId: message.submissionId,
    status: "uploading",
    time: Date.now(),
    title: message.title,
    lang: message.lang,
  };
  await recordUpload(entry);
  await showStatusBadge("uploading");

  try {
    const { skipped, fileUrl } = await uploadFile(
      message.path,
      message.content,
      message.commitMessage,
    );
    await finish({
      ...entry,
      status: skipped ? "skipped" : "uploaded",
      time: Date.now(),
      url: fileUrl,
    });
    return { ok: true, skipped };
  } catch (error) {
    const text = errorMessage(error);
    await finish({ ...entry, status: "error", time: Date.now(), error: text });
    return { ok: false, error: text };
  }
}

// Save the final state and show it on the badge
async function finish(entry: HistoryEntry): Promise<void> {
  await recordUpload(entry);
  await showStatusBadge(entry.status);
}

async function uploadFile(
  path: string,
  content: string,
  commitMessage: string,
): Promise<{ skipped: boolean; fileUrl: string }> {
  const { token, owner, repo } = await getSettings();

  if (!token || !owner || !repo) {
    throw new Error("Extension not configured (missing token, owner or repo)");
  }

  const fileUrl = `https://github.com/${owner}/${repo}/blob/HEAD/${path}`;
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
  const headers: HeadersInit = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
  };

  // 1. If the file already exists, GitHub requires its sha to overwrite it.
  //    no-store: GitHub allows caching this for 60s, and a stale sha makes the PUT fail with 409
  const getResponse = await fetch(url, { headers, cache: "no-store" });
  let sha: string | undefined;
  if (getResponse.ok) {
    const file = (await getResponse.json()) as GitHubFile;
    sha = file.sha;
  } else if (getResponse.status !== 404) {
    // 404 just means "new file"; anything else (bad token, rate limit...) is a real error
    throw await gitHubError(getResponse);
  }

  // 2. Same code already in the repo: skip, so we don't create empty commits
  if (sha && sha === (await gitBlobSha(content))) {
    return { skipped: true, fileUrl };
  }

  // 3. Create or update the file
  const body: GitHubPutFileBody = {
    message: commitMessage,
    content: toBase64(content),
    sha,
  };
  const putResponse = await fetch(url, {
    method: "PUT",
    headers,
    body: JSON.stringify(body),
  });

  if (!putResponse.ok) {
    throw await gitHubError(putResponse);
  }

  return { skipped: false, fileUrl };
}

async function gitHubError(response: Response): Promise<Error> {
  const error = (await response.json().catch(() => ({}))) as GitHubError;
  return new Error(`GitHub ${response.status}: ${error.message ?? "request failed"}`);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// Git identifies a file by sha1("blob <byte length>\0<bytes>"), the same sha GitHub returns
async function gitBlobSha(text: string): Promise<string> {
  const body = new TextEncoder().encode(text);
  const header = new TextEncoder().encode(`blob ${body.length}\0`);
  const bytes = new Uint8Array(header.length + body.length);
  bytes.set(header);
  bytes.set(body, header.length);

  const hash = await crypto.subtle.digest("SHA-1", bytes);
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

// btoa() only handles Latin-1, so encode as UTF-8 bytes first
function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}
