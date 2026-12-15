// Recent uploads, written by the background and shown in the popup

export type UploadStatus = "uploading" | "uploaded" | "skipped" | "error";

export interface HistoryEntry {
  submissionId: string;
  status: UploadStatus;
  time: number; // Date.now() of the last status change
  // Missing when LeetCode didn't return the submission
  title?: string;
  lang?: string;
  url?: string; // the file on GitHub
  error?: string;
}

export const HISTORY_LIMIT = 20;

export const historyItem = storage.defineItem<HistoryEntry[]>("local:history", {
  fallback: [],
});

// Writes are read-modify-write, so chain them: two uploads finishing at once can't drop an entry
let queue: Promise<unknown> = Promise.resolve();

// Put the entry at the top, replacing any older entry for the same submission
export function recordUpload(entry: HistoryEntry): Promise<void> {
  const write = queue.then(async () => {
    const history = await historyItem.getValue();
    const others = history.filter((item) => item.submissionId !== entry.submissionId);
    await historyItem.setValue([entry, ...others].slice(0, HISTORY_LIMIT));
  });
  queue = write.catch(() => {});
  return write;
}
