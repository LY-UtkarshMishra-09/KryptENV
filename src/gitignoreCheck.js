const vscode = require('vscode');
const fs = require('fs');
const path = require('path');

function checkGitignore() {
  const folder = vscode.workspace.workspaceFolders?.[0];
  if (!folder) return;

  const root = folder.uri.fsPath;
  const envPath = path.join(root, '.env');
  const gitignorePath = path.join(root, '.gitignore');

  if (!fs.existsSync(envPath)) return;

  const content = fs.existsSync(gitignorePath) ? fs.readFileSync(gitignorePath, 'utf8') : '';
  if (content.split('\n').some(line => line.trim() === '.env')) return;

  vscode.window
    .showWarningMessage('KryptENV: .env is not in .gitignore!', 'Add to .gitignore')
    .then(choice => {
      if (choice === 'Add to .gitignore') {
        fs.appendFileSync(gitignorePath, '\n.env\n');
        vscode.window.showInformationMessage('Added .env to .gitignore.');
      }
    });
}

module.exports = { checkGitignore };