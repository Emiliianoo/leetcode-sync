import { enabledSetting } from "@/utils/settings";

// Big power button: green while automatic uploads are on, red while paused
export function PowerToggle({ enabled }: { enabled: boolean }) {
  return (
    <section className="power">
      <button
        className={`power-button ${enabled ? "on" : "off"}`}
        role="switch"
        aria-checked={enabled}
        aria-label="Automatic uploads"
        title={enabled ? "Pause automatic uploads" : "Resume automatic uploads"}
        onClick={() => void enabledSetting.setValue(!enabled)}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M12 3v8" />
          <path d="M6.3 6.3a8 8 0 1 0 11.4 0" />
        </svg>
      </button>
      <div className="power-label">
        <strong>{enabled ? "Auto-sync on" : "Auto-sync off"}</strong>
        <span className="muted">
          {enabled
            ? "Accepted submissions are uploaded automatically"
            : "Paused. You can still upload by hand"}
        </span>
      </div>
    </section>
  );
}
