console.log("KryptENV Active");
const vscode = require('vscode');
const { scanDocument } = require('./src/scanner');
const { checkGitignore } = require('./src/gitignoreCheck');
const { KryptENVQuickFix, moveToEnv } = require('./src/quickFix');

const SKIP_EXT = /\.(png|jpe?g|gif|ico|svg|pdf|zip|vsix|exe|dll|woff2?|ttf|mp4|mp3)$/i;

function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection('KryptENV');

  const statusBar = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
  statusBar.command = 'kryptenv.scanWorkspace';
  statusBar.tooltip = 'Click to scan entire workspace with KryptENV';

  function updateStatusBar() {
    let total = 0;
    diagnostics.forEach((_, diags) => { total += diags.length; });
    if (total > 0) {
      statusBar.text = `$(warning) KryptENV: ${total} secret${total > 1 ? 's' : ''}`;
      statusBar.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
    } else {
      statusBar.text = '$(shield) KryptENV: Clean';
      statusBar.backgroundColor = undefined;
    }
    statusBar.show();
  }

  const runScan = doc => {
    diagnostics.set(doc.uri, scanDocument(doc));
    updateStatusBar();
  };

  vscode.workspace.textDocuments.forEach(runScan);
  updateStatusBar();
  checkGitignore();

  const scanFileCmd = vscode.commands.registerCommand('kryptenv.scanFile', () => {
    const editor = vscode.window.activeTextEditor;
    if (editor) runScan(editor.document);
  });

  const scanWorkspaceCmd = vscode.commands.registerCommand('kryptenv.scanWorkspace', async () => {
    await vscode.window.withProgress(
      { location: vscode.ProgressLocation.Notification, title: 'KryptENV: Scanning workspace...', cancellable: true },
      async (_, token) => {
        const files = await vscode.workspace.findFiles('**/*', '**/{node_modules,.git,dist,build}/**');
        diagnostics.clear();
        let found = 0;

        for (const uri of files) {
          if (token.isCancellationRequested) break;
          if (SKIP_EXT.test(uri.fsPath)) continue;
          try {
            const doc = await vscode.workspace.openTextDocument(uri);
            const results = scanDocument(doc);
            if (results.length) {
              diagnostics.set(uri, results);
              found += results.length;
            }
          } catch {}
        }

        updateStatusBar();
        vscode.window.showInformationMessage(
          found ? `KryptENV: Found ${found} secret(s) across workspace.` : 'KryptENV: Workspace is clean.'
        );
      }
    );
  });

  context.subscriptions.push(
    diagnostics,
    statusBar,
    vscode.workspace.onDidSaveTextDocument(runScan),
    vscode.workspace.onDidOpenTextDocument(runScan),
    vscode.languages.registerCodeActionsProvider('*', new KryptENVQuickFix(), {
      providedCodeActionKinds: [vscode.CodeActionKind.QuickFix]
    }),
    vscode.commands.registerCommand('KryptENV.moveToEnv', moveToEnv),
    scanFileCmd,
    scanWorkspaceCmd
  );
}

function deactivate() {}

module.exports = { activate, deactivate };