import * as vscode from 'vscode';

// globalState is shared by every window and workspace of this VS Code
// profile: persisted state that belongs to one project is tagged with this
// scope so project A's review, failures or hash never surface in project B.
export function workspaceScope(): string {
  return (
    vscode.workspace.workspaceFile?.toString() ??
    (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.toString()).join('|')
  );
}
