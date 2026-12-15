import type { GitHubError, GitHubFile, GitHubPutFileBody } from "@/utils/github";
import { isUploadMessage, type UploadResponse } from "@/utils/messages";
import { getSettings } from "@/utils/settings";

export default defineBackground(() => {
  browser.runtime.onMessage.addListener(
    (message: unknown, _sender, sendResponse: (response: UploadResponse) => void) => {
      if (!isUploadMessage(message)) return;

      uploadFile(message.path, message.content, message.commitMessage)
        .then(({ skipped }) => sendResponse({ ok: true, skipped }))
        .catch((error: unknown) => sendResponse({ ok: false, error: errorMessage(error) }));

      return true; // keep the channel open for the async response
    },
  );
});

async function uploadFile(
  path: string,
  content: string,
  commitMessage: string,
): Promise<{ skipped: boolean }> {
  const { token, owner, repo } = await getSettings();

  if (!token || !owner || !repo) {
    throw new Error("Extension not configured (missing token, owner or repo)");
  }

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
    return { skipped: true };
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

  return { skipped: false };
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
