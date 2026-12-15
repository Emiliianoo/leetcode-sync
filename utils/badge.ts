// The badge on the toolbar icon: replaces the toasts that used to show on LeetCode

import type { UploadStatus } from "@/utils/history";
import { enabledSetting } from "@/utils/settings";

// Brand colors
const DARK = "#20231c";
const LIME = "#c6f432";
const GRAY = "#6e7264";
const RED = "#d93a2b";
const WHITE = "#ffffff";

interface BadgeStyle {
  text: string;
  color: string; // background
  textColor: string;
}

const STATUS_BADGES: Record<UploadStatus, BadgeStyle> = {
  uploading: { text: "…", color: GRAY, textColor: WHITE },
  uploaded: { text: "✓", color: LIME, textColor: DARK },
  skipped: { text: "=", color: GRAY, textColor: WHITE },
  error: { text: "!", color: RED, textColor: WHITE },
};

// How long ✓ and = stay before going back to idle. "!" stays until the popup is opened,
// and "…" until the upload finishes.
const RESET_AFTER_MS = 4000;

let resetTimer: ReturnType<typeof setTimeout> | undefined;

async function setBadge({ text, color, textColor }: BadgeStyle): Promise<void> {
  clearTimeout(resetTimer); // a newer state wins over a pending reset
  await Promise.all([
    browser.action.setBadgeText({ text }),
    browser.action.setBadgeBackgroundColor({ color }),
    browser.action.setBadgeTextColor({ color: textColor }),
  ]);
}

export async function showStatusBadge(status: UploadStatus): Promise<void> {
  await setBadge(STATUS_BADGES[status]);
  if (status === "uploaded" || status === "skipped") {
    resetTimer = setTimeout(() => void showIdleBadge(), RESET_AFTER_MS);
  }
}

// Resting state: "OFF" while automatic uploads are paused, nothing otherwise
export async function showIdleBadge(): Promise<void> {
  const enabled = await enabledSetting.getValue();
  await setBadge({ text: enabled ? "" : "OFF", color: GRAY, textColor: WHITE });
}
