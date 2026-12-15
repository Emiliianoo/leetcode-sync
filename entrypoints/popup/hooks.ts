import { useEffect, useState } from "react";
import { submissionIdFromPath } from "@/utils/leetcode";

// The part of a WXT storage item the popup needs
interface WatchableItem<T> {
  getValue(): Promise<T>;
  watch(callback: (newValue: T) => void): () => void;
}

// Current value of a storage item, kept in sync while the popup is open.
// undefined until the first read finishes.
export function useStorageItem<T>(item: WatchableItem<T>): T | undefined {
  const [value, setValue] = useState<T>();

  useEffect(() => {
    let active = true;
    void item.getValue().then((initial) => {
      if (active) setValue(() => initial);
    });
    const unwatch = item.watch((next) => setValue(() => next));
    return () => {
      active = false;
      unwatch();
    };
  }, [item]);

  return value;
}

export interface ActiveTab {
  id: number;
  onLeetCode: boolean;
  submissionId?: string; // set when the tab is showing a submission
}

// The tab the popup was opened from. Its URL is readable thanks to the activeTab permission.
// undefined while loading, null if there is no usable tab.
export function useActiveTab(): ActiveTab | null | undefined {
  const [tab, setTab] = useState<ActiveTab | null>();

  useEffect(() => {
    void browser.tabs.query({ active: true, currentWindow: true }).then(([current]) => {
      if (current?.id === undefined || !current.url) {
        setTab(null);
        return;
      }
      const url = new URL(current.url);
      setTab({
        id: current.id,
        onLeetCode: url.hostname === "leetcode.com",
        submissionId:
          url.hostname === "leetcode.com" ? submissionIdFromPath(url.pathname) : undefined,
      });
    });
  }, []);

  return tab;
}

// Re-render every `ms` so relative times ("2 min ago") stay current
export function useNow(ms: number): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(timer);
  }, [ms]);
  return now;
}
