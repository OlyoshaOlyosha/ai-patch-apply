## Review each diff

Every file waiting to be applied opens as a diff tab:

- **Left side** — the current file (read-only).
- **Right side** — what the AI proposes, and it is **editable**: fix it before accepting.

Then:

- `Ctrl+Alt+W` (`Cmd+Alt+W`) — **accept** this diff and jump to the next one.
- Close a diff tab to **exclude** that file.
- The **Apply** button on the status bar (or **AI Patch: Apply Pending**) writes every accepted diff to disk at once.
- `Ctrl+Alt+Z` undoes the last applied patch, `Ctrl+Alt+Y` redoes it.

The **AI Patch** view in the Activity Bar lists every pending file — click one to reopen its diff.
