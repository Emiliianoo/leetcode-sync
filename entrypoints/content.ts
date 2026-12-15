import type { SubmissionDetails, SubmissionDetailsResponse } from "@/utils/leetcode";
import {
  isAcceptedMessage,
  sendUpload,
  type UploadMessage,
  type UploadResponse,
} from "@/utils/messages";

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

export default defineContentScript({
  matches: ["https://leetcode.com/*"],
  main(ctx) {
    const uploadedIds = new Set<string>(); // avoid uploading the same submission twice

    // ─── Automatic: listen for the message from inject.content.ts ───
    ctx.addEventListener(window, "message", (event: MessageEvent<unknown>) => {
      // Only accept messages from this same window, with our type
      if (event.source !== window || !isAcceptedMessage(event.data)) return;

      void uploadSubmission(event.data.submissionId);
    });

    // ─── Manual: the button, as a backup ───
    const button = document.createElement("button");
    button.textContent = "⬆️ Upload this submission";
    button.style.cssText =
      "position:fixed;bottom:20px;right:20px;z-index:99999;padding:10px;background:black;color:white;border-radius:8px";
    document.body.appendChild(button);

    // Only show it while a submission is open. LeetCode is a single-page app, so the
    // URL changes without a reload and we have to keep checking
    function updateButtonVisibility(): void {
      button.style.display = currentSubmissionId() ? "" : "none";
    }
    updateButtonVisibility();
    ctx.setInterval(updateButtonVisibility, 1000);

    button.addEventListener("click", () => {
      const submissionId = currentSubmissionId();
      if (submissionId) void uploadSubmission(submissionId);
    });

    // ─── Shared logic ───
    async function uploadSubmission(submissionId: string): Promise<void> {
      if (uploadedIds.has(submissionId)) return;
      uploadedIds.add(submissionId);

      showToast("⏳ Uploading to GitHub...");

      // On any failure, forget the id so the user can retry
      const fail = (text: string, error: unknown): void => {
        uploadedIds.delete(submissionId);
        showToast(text);
        console.error(error);
      };

      let submission: SubmissionDetails;
      try {
        submission = await fetchSubmission(submissionId);
      } catch (error) {
        return fail("❌ LeetCode error (see console)", error);
      }

      const { title, titleSlug, questionFrontendId } = submission.question;
      const number = questionFrontendId.padStart(4, "0");
      const extension = EXTENSIONS[submission.lang.name] ?? "txt";

      const message: UploadMessage = {
        type: "upload",
        path: `${number}-${titleSlug}/solution.${extension}`,
        content: submission.code,
        commitMessage: `${title} (${submission.runtimeDisplay}, ${submission.memoryDisplay})`,
      };

      let response: UploadResponse;
      try {
        response = await sendUpload(message);
      } catch (error) {
        // Happens when the extension is reloaded/updated while this tab stays open
        return fail("❌ Extension was reloaded, refresh the page", error);
      }

      if (!response.ok) {
        return fail("❌ GitHub error (see console)", response.error);
      }

      showToast(response.skipped ? `✔️ ${title} already up to date` : `✅ ${title} uploaded`);
    }
  },
});

// The submission id in the URL, e.g. /problems/two-sum/submissions/123/ or /submissions/detail/123/
function currentSubmissionId(): string | undefined {
  return location.pathname.match(/submissions\/(?:detail\/)?(\d+)/)?.[1];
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
    throw new Error(
      "LeetCode didn't return the submission: " + JSON.stringify(json.errors ?? json),
    );
  }
  return details;
}

function showToast(text: string): void {
  document.getElementById("lc-sync-toast")?.remove(); // only one at a time

  const toast = document.createElement("div");
  toast.id = "lc-sync-toast";
  toast.textContent = text;
  toast.style.cssText =
    "position:fixed;bottom:70px;right:20px;z-index:99999;padding:10px 16px;background:#222;color:#fff;border-radius:8px;font:14px sans-serif";
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 4000);
}
