import { useEffect, type MouseEvent } from "react";
import { showIdleBadge } from "@/utils/badge";
import { historyItem } from "@/utils/history";
import { enabledSetting, ownerSetting, repoSetting, tokenSetting } from "@/utils/settings";
import { HistoryList } from "./HistoryList";
import { useActiveTab, useStorageItem } from "./hooks";
import { UploadCurrent } from "./UploadCurrent";

export default function App() {
  const enabled = useStorageItem(enabledSetting);
  const token = useStorageItem(tokenSetting);
  const owner = useStorageItem(ownerSetting);
  const repo = useStorageItem(repoSetting);
  const history = useStorageItem(historyItem);
  const tab = useActiveTab();

  // Opening the popup counts as seeing the result: clear the "!" badge,
  // unless an upload is still running (its "…" stays until it finishes)
  useEffect(() => {
    void historyItem.getValue().then((entries) => {
      if (!entries.some((entry) => entry.status === "uploading")) void showIdleBadge();
    });
  }, []);

  const loaded =
    enabled !== undefined && token !== undefined && owner !== undefined && repo !== undefined;
  const configured = Boolean(token && owner && repo);

  return (
    <main>
      <header>
        <h1>Leetcode-Sync</h1>
        {enabled !== undefined && (
          <label className="switch">
            <span className="switch-label">{enabled ? "Auto-sync on" : "Auto-sync off"}</span>
            <button
              role="switch"
              aria-checked={enabled}
              aria-label="Automatic uploads"
              onClick={() => void enabledSetting.setValue(!enabled)}
            />
          </label>
        )}
      </header>

      {loaded && !configured && (
        <section className="notice">
          Add your GitHub token, username and repository in{" "}
          <a href="#" onClick={openOptions}>
            Settings
          </a>{" "}
          to start syncing.
        </section>
      )}

      <section>
        <UploadCurrent tab={tab} />
      </section>

      <section>
        <h2>Recent uploads</h2>
        {history && <HistoryList history={history} />}
      </section>

      <footer>
        {configured && (
          <span className="muted">
            {owner}/{repo}
          </span>
        )}
        <a href="#" onClick={openOptions}>
          Settings
        </a>
      </footer>
    </main>
  );
}

function openOptions(event: MouseEvent) {
  event.preventDefault();
  void browser.runtime.openOptionsPage();
}
