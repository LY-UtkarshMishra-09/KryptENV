const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { checkGitignore } = require('./gitignoreCheck');

class KryptENVQuickFix {
  provideCodeActions(doc, range, context) {
    return context.diagnostics
      .filter(d => d.source === 'KryptENV')
      .map(d => {
        const action = new vscode.CodeAction(
          `Move secret to .env (${d.code})`,
          vscode.CodeActionKind.QuickFix
        );
        action.command = {
          command: 'KryptENV.moveToEnv',
          title: 'Move to .env',
          arguments: [doc, d.range, d.code]
        };
        return action;
      });
  }
}

async function moveToEnv(doc, range, envKey) {
  const secret = doc.getText(range);
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) return;

  const envPath = path.join(folder.uri.fsPath, '.env');
  fs.appendFileSync(envPath, `\n${envKey}=${secret}\n`);

  let replaceRange = range;
  const lineText = doc.lineAt(range.start.line).text;
  const before = lineText[range.start.character - 1];
  const after = lineText[range.end.character];
  if ((before === '"' && after === '"') || (before === "'" && after === "'")) {
    replaceRange = new vscode.Range(
      range.start.translate(0, -1),
      range.end.translate(0, 1)
    );
  }

  const replacement = doc.languageId === 'python'
    ? `os.getenv("${envKey}")`
    : `process.env.${envKey}`;

  const edit = new vscode.WorkspaceEdit();
  edit.replace(doc.uri, replaceRange, replacement);
  await vscode.workspace.applyEdit(edit);

  checkGitignore();
}

module.exports = { KryptENVQuickFix, moveToEnv };