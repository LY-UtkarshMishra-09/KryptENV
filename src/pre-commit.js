const path = require('path');

let vscode;
try {
  vscode = require('vscode');
} catch {
  vscode = null;
}

const EXCLUDED_SUFFIXES = /\.(example|sample|template|dist)$/i;
const ENV_LINE_REGEX = /^\s*(?:export\s+)?[A-Za-z_][A-Za-z0-9_.-]*\s*=\s*(.*)$/;

function isTargetEnvFile(filePath) {
  if (!filePath) return false;
  const base = path.posix.basename(String(filePath).replace(/\\/g, '/')).toLowerCase();
  if (EXCLUDED_SUFFIXES.test(base)) return false;
  return /^\.env(\..+)?$/.test(base) || /\.env$/.test(base);
}

function findEnvValueRanges(text) {
  const ranges = [];
  const lines = text.split(/\r?\n/);

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
    const line = lines[lineIndex];
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;

    const match = ENV_LINE_REGEX.exec(line);
    if (!match) continue;

    const afterEq = line.slice(eqIndex + 1);
    const leadingSpaces = afterEq.length - afterEq.trimStart().length;
    const startCol = eqIndex + 1 + leadingSpaces;
    let rawValue = line.slice(startCol);

    if (!rawValue.startsWith('"') && !rawValue.startsWith("'")) {
      const commentIdx = rawValue.indexOf(' #');
      if (commentIdx !== -1) {
        rawValue = rawValue.slice(0, commentIdx);
      }
    }

    const trimmedValue = rawValue.trimEnd();
    if (!trimmedValue) continue;

    ranges.push({
      line: lineIndex,
      startCol,
      endCol: startCol + trimmedValue.length,
    });
  }

  return ranges;
}

function createPrivacyMode(context) {
  const config = vscode.workspace.getConfiguration('kryptenv');
  let enabled = config.get('privacyModeOnStartup', false);

  const maskDecoration = vscode.window.createTextEditorDecorationType({
    textDecoration: 'none; display: none;',
    before: {
      contentText: '••••••••',
      color: new vscode.ThemeColor('editorCodeLens.foreground'),
    },
  });

  function applyToEditor(editor) {
    if (!editor) return;
    if (!enabled || !isTargetEnvFile(editor.document.fileName)) {
      editor.setDecorations(maskDecoration, []);
      return;
    }

    const hits = findEnvValueRanges(editor.document.getText());
    const ranges = hits.map(
      ({ line, startCol, endCol }) =>
        new vscode.Range(line, startCol, line, endCol)
    );
    editor.setDecorations(maskDecoration, ranges);
  }

  function updateAll() {
    vscode.window.visibleTextEditors.forEach(applyToEditor);
  }

  function setContextKey() {
    vscode.commands.executeCommand('setContext', 'kryptenv.privacyMode', enabled);
  }

  function toggle() {
    enabled = !enabled;
    setContextKey();
    updateAll();
    vscode.window.setStatusBarMessage(
      `KryptENV: Privacy Mode ${enabled ? 'ON (.env masked)' : 'OFF'}`,
      3000
    );
  }

  setContextKey();
  updateAll();

  const disposables = [
    maskDecoration,
    vscode.window.onDidChangeActiveTextEditor(applyToEditor),
    vscode.window.onDidChangeVisibleTextEditors(updateAll),
    vscode.workspace.onDidChangeTextDocument((event) => {
      vscode.window.visibleTextEditors
        .filter((ed) => ed.document === event.document)
        .forEach(applyToEditor);
    }),
  ];

  context.subscriptions.push(...disposables);

  return {
    toggle,
    isEnabled: () => enabled,
    updateAll,
  };
}

module.exports = {
  isTargetEnvFile,
  findEnvValueRanges,
  createPrivacyMode,
};