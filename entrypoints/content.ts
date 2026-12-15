import type { SubmissionDetails, SubmissionDetailsResponse } from "@/utils/leetcode";
import {
  isAcceptedMessage,
  isUploadSubmissionMessage,
  sendUpload,
  sendUploadError,
  type UploadMessage,
  type UploadResponse,
} from "@/utils/messages";
import { enabledSetting } from "@/utils/settings";

// LeetCode language name → file extension
const EXTENSIONS: Readonly<Record<string, string>> = {
  python3: "py",
  python: "py",
  cpp: "cpp",
  c: "c",
  java: "java",
  javascript: "js",
  typescript: "ts",
  csharp: "cs",
  golang: "go",
  rust: "rs",
  kotlin: "kt",
  swift: "swift",
  ruby: "rb",
};

// No UI on the page: results show on the toolbar badge and in the popup.
// This script stays because reading a submission from LeetCode needs the page's cookies.
export default defineContentScript({
  matches: ["https://leetcode.com/*"],
  main(ctx) {
    const autoUploadedIds = new Set<string>(); // avoid uploading the same accepted submission twice

    // ─── Automatic: the message from inject.content.ts when a submission is accepted ───
    ctx.addEventListener(window, "message", async (event: MessageEvent<unknown>) => {
      // Only accept messages from this same window, with our type
      if (event.source !== window || !isAcceptedMessage(event.data)) return;

      const { submissionId } = event.data;
      if (autoUploadedIds.has(submissionId)) return;
      if (!(await enabledSetting.getValue())) return; // paused from the popup

      autoUploadedIds.add(submissionId);
      const response = await uploadSubmission(submissionId);
      if (!response.ok) autoUploadedIds.delete(submissionId); // so it can be retried
    });

    // ─── Manual: the popup's "Upload this submission" button (works even when paused) ───
    browser.runtime.onMessage.addListener(
      (message: unknown, _sender, sendResponse: (response: UploadResponse) => void) => {
        if (!isUploadSubmissionMessage(message)) return;

        uploadSubmission(message.submissionId).then(sendResponse);
        return true; // keep the channel open for the async response
      },
    );
  },
});

// Read the submission from LeetCode and hand it to the background, which commits it
// and records the result in the history
async function uploadSubmission(submissionId: string): Promise<UploadResponse> {
  let submission: SubmissionDetails;
  try {
    submission = await fetchSubmission(submissionId);
  } catch (error) {
    console.error(error);
    const text = `LeetCode error: ${error instanceof Error ? error.message : String(error)}`;
    await sendUploadError({ type: "uploadError", submissionId, error: text }).catch(() => {});
    return { ok: false, error: text };
  }

  const { title, titleSlug, questionFrontendId } = submission.question;
  const number = questionFrontendId.padStart(4, "0");
  const extension = EXTENSIONS[submission.lang.name] ?? "txt";

  const message: UploadMessage = {
    type: "upload",
    submissionId,
    title,
    lang: submission.lang.name,
    path: `${number}-${titleSlug}/solution.${extension}`,
    content: submission.code,
    commitMessage: `${title} (${submission.runtimeDisplay}, ${submission.memoryDisplay})`,
  };

  try {
    return await sendUpload(message);
  } catch (error) {
    // Happens when the extension is reloaded/updated while this tab stays open
    console.error(error);
    return { ok: false, error: "Extension was reloaded, refresh the page" };
  }
}

async function fetchSubmission(submissionId: string): Promise<SubmissionDetails> {
  const csrfToken = document.cookie.match(/csrftoken=([^;]+)/)?.[1] ?? "";

  const response = await fetch("https://leetcode.com/graphql", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-csrftoken": csrfToken,
    },
    body: JSON.stringify({
      query: `
        query submissionDetails($submissionId: Int!) {
          submissionDetails(submissionId: $submissionId) {
            code
            runtimeDisplay
            memoryDisplay
            lang { name }
            question { questionFrontendId title titleSlug }
          }
        }
      `,
      variables: { submissionId: Number(submissionId) },
    }),
  });

  const json = (await response.json()) as SubmissionDetailsResponse;
  const details = json.data?.submissionDetails;
  if (!details) {
    throw new Error("LeetCode didn't return the submission: " + JSON.stringify(json.errors ?? json));
  }
  return details;
}
