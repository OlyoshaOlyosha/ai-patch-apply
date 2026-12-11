import * as vscode from 'vscode';
import { PreparedChange, diffStat } from './applier';

const t = vscode.l10n.t;

// Activity Bar view: one entry per file waiting in the diff tabs. When
// nothing is pending the tree is empty on purpose, so VS Code shows the
// viewsWelcome markdown (package.json → %welcome.start%): headings, wrapped
// text and command links that explain the flow. A row-per-line tree cannot
// wrap its labels and reads worse than that page.
//
// Icons go through ThemeIcon (iconPath), never $(codicon) in the label —
// label codicons are not expanded in every context (e.g. Quick Open results
// show them as raw text).

type Node =
  | { kind: 'header'; label: string }
  | { kind: 'pending'; change: PreparedChange };

export class PatchViewProvider implements vscode.TreeDataProvider<Node> {
  private readonly emitter = new vscode.EventEmitter<Node | undefined | void>();
  readonly onDidChangeTreeData = this.emitter.event;

  private pending: PreparedChange[] | null = null;
  private treeView: vscode.TreeView<Node> | undefined;

  register(id: string): vscode.Disposable {
    this.treeView = vscode.window.createTreeView(id, {
      treeDataProvider: this,
      showCollapseAll: false,
    });
    return this.treeView;
  }

  // Called from updateStatusBar() — the single place where pending/failed
  // state already converges, so the view cannot drift out of sync.
  setPending(pending: PreparedChange[] | null, failedCount: number): void {
    this.pending = pending;
    if (this.treeView) {
      this.treeView.badge =
        pending && pending.length > 0
          ? { value: pending.length, tooltip: t('{0} pending edits', pending.length) }
          : failedCount > 0
            ? { value: failedCount, tooltip: t('Some edits failed — copy the report for the AI.') }
            : undefined;
    }
    this.emitter.fire();
  }

  getTreeItem(node: Node): vscode.TreeItem {
    if (node.kind === 'header') {
      const item = new vscode.TreeItem(node.label, vscode.TreeItemCollapsibleState.None);
      item.contextValue = 'aiPatchHeader';
      return item;
    }
    const p = node.change;
    const item = new vscode.TreeItem(p.file, vscode.TreeItemCollapsibleState.None);
    item.description = p.isNew
      ? t('New file')
      : p.isDelete
        ? t('Deleted')
        : diffStat(p.originalContent, p.newContent);
    item.tooltip = t('Click to open diff');
    item.iconPath = new vscode.ThemeIcon(p.isNew ? 'new-file' : p.isDelete ? 'trash' : 'diff');
    item.command = {
      command: 'aiPatchApply.openPending',
      title: t('Open diff'),
      arguments: [p],
    };
    item.contextValue = 'aiPatchPending';
    return item;
  }

  getChildren(): Node[] {
    if (!this.pending || this.pending.length === 0) {
      // Empty tree on purpose: VS Code renders the viewsWelcome markdown
      // (headings, wrapped lines, command links) only when the tree is empty.
      return [];
    }
    const nodes: Node[] = [
      { kind: 'header', label: t('Pending changes ({0})', this.pending.length) },
    ];
    for (const p of this.pending) nodes.push({ kind: 'pending', change: p });
    return nodes;
  }
}
