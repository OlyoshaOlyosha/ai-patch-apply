import * as vscode from 'vscode';
import { randomBytes } from 'crypto';
import { PreparedChange, diffStat } from './applier';

const t = vscode.l10n.t;

// Activity Bar panel as a webview: a small styled page (steps, the pending
// file list, action buttons) instead of a row-per-line tree, which cannot
// wrap text or carry a layout. This is the one webview in the extension,
// agreed on with the user who found the native tree too hard to read.
//
// Safety rules:
// - File names come from AI output: every value is HTML-escaped here.
// - Buttons only post back a command id from ALLOWED_COMMANDS; the host
//   never executes arbitrary text from the page.
// - The page has a strict CSP (no inline script/style, nonce'd script,
//   styles via a webview URI) and follows the theme through --vscode-* vars.

const ALLOWED_COMMANDS = new Set([
  'aiPatchApply.applyFromClipboard',
  'aiPatchApply.copyPrompt',
  'aiPatchApply.copyFailedReport',
  'aiPatchApply.showLog',
  'aiPatchApply.showHistory',
  'aiPatchApply.openSettings',
  'aiPatchApply.applyPending',
  'aiPatchApply.cancelPending',
  'aiPatchApply.openPending',
]);

function esc(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function nonce(): string {
  return randomBytes(16).toString('hex');
}

export class PatchViewProvider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'aiPatchApply.view';

  private view: vscode.WebviewView | undefined;
  private pending: PreparedChange[] | null = null;
  private failedCount = 0;
  private nonceValue = '';
  private lastHtml = '';
  private readonly extensionUri: vscode.Uri;

  constructor(extensionUri: vscode.Uri) {
    this.extensionUri = extensionUri;
  }

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    this.nonceValue = nonce();
    this.lastHtml = '';
    // VS Code disposes the view when the user hides it; keeping the stale
    // reference would make the next render throw on a disposed webview.
    view.onDidDispose(() => {
      if (this.view === view) this.view = undefined;
    });
    view.webview.options = {
      enableScripts: true,
      localResourceRoots: [vscode.Uri.joinPath(this.extensionUri, 'media')],
    };
    view.webview.onDidReceiveMessage((msg: unknown) => {
      if (!msg || typeof msg !== 'object') return;
      const command = (msg as { command?: unknown }).command;
      if (typeof command !== 'string' || !ALLOWED_COMMANDS.has(command)) return;
      const file = (msg as { file?: unknown }).file;
      if (command === 'aiPatchApply.openPending' && typeof file === 'string') {
        void vscode.commands.executeCommand(command, file);
      } else {
        void vscode.commands.executeCommand(command);
      }
    });
    this.render();
  }

  // Called from updateStatusBar() — the single place where pending/failed
  // state already converges, so the view cannot drift out of sync.
  setPending(pending: PreparedChange[] | null, failedCount: number): void {
    this.pending = pending;
    this.failedCount = failedCount;
    this.render();
  }

  private render(): void {
    if (!this.view) return;
    const webview = this.view.webview;
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, 'media', 'view.js'),
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.extensionUri, 'media', 'view.css'),
    );
    const n = this.nonceValue;
    const html = `<!DOCTYPE html>
<html lang="${esc(vscode.env.language)}">
<head>
<meta charset="UTF-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${n}';">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<link rel="stylesheet" href="${styleUri}">
</head>
<body>
${this.body()}
<script nonce="${n}" src="${scriptUri}"></script>
</body>
</html>`;
    // Re-assigning html reloads the page (and resets its scroll): skip when
    // nothing visible changed.
    if (html === this.lastHtml) return;
    this.lastHtml = html;
    webview.html = html;
  }

  private button(label: string, icon: string, command: string, primary = false): string {
    return `<button class="btn${primary ? ' primary' : ''}" data-command="${esc(command)}" title="${esc(label)}"><span class="btn-icon" aria-hidden="true">${esc(icon)}</span><span>${esc(label)}</span></button>`;
  }

  private body(): string {
    const hasPending = !!this.pending && this.pending.length > 0;
    const parts: string[] = [];

    parts.push(`<header>
  <div class="brand">${esc(t('AI Patch'))}</div>
  <div class="tagline">${esc(t('Apply code from an AI chat reply'))}</div>
</header>`);

    parts.push(`<section class="card">
  <div class="step"><span class="num">1</span><div><div class="step-title">${esc(t('Copy the AI reply'))}</div><div class="step-desc">${esc(t('It must contain BEFORE/AFTER code blocks.'))}</div></div></div>
  <div class="step"><span class="num">2</span><div><div class="step-title">${esc(t('Apply it from the clipboard'))}</div><div class="step-desc">${esc(t('Shortcut: Ctrl+Alt+V. Each file opens as a diff tab.'))}</div></div></div>
  <div class="step"><span class="num">3</span><div><div class="step-title">${esc(t('Review and accept'))}</div><div class="step-desc">${esc(t('The right side is editable. Accept with Ctrl+Alt+W.'))}</div></div></div>
  <div class="cta">${this.button(t('Apply from Clipboard'), '▶', 'aiPatchApply.applyFromClipboard', true)}</div>
</section>`);

    parts.push(`<section class="card">
  <div class="section-head">
    <span>${hasPending ? esc(t('Pending changes ({0})', this.pending!.length)) : esc(t('Pending changes'))}</span>
    ${hasPending ? `<span class="count">${this.pending!.length}</span>` : ''}
  </div>`);
    if (hasPending) {
      for (const p of this.pending!) {
        const stat = p.isNew ? t('New file') : p.isDelete ? t('Deleted') : diffStat(p.originalContent, p.newContent);
        const icon = p.isNew ? '＋' : p.isDelete ? '✕' : '✎';
        parts.push(`  <button class="file" data-command="aiPatchApply.openPending" data-file="${esc(p.file)}" title="${esc(t('Click to open diff'))}">
    <span class="file-icon">${esc(icon)}</span>
    <span class="file-name">${esc(p.file)}</span>
    <span class="file-stat">${esc(stat)}</span>
  </button>`);
      }
      parts.push(`  <div class="row-actions">${this.button(t('Apply Pending'), '✓', 'aiPatchApply.applyPending', true)}${this.button(t('Cancel Pending'), '✕', 'aiPatchApply.cancelPending')}</div>`);
    } else {
      parts.push(`  <div class="empty">${esc(t('No pending edits yet.'))}</div>`);
    }
    parts.push('</section>');

    parts.push(`<section class="card">
  <div class="section-head"><span>${esc(t('Helpful'))}</span></div>
  <div class="actions">
    ${this.button(t('Copy Prompt for the AI'), '⧉', 'aiPatchApply.copyPrompt')}
    ${this.button(t('Copy Failed Report'), '⚑', 'aiPatchApply.copyFailedReport')}
    ${this.button(t('Show Log'), '⊟', 'aiPatchApply.showLog')}
    ${this.button(t('Show Patch History'), '↻', 'aiPatchApply.showHistory')}
    ${this.button(t('Settings'), '⚙', 'aiPatchApply.openSettings')}
  </div>
  ${this.failedCount > 0 ? `<div class="failed">${esc(t('{0} failed edit(s) — copy the report for the AI.', this.failedCount))}</div>` : ''}
</section>`);

    return parts.join('\n');
  }
}
