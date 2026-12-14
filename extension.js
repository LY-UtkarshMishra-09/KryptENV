console.log("KryptENV Active");
const vscode = require('vscode');
const { scanDocument } = require('./src/scanner');
const { checkGitignore } = require('./src/gitignoreCheck');
const { KryptEnvQuickFix, moveToEnv } = require('./src/quickFix');

function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection('kryptenv');
  const runScan = doc => diagnostics.set(doc.uri, scanDocument(doc));

  vscode.workspace.textDocuments.forEach(runScan);
  checkGitignore();

  context.subscriptions.push(
    diagnostics,
    vscode.workspace.onDidSaveTextDocument(runScan),
    vscode.workspace.onDidOpenTextDocument(runScan),
    vscode.languages.registerCodeActionsProvider('*', new KryptEnvQuickFix()),
    vscode.commands.registerCommand('kryptenv.moveToEnv', moveToEnv)
  );
}

function deactivate() {}

module.exports = { activate, deactivate };