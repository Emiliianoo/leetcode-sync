<p align="center"><img src="assets/logo.svg" width="96" alt="Leetcode-Sync logo"></p>

# Leetcode-Sync

A Chrome extension that pushes your accepted LeetCode solutions to a GitHub repository automatically.

Submit a solution on LeetCode, and as soon as it's **Accepted** the code is committed to your repo. No copy-pasting needed.

## Features

- **Automatic sync**: every accepted submission is uploaded right after LeetCode judges it.
- **Manual upload**: open a past submission and upload it from the popup.
- **Popup**: click the toolbar icon to pause or resume automatic uploads and see your recent uploads.
- **Nothing added to LeetCode's page**: progress and results show on the toolbar icon instead.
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
3. Open the extension's settings: click its toolbar icon → **Settings**, or right-click the icon → **Options**.
4. Enter the token, your GitHub username and the repository name, then click **Save**.

The token is stored only in your browser (`chrome.storage.local`) and is sent only to `api.github.com`.

## Usage

Solve problems on [leetcode.com](https://leetcode.com) as usual. When a submission is accepted, it's uploaded in the background and the toolbar icon shows how it went:

| Badge | Meaning |
|---|---|
| `…` | The upload is in progress |
| `✓` (lime) | Committed to your repo. Clears after a few seconds |
| `=` (gray) | Same code was already there, so nothing was committed. Clears after a few seconds |
| `!` (red) | The upload failed. Open the popup to see why; the badge clears when you do |
| `OFF` | Automatic uploads are paused |

Pin the extension to the toolbar (puzzle icon → pin) so the badge is always visible.

### The popup

Click the toolbar icon to open it:

- **Power button**: pauses or resumes automatic uploads. Lime means on, red means paused. While paused, you can still upload by hand.
- **⬆️ Upload this submission**: appears when the active tab is one of your submissions on LeetCode. Use it to upload older solutions. If it says to refresh the tab, the extension was updated after the tab was opened.
- **Recent uploads**: the last 20 uploads with their result, language and time. Click a title to open the file on GitHub. Failed uploads show the error; check the token, username and repo in **Settings**.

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
| `entrypoints/content.ts` | Gets that signal (or a request from the popup), fetches the submission details (code, language, runtime) from LeetCode's GraphQL API and sends them to the background. It adds nothing to the page |
| `entrypoints/background.ts` | Service worker that commits the file through the GitHub Contents API, records the result in the upload history and updates the toolbar badge |
| `entrypoints/popup/` | React popup: power button, manual upload and recent uploads |
| `entrypoints/options/` | Settings page for the token, username and repository |
| `utils/` | Shared code: message types and checks, typed storage (settings, on/off flag, history), badge, LeetCode and GitHub response types |

The submission details are read from the content script because that request needs LeetCode's cookies. The popup and the badge both read the history the background keeps in `storage.local`, so the popup updates live while it's open.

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
- If the extension is updated or reloaded while a LeetCode tab is open, that tab can't reach it anymore: accepted submissions there aren't uploaded or recorded until you refresh the tab.
