# AI Patch Apply

[![VS Marketplace](https://vsmarketplacebadges.dev/version-short/OlyoshaOlyosha.ai-patch-apply.svg)](https://marketplace.visualstudio.com/items?itemName=OlyoshaOlyosha.ai-patch-apply)
[![Installs](https://vsmarketplacebadges.dev/installs-short/OlyoshaOlyosha.ai-patch-apply.svg)](https://marketplace.visualstudio.com/items?itemName=OlyoshaOlyosha.ai-patch-apply)
[![License](https://img.shields.io/github/license/OlyoshaOlyosha/ai-patch-apply)](LICENSE)

Apply AI changes from your chat to your workspace. Copy an AI reply (ChatGPT, Claude, Gemini — any chat) containing structured `BEFORE` / `AFTER` code blocks, paste it in with one shortcut, and review every edit in VS Code's native diff view before accepting it. It works on any text file in the workspace, not just code: Markdown notes (an Obsidian vault is just a folder), documentation, configs, prompts.

![Reviewing AI edits in the AI Patch panel and a native diff tab](https://raw.githubusercontent.com/OlyoshaOlyosha/ai-patch-apply/main/docs/screenshots/overview.png)

Requires VS Code 1.85 or newer.

Install it from the [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=OlyoshaOlyosha.ai-patch-apply) (`code --install-extension OlyoshaOlyosha.ai-patch-apply`), or build the vsix locally — see [Build & install locally](#build--install-locally).

## Usage

1. Copy the entire AI response to the clipboard.
2. Press `Ctrl+Alt+V` (`Cmd+Alt+V` on macOS).
3. VS Code opens a native diff tab per file.
4. Step through the diffs: `Ctrl+Alt+W` (`Cmd+Alt+W`) accepts the current diff tab and moves to the next one.
5. Made a mistake? `Ctrl+Alt+Z` (`Cmd+Alt+Z`) undoes the last applied patch.

Want to touch up the AI's code first? The right side of every diff is **editable** — your edits become what gets applied when you accept (or Apply Pending). The left side shows the current file and stays read-only.

The **AI Patch** panel in the Activity Bar (left sidebar) walks you through the flow: a short three-step guide, the files waiting in the diff tabs (click one to reopen its diff) and buttons for the main actions. A getting-started walkthrough is also available on VS Code's Welcome page.

If some edits could not be applied, the extension builds a failure report — the exact reason, a diagnostic hint, and the current file content. Copy it back into the chat (`AI Patch: Copy Failed Report`) and the AI can retry against up-to-date code.

Re-running the same clipboard is harmless: edits whose `AFTER` is already in the file are skipped as already applied.

## Privacy

AI Patch runs entirely on your machine: no network calls, no telemetry, no data collection. Nothing about your code or usage leaves the extension. The only place your code can go is the AI chat you paste it into yourself.

The pending review is kept in VS Code's local state storage so it survives a window reload. If you would rather not have AI-provided code stored there, set `aiPatch.persistPendingReview` to `false`.

## Troubleshooting & FAQ

Everything the extension does is logged to the output channel: **View → Output → AI Patch** (match strategy used per block, rejects with reasons, timing). When something applies unexpectedly — check there first, and attach the relevant lines to a bug report.

### An edit did not apply: "BEFORE not found"

The extension matches against what the editor shows, including unsaved changes. If the file has unsaved edits (a dot on its tab), the AI's `BEFORE` may no longer match. Save your edits or run **File → Revert File**, then apply again.

### FAQ

- **Does it send my code anywhere?** No. The extension makes no network calls and has no telemetry; the only destination is the AI chat you paste the failed report into.
- **Which AI does it work with?** Any chat — ChatGPT, Claude, Gemini, Copilot, a local model. It only reads the clipboard text.
- **Does it need an internet connection?** No.
- **Is anything written before I agree?** No: edits open as diff tabs, and nothing touches the disk until you accept or Apply Pending.

## Make your AI emit the right format

The extension expects a strict response format. Run the **AI Patch: Copy Prompt** command and paste the copied prompt into any AI chat — the AI will then answer with `BEFORE`/`AFTER` blocks the extension can parse.

Need to give the AI more context first? Gather the relevant files with a context-copying tool such as [Files2Prompt](https://github.com/Thomas-McKanna/Files2Prompt) (or simply paste them into the chat), then apply the reply here.

## Expected input format

````
**Location:** File: `path/to/file.py` | Function: `func_name`

**BEFORE:**
```python
old code
```

**AFTER:**
```python
new code
```
````

The `Function:` part is optional. Two operational markers are supported:

- `Function: `(new file)`` — creates the file; fails if it already exists.
- `Function: ``(delete file)`` — deletes the file.

For a new file (the path must not exist yet) only the `AFTER` block is needed:

````
**Location:** File: `src/config.ts` | Function: `(new file)`

**AFTER:**
```ts
export const PORT = 3000;
```
````

A deletion needs no code blocks at all:

````
**Location:** File: `src/legacy.ts` | Function: `(delete file)`
````

## Commands

| Command | Keybinding |
|---|---|
| AI Patch: Apply from Clipboard | `Ctrl+Alt+V` |
| AI Patch: Accept Current Diff and Go to Next | `Ctrl+Alt+W` |
| AI Patch: Undo Last Patch | `Ctrl+Alt+Z` |
| AI Patch: Redo Last Patch | `Ctrl+Alt+Y` |
| AI Patch: Apply Pending | — |
| AI Patch: Cancel Pending | — |
| AI Patch: Copy Failed Report | — |
| AI Patch: Clear Failed Report | — |
| AI Patch: Copy Prompt | — |
| AI Patch: Show Patch History | — |
| AI Patch: Show Log | — |

Undo/redo works per patch (up to 10 steps back), and a review interrupted by a window reload is restored: the pending diff tabs re-open on startup.

Every apply attempt is journaled locally. Failed edits are kept with truncated `BEFORE`/`AFTER` fragments and the closest matching block from the file — enough to see *why* the AI's edit failed; whole file contents are never stored. By default only problem entries are kept (`aiPatch.patchHistory: failuresOnly`); set it to `all` for success statistics (the exact-vs-fuzzy match ratio) or `off` to disable the journal entirely. Open `AI Patch: Show Patch History` to see totals, the most frequent failure reasons and how often the AI's code blocks had to be matched fuzzily — useful for telling "the AI got the format wrong" from "the extension mis-matched".

## Settings

| Setting | Default | Meaning |
|---|---|---|
| `aiPatch.afterMaxBytes` | `20000` | Largest accepted `AFTER` block, in characters. |
| `aiPatch.beforeMaxBytes` | `20000` | Largest accepted `BEFORE` block, in characters. |
| `aiPatch.explorerBadges` | `true` | Show pending-edit badges (+ / ✎ / ✗) in the file explorer. |
| `aiPatch.persistPendingReview` | `true` | Keep the pending review across window reloads. Turn off to keep AI code out of VS Code's state storage. |
| `aiPatch.fuzzyMatch` | `true` | Ignore tabs vs spaces and trailing whitespace when matching `BEFORE`. |
| `aiPatch.pinDiffTabs` | `true` | Pin diff tabs so they do not replace each other. |
| `aiPatch.focusFirstDiff` | `true` | Focus the first diff tab after preview. |
| `aiPatch.failureThreshold` | `0.4` | Share of failed changes in a file that rejects the whole file (needs ≥2 failures). |
| `aiPatch.patchHistory` | `failuresOnly` | What the patch history journal stores: `failuresOnly`, `all`, or `off`. |

## Languages

The extension UI follows VS Code's display language and falls back to English when no translation exists. Translations ship for: English, Russian, German, Spanish, French, Simplified Chinese, Japanese, Brazilian Portuguese.

## Build & install locally

```bash
npm install
npm run compile
npx @vscode/vsce package
code --install-extension ai-patch-apply-<version>.vsix
```

Then run **Developer: Reload Window** — the new version works in every project of your main VS Code.

## Development

Open the folder in VS Code and press `F5`. A second window ("Extension Development Host") opens — test the command there.

Run the unit tests with `npm test`. After changing UI strings, run `npm run check-l10n` to make sure every locale bundle is in sync. To run the live smoke test (real VS Code, 37 checks): `node scripts/verify-live.js` — the same test runs in CI on every push.

Bug reports and contributions are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md) for the setup and the few rules the codebase lives by. Found a problem? [Open an issue](https://github.com/OlyoshaOlyosha/ai-patch-apply/issues) (there is a template; a clipboard sample makes it fixable in minutes).

See [CHANGELOG.md](CHANGELOG.md) for the release history. Licensed under [MIT](LICENSE).
