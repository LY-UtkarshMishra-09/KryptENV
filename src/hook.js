"use strict";

const fs = require("fs");
const path = require("path");
const vscode = require("vscode");

async function pickWorkspaceFolder() {
  const folders = vscode.workspace.workspaceFolders;
  if (!folders || folders.length === 0) {
    vscode.window.showErrorMessage("KryptENV: Open a workspace folder first.");
    return null;
  }
  if (folders.length === 1) return folders[0];
  return vscode.window.showWorkspaceFolderPick({
    placeHolder: "Select workspace folder for the KryptENV pre-commit hook",
  });
}

async function installPreCommitHook(context, getHookConfig) {
  if (!vscode.workspace.isTrusted) {
    vscode.window.showWarningMessage(
      "KryptENV: Pre-commit hook installation is disabled in untrusted workspaces."
    );
    return;
  }

  const folder = await pickWorkspaceFolder();
  if (!folder) return;

  const gitDir = path.join(folder.uri.fsPath, ".git");
  if (!fs.existsSync(gitDir) || !fs.statSync(gitDir).isDirectory()) {
    vscode.window.showErrorMessage(
      "KryptENV: No .git directory found at workspace root. Run 'git init' first."
    );
    return;
  }

  const hooksDir = path.join(gitDir, "hooks");
  const hookPath = path.join(hooksDir, "pre-commit");
  const kryptDir = path.join(hooksDir, "kryptenv");
  const isUpdate =
    fs.existsSync(hookPath) &&
    fs.readFileSync(hookPath, "utf8").includes("kryptenv/pre-commit.js");

  if (fs.existsSync(hookPath) && !isUpdate) {
    const choice = await vscode.window.showWarningMessage(
      "KryptENV: A custom .git/hooks/pre-commit hook already exists. Overwrite it?",
      { modal: true },
      "Overwrite"
    );
    if (choice !== "Overwrite") return;
  }

  fs.mkdirSync(kryptDir, { recursive: true });
  const srcDir = path.join(context.extensionPath, "src");
  for (const file of ["patterns.js", "scanner.js", "pre-commit.js"]) {
    fs.copyFileSync(path.join(srcDir, file), path.join(kryptDir, file));
  }

  fs.writeFileSync(
    path.join(kryptDir, "config.json"),
    JSON.stringify(getHookConfig(), null, 2) + "\n",
    "utf8"
  );

  // Explicit LF endings so Git Bash on Windows executes the shebang cleanly
  const shim = '#!/bin/sh\nexec node "$(dirname "$0")/kryptenv/pre-commit.js"\n';
  fs.writeFileSync(hookPath, shim, { encoding: "utf8" });
  try {
    fs.chmodSync(hookPath, 0o755);
  } catch {
    // Windows ignores POSIX chmod bits
  }

  vscode.window.showInformationMessage(
    isUpdate
      ? "KryptENV: Pre-commit hook updated."
      : "KryptENV: Pre-commit hook installed (.git/hooks/pre-commit)."
  );
}

module.exports = { installPreCommitHook };