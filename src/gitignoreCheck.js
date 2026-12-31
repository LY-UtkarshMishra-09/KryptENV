"use strict";

const fs = require("fs");
const path = require("path");
const vscode = require("vscode");

const warnedRoots = new Set();

async function checkGitignore(targetFolder) {
  const folders = targetFolder
    ? [targetFolder]
    : vscode.workspace.workspaceFolders || [];

  for (const folder of folders) {
    const root = folder.uri.fsPath;
    const envPath = path.join(root, ".env");
    const gitignorePath = path.join(root, ".gitignore");
    if (!fs.existsSync(envPath)) continue;

    let content = "";
    if (fs.existsSync(gitignorePath)) {
      content = fs.readFileSync(gitignorePath, "utf8");
      if (/^\s*(?:\*\*\/|\/)?\*?\.env(?:\.\*|\*)?(?:\s+#.*)?\s*$/m.test(content)) {
        warnedRoots.delete(root);
        continue;
      }
    }

    if (warnedRoots.has(root)) continue;
    warnedRoots.add(root);

    const choice = await vscode.window.showWarningMessage(
      `KryptENV: .env is not in .gitignore (${folder.name})!`,
      "Add to .gitignore"
    );
    if (choice === "Add to .gitignore") {
      const prefix = content.length > 0 && !content.endsWith("\n") ? "\n" : "";
      fs.writeFileSync(gitignorePath, `${content}${prefix}.env\n`, "utf8");
      warnedRoots.delete(root);
      vscode.window.showInformationMessage("KryptENV: Added .env to .gitignore.");
    }
  }
}

module.exports = { checkGitignore };