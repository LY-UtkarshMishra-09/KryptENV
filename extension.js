console.log("KryptENV Active");
const vscode = require('vscode');
const { scanDocument } = require('./src/scanner');
const { checkGitignore } = require('./src/gitignoreCheck');
const { KryptENVQuickFix, moveToEnv } = require('./src/quickFix');

function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection('KryptENV');
  const runScan = doc => diagnostics.set(doc.uri, scanDocument(doc));

  vscode.workspace.textDocuments.forEach(runScan);
  checkGitignore();

  context.subscriptions.push(
    diagnostics,
    vscode.workspace.onDidSaveTextDocument(runScan),
    vscode.workspace.onDidOpenTextDocument(runScan),
    vscode.languages.registerCodeActionsProvider('*', new KryptENVQuickFix(), {
      ovidedCodeActionKinds: [vscode.CodeActionKind.QuickFix]
    }),
    vscode.commands.registerCommand('KryptENV.moveToEnv', moveToEnv)
  );
}

function deactivate() {}

module.exports = { activate, deactivate };