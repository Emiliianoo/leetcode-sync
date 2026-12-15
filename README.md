# Leetcode-Sync

A Chrome extension that pushes your accepted LeetCode solutions to a GitHub repository automatically.

Submit a solution on LeetCode, and as soon as it's **Accepted** the code is committed to your repo. No copy-pasting needed.

## Features

- **Automatic sync**: every accepted submission is uploaded right after LeetCode judges it.
- **Manual upload**: when you open a past submission, a button lets you upload it by hand.
- **One folder per problem**, with one file per language, so solving a problem in Python and C++ keeps both.
- **No duplicate commits**: if the code is identical to what's already in the repo, the upload is skipped.
- **Useful commit messages**: each commit includes the problem title, runtime and memory.

## Installation

The extension isn't on the Chrome Web Store, so you load it unpacked.

### From a release (recommended)

1. Download `leetcode-sync-<version>-chrome.zip` from the [latest release](https://github.com/Emiliianoo/leetcode-sync/releases/latest).
2. Unzip it into a folder you'll keep. Chrome loads the extension from that folder, so don't delete it.
3. Open `chrome://extensions` in Chrome.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and select the unzipped folder.

To update, download the new release, replace the folder's contents and click the reload button on the extension's card. Your settings are kept.

### From source

You need [Node.js](https://nodejs.org) 22.12 or newer.

1. Clone this repository and install the dependencies:
   ```sh
   git clone https://github.com/Emiliianoo/leetcode-sync.git
   cd leetcode-sync
   npm install
   ```
2. Build the extension:
   ```sh
   npm run build
   ```
   The result goes to `.output/chrome-mv3/`.
3. In `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and select the `.output/chrome-mv3` folder.

After pulling new changes, run `npm run build` again and click the reload button on the extension's card.

## Setup

1. Create (or pick) the GitHub repository where your solutions will go, for example `leetcode-solutions`. It must have at least one commit, so initialize it with a README.
2. Create a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new):
   - **Repository access**: *Only select repositories* → your solutions repo.
   - **Permissions**: *Contents* → **Read and write**.
3. Open the extension's options: right-click its icon → **Options**, or go to **Details → Extension options** in `chrome://extensions`.
4. Enter the token, your GitHub username and the repository name, then click **Save**.

The token is stored only in your browser (`chrome.storage.local`) and is sent only to `api.github.com`.

## Usage

Solve problems on [leetcode.com](https://leetcode.com) as usual. When a submission is accepted, a notification appears in the bottom-right corner:

| Message | Meaning |
|---|---|
| ⏳ Uploading to GitHub... | The upload is in progress |
| ✅ *Title* uploaded | Committed to your repo |
| ✔️ *Title* already up to date | Same code was already there, so nothing was committed |
| ❌ GitHub error | Check the token, username and repo in the options. Details are in the DevTools console |
| ❌ Extension was reloaded, refresh the page | The extension was updated while the tab was open |

To upload an older solution, open the submission on LeetCode and click **⬆️ Upload this submission**.

## Repository layout

Solutions are saved as:

```
0001-two-sum/
  solution.py
  solution.cpp
0020-valid-parentheses/
  solution.java
```

Uploading the same problem again in the same language overwrites its file, and the earlier versions stay in the git history.

## How it works

| File | Role |
|---|---|
| `entrypoints/inject.content.ts` | Runs inside LeetCode's page and watches its `fetch` calls for the submission check that comes back **Accepted** |
| `entrypoints/content.ts` | Gets that signal, fetches the submission details (code, language, runtime) from LeetCode's GraphQL API and shows the notifications |
| `entrypoints/background.ts` | Service worker that commits the file through the GitHub Contents API |
| `entrypoints/options/` | Settings page for the token, username and repository |
| `utils/` | Shared code: message types and checks, typed settings storage, LeetCode and GitHub response types |

`inject.content.ts` has to run in the page's own JavaScript context (`world: "MAIN"`) to see LeetCode's network requests, but from there it can't use extension APIs. It passes the submission ID to `content.ts` with `window.postMessage`.

There is no `manifest.json` in the repo: [WXT](https://wxt.dev) generates it from `wxt.config.ts`, `package.json` (name, version, description) and the options each entrypoint declares.

## Development

| Command | What it does |
|---|---|
| `npm run dev` | Opens Chrome with the extension loaded and reloads it when you save a file |
| `npm run dev:firefox` | Same, in Firefox |
| `npm run build` | Production build in `.output/chrome-mv3/` |
| `npm run zip` | Builds and packs a `.zip` ready to upload to the Chrome Web Store |
| `npm run compile` | Type-checks the project with TypeScript |

## Releasing

Every push to `main` and every pull request is type-checked and built by GitHub Actions (`.github/workflows/ci.yml`).

Releases are made from `main` only. To publish a new version:

1. Bump `version` in `package.json` (it becomes the extension's version) and get that change onto `main`.
2. Tag that commit on `main` with the same version and push the tag:
   ```sh
   git checkout main && git pull
   git tag v1.1.0
   git push origin v1.1.0
   ```

The workflow checks that the tagged commit is on `main` and that the tag matches `package.json`, then builds the zip and creates a GitHub release with it attached and notes generated from the commits.

## Limitations

- Only `leetcode.com` is supported (not `leetcode.cn`).
- Languages that aren't mapped yet (SQL, Bash, PHP and others) are saved as `.txt`.
