## From chat to your files

AI Patch reads **BEFORE / AFTER** code blocks from an AI reply on your clipboard.

An AI reply looks like this:

```
**Location:** File: `src/app.ts`

**BEFORE:**
```ts
const port = 3000;
```

**AFTER:**
```ts
const port = process.env.PORT ?? 3000;
```
```

1. Copy the whole reply.
2. Press `Ctrl+Alt+V` (`Cmd+Alt+V` on macOS) or run **AI Patch: Apply from Clipboard**.
3. VS Code opens one native diff tab per file.

Nothing is written to disk yet — you are only reviewing.
