"use strict";

const vscode = require("vscode");

function createStatusBar(commandId) {
  const item = vscode.window.createStatusBarItem(
    vscode.StatusBarAlignment.Right,
    100
  );
  item.command = commandId;
  updateStatusBar(item, 0, 0);
  item.show();
  return item;
}

function updateStatusBar(item, errorCount = 0, warningCount = 0) {
  if (errorCount > 0) {
    const details =
      warningCount > 0
        ? `${errorCount} secret(s) and ${warningCount} warning(s) detected`
        : `${errorCount} secret(s) detected`;
    item.text = `$(kryptenv-logo) ${errorCount}`;
    item.tooltip = `KryptENV: ${details}. Click to rescan workspace.`;
    item.color = new vscode.ThemeColor("statusBarItem.errorForeground");
    item.backgroundColor = new vscode.ThemeColor("statusBarItem.errorBackground");
  } else if (warningCount > 0) {
    item.text = `$(kryptenv-logo) ${warningCount}`;
    item.tooltip = `KryptENV: ${warningCount} warning(s) detected. Click to rescan workspace.`;
    item.color = new vscode.ThemeColor("statusBarItem.warningForeground");
    item.backgroundColor = new vscode.ThemeColor("statusBarItem.warningBackground");
  } else {
    item.text = "$(kryptenv-logo)";
    item.tooltip = "KryptENV: No secrets detected. Click to scan workspace.";
    item.color = undefined;
    item.backgroundColor = undefined;
  }
}

module.exports = { createStatusBar, updateStatusBar };