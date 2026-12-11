## When an edit does not apply

Sometimes the AI's `BEFORE` block does not match the real file (the AI saw an older version).

AI Patch does not fail silently:

- The status bar shows an error entry, and the file gets an error badge.
- **AI Patch: Copy Failed Report** builds a Markdown report: the exact reason, a hint, the closest matching block and the current file content.
- Paste that report back into the chat and the AI can retry against up-to-date code.

Everything the extension does is also logged: **View → Output → AI Patch**.
