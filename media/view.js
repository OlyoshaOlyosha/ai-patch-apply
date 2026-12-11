// Activity Bar panel script: forwards button clicks to the extension host.
// The host validates the command id against its allow-list, so this file
// never needs to know which commands are legal.
(function () {
  const vscode = acquireVsCodeApi();

  document.addEventListener('click', function (event) {
    const el = event.target instanceof Element ? event.target.closest('[data-command]') : null;
    if (!el) return;
    const command = el.getAttribute('data-command');
    if (!command) return;
    const file = el.getAttribute('data-file');
    if (file) {
      // openPending resolves the file name against the real pending list.
      vscode.postMessage({ command: command, file: file });
    } else {
      vscode.postMessage({ command: command });
    }
  });
})();
