# Changelog

## 1.3.0 (2026-12-11)

- The AI Patch view now teaches how to start: the empty state says to copy the AI reply and press `Ctrl+Alt+V`, and a welcome page explains the flow inside the view.
- Actions in the view are ordered by the flow (apply → copy prompt → failed report) and renamed to say what they do ("Copy Prompt for the AI").
- New getting-started walkthrough in VS Code's Welcome page: apply → review → prompt → failed report, with each step ticking off when you actually run it.

## 1.2.2 (2026-12-10)

- A second `categories` block no longer hides `Programming Languages` from the Marketplace listing.
- A failed apply keeps the pending review open; apply / accept commands run one at a time, and the pending clipboard hash survives partial accepts.
- The Output panel no longer opens by itself on startup.
- Stronger clipboard hash (no trivial collisions) and a bounded persisted failure state.
- File-explorer badge tooltips and error messages are localized; a few machine-translation slips fixed.
- The preview file system reports a real mtime; `check-l10n` also validates `package.nls*.json`.

## 1.2.1 (2026-12-01)

- Marketplace metadata: broader search keywords (gemini, openai, copilot, paste, code edit) and categories. No code changes.


## 1.2.0 (2026-12-01)

- Editable review: the right side of every diff tab is now editable — touch up the AI's code right in the diff before accepting. `Ctrl+Alt+W` and Apply Pending apply your edited text, and the edit survives a window reload with the rest of the review.

## 1.1.0 (2026-11-15)

- Undo/redo: `Ctrl+Alt+Z` steps back per patch (up to 10 steps), the new `Ctrl+Alt+Y` steps forward after an accidental undo.
- Resumable review: pending diff tabs re-open after a VS Code window reload — the AI's work is no longer lost mid-review.
- Patch history: apply attempts are journaled locally — by default only failed ones (`aiPatch.patchHistory`: `failuresOnly` / `all` / `off`). Failed edits keep truncated `BEFORE`/`AFTER` fragments and the closest matching block, so you can see why the AI's edit misfired; whole file contents are never stored. New command `AI Patch: Show Patch History`.
- The failed-report state now survives a VS Code window reload.
- The live smoke test moved into the repo (`scripts/verify-live.js`, 29 checks) and runs in CI.

## 1.0.0

- Initial release: apply `BEFORE`/`AFTER` blocks from the clipboard as native VS Code diffs, per-file review, undo, failed-report copy-back for the AI.
