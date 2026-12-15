// The badge on the toolbar icon: replaces the toasts that used to show on LeetCode

import type { UploadStatus } from "@/utils/history";
import { enabledSetting } from "@/utils/settings";

const GRAY = "#656d76";

const STATUS_BADGES: Record<UploadStatus, { text: string; color: string }> = {
  uploading: { text: "…", color: GRAY },
  uploaded: { text: "✓", color: "#1a7f37" },
  skipped: { text: "=", color: GRAY },
  error: { text: "!", color: "#cf222e" },
};

// How long ✓ and = stay before going back to idle. "!" stays until the popup is opened,
// and "…" until the upload finishes.
const RESET_AFTER_MS = 4000;

let resetTimer: ReturnType<typeof setTimeout> | undefined;

async function setBadge(text: string, color: string): Promise<void> {
  clearTimeout(resetTimer); // a newer state wins over a pending reset
  await Promise.all([
    browser.action.setBadgeText({ text }),
    browser.action.setBadgeBackgroundColor({ color }),
  ]);
}

export async function showStatusBadge(status: UploadStatus): Promise<void> {
  const { text, color } = STATUS_BADGES[status];
  await setBadge(text, color);
  if (status === "uploaded" || status === "skipped") {
    resetTimer = setTimeout(() => void showIdleBadge(), RESET_AFTER_MS);
  }
}

// Resting state: "OFF" while automatic uploads are paused, nothing otherwise
export async function showIdleBadge(): Promise<void> {
  const enabled = await enabledSetting.getValue();
  await setBadge(enabled ? "" : "OFF", GRAY);
}
