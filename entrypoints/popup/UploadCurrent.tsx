import { useState } from "react";
import { sendUploadSubmission, type UploadResponse } from "@/utils/messages";
import type { ActiveTab } from "./hooks";

type State =
  | { kind: "idle" }
  | { kind: "uploading" }
  | { kind: "done"; response: UploadResponse }
  | { kind: "unreachable" }; // no live content script in the tab

// Replaces the floating button that used to be on LeetCode's page
export function UploadCurrent({ tab }: { tab: ActiveTab | null | undefined }) {
  const [state, setState] = useState<State>({ kind: "idle" });

  if (!tab?.onLeetCode) {
    return <p className="muted">Open a submission on leetcode.com to upload it by hand.</p>;
  }

  const { id, submissionId } = tab;
  if (!submissionId) {
    return <p className="muted">Open one of your submissions to upload it by hand.</p>;
  }

  async function upload(tabId: number, submission: string) {
    setState({ kind: "uploading" });
    try {
      const response = await sendUploadSubmission(tabId, {
        type: "uploadSubmission",
        submissionId: submission,
      });
      setState({ kind: "done", response });
    } catch {
      // The content script isn't there: the tab was opened before the extension was (re)loaded
      setState({ kind: "unreachable" });
    }
  }

  return (
    <div className="upload-current">
      <button
        className="primary"
        disabled={state.kind === "uploading"}
        onClick={() => void upload(id, submissionId)}
      >
        {state.kind === "uploading" ? "Uploading…" : "⬆️ Upload this submission"}
      </button>
      <UploadResult state={state} />
    </div>
  );
}

function UploadResult({ state }: { state: State }) {
  switch (state.kind) {
    case "idle":
    case "uploading":
      return null;
    case "unreachable":
      return <p className="error">Refresh the LeetCode tab and try again.</p>;
    case "done":
      if (!state.response.ok) return <p className="error">{state.response.error}</p>;
      return (
        <p className="success">
          {state.response.skipped ? "Already up to date" : "Uploaded"}
        </p>
      );
  }
}
