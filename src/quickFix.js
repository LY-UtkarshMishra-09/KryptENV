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
function getExistingKeys(filePath) {
  if(!fs.existsSync(filePath))
    return new Set();
  const keys = new Set();
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)){
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (match) keys.add(match[1]);
  }
  return keys;
}
function getUniqueKey(baseKey, existingKeys) {
  if (!existingKeys.has(baseKey)) return baseKey;
  let i = 2;
  while (existingKeys.has(`${baseKey}_${i}`))
     i++;
  return `${baseKey}_${i}`;
}
function appendEnvLine(filePath, line) {
  const needsNewline = fs.existsSync(filePath) && !fs.readFileSync(filePath, 'utf8').endsWith('\n');
  fs.appendFileSync(filePath, `${needsNewline ? '\n' : ''}${line}\n`);
}
async function moveToEnv(doc, range, defaultKey) {
  const secret = doc.getText(range);
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) return;

  const root = folder.uri.fsPath;
const envPath = path.join(root, '.env');
const examplePath = path.join(root, '.env.example');

const existingKeys = getExistingKeys(envPath);
const envKey = await vscode.window.showInputBox({
  title: 'KryptENV: Move Secret to .env',
  prompt: 'Enter environment variable name',
  value: getUniqueKey(defaultKey, existingKeys),
  validateInput: val => {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(val)) return 'Use letters, numbers, and underscores only.';
    if (existingKeys.has(val)) return `${val} already exists in .env.`;
    return null;
  }
});
if (!envKey) return;

appendEnvLine(envPath, `${envKey}=${secret}`);
if (!getExistingKeys(examplePath).has(envKey)) {
  appendEnvLine(examplePath, `${envKey}=`);
}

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