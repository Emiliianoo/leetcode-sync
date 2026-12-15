import type { HistoryEntry, UploadStatus } from "@/utils/history";
import { useNow } from "./hooks";

const STATUS_LABELS: Record<UploadStatus, { icon: string; text: string }> = {
  uploading: { icon: "⏳", text: "Uploading…" },
  uploaded: { icon: "✅", text: "Uploaded" },
  skipped: { icon: "✔️", text: "Already up to date" },
  error: { icon: "❌", text: "Failed" },
};

const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

function timeAgo(time: number, now: number): string {
  const seconds = Math.round((time - now) / 1000);
  if (seconds > -60) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes > -60) return relativeTime.format(minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours > -24) return relativeTime.format(hours, "hour");
  return relativeTime.format(Math.round(hours / 24), "day");
}

export function HistoryList({ history }: { history: HistoryEntry[] }) {
  const now = useNow(30_000);

  if (history.length === 0) {
    return <p className="muted">Nothing uploaded yet. Accepted submissions will show up here.</p>;
  }

  return (
    <ul className="history">
      {history.map((entry) => {
        const status = STATUS_LABELS[entry.status];
        const title = entry.title ?? `Submission ${entry.submissionId}`;
        return (
          <li key={entry.submissionId} className={`entry ${entry.status}`}>
            <span className="icon" aria-hidden>
              {status.icon}
            </span>
            <div className="details">
              <div className="title">
                {entry.url ? (
                  <a href={entry.url} target="_blank" rel="noreferrer">
                    {title}
                  </a>
                ) : (
                  title
                )}
              </div>
              <div className="meta">
                {status.text}
                {entry.lang && ` · ${entry.lang}`} · {timeAgo(entry.time, now)}
              </div>
              {entry.error && <div className="error">{entry.error}</div>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
