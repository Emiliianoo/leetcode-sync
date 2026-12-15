// Typed access to the settings saved from the options page.
// Same keys as before ("token", "owner", "repo" in storage.local), so saved settings keep working.

export const tokenSetting = storage.defineItem<string>("local:token", { fallback: "" });
export const ownerSetting = storage.defineItem<string>("local:owner", { fallback: "" });
export const repoSetting = storage.defineItem<string>("local:repo", { fallback: "" });

// On/off switch in the popup. Off pauses automatic uploads; manual uploads still work.
export const enabledSetting = storage.defineItem<boolean>("local:enabled", { fallback: true });

export interface Settings {
  token: string;
  owner: string;
  repo: string;
}

export async function getSettings(): Promise<Settings> {
  const [token, owner, repo] = await Promise.all([
    tokenSetting.getValue(),
    ownerSetting.getValue(),
    repoSetting.getValue(),
  ]);
  return { token, owner, repo };
}

export async function saveSettings(settings: Settings): Promise<void> {
  await Promise.all([
    tokenSetting.setValue(settings.token),
    ownerSetting.setValue(settings.owner),
    repoSetting.setValue(settings.repo),
  ]);
}
