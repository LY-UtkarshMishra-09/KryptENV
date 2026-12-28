"use strict";

const fs = require("fs");
const path = require("path");
const vscode = require("vscode");

const DIAGNOSTIC_SOURCE = "KryptENV";

const ENV_REPLACEMENTS = {
  python: (key) => `os.getenv("${key}")`,
  go: (key) => `os.Getenv("${key}")`,
  rust: (key) => `std::env::var("${key}").unwrap()`,
  java: (key) => `System.getenv("${key}")`,
};

const HASH_COMMENT_LANGS = new Set([
  "python",
  "yaml",
  "shellscript",
  "bash",
  "ruby",
  "perl",
  "toml",
  "ini",
  "dockerfile",
  "r",
  "powershell",
]);

function getIgnoreComment(languageId) {
  if (languageId === "html" || languageId === "xml") return "<!-- kryptenv-ignore -->";
  if (languageId === "css" || languageId === "scss" || languageId === "less") {
    return "/* kryptenv-ignore */";
  }
  if (HASH_COMMENT_LANGS.has(languageId)) return "# kryptenv-ignore";
  return "// kryptenv-ignore";
}

function getUniqueEnvKey(suggestedKey, envContent) {
  const baseKey = /^[A-Z_][A-Z0-9_]*$/.test(suggestedKey || "")
    ? suggestedKey
    : "SECRET_KEY";
  const hasKey = (key) => new RegExp(`^\\s*${key}\\s*=`, "m").test(envContent);
  if (!hasKey(baseKey)) return baseKey;
  let counter = 2;
  while (hasKey(`${baseKey}_${counter}`)) counter++;
  return `${baseKey}_${counter}`;
}

function getReplacementRange(document, range) {
  const lineText = document.lineAt(range.start.line).text;
  const startCol = range.start.character;
  const endCol = range.end.character;
  if (startCol > 0 && endCol < lineText.length) {
    const before = lineText[startCol - 1];
    const after = lineText[endCol];
    if ((before === '"' || before === "'" || before === "`") && before === after) {
      return new vscode.Range(range.start.line, startCol - 1, range.end.line, endCol + 1);
    }
  }
  return range;
}

function appendEnvLine(filePath, line) {
  const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : "";
  const prefix = existing.length > 0 && !existing.endsWith("\n") ? "\n" : "";
  fs.writeFileSync(filePath, `${existing}${prefix}${line}\n`, "utf8");
}

async function moveToEnv(uri, range, suggestedKey, onDone) {
  const folder = vscode.workspace.getWorkspaceFolder(uri);
  if (!folder) {
    vscode.window.showErrorMessage(
      "KryptENV: Open a workspace folder before moving secrets to .env."
    );
    return;
  }

  const document = await vscode.workspace.openTextDocument(uri);
  const secretValue = document.getText(range);
  const envPath = path.join(folder.uri.fsPath, ".env");
  const examplePath = path.join(folder.uri.fsPath, ".env.example");
  const envContent = fs.existsSync(envPath) ? fs.readFileSync(envPath, "utf8") : "";

  const chosenKey = await vscode.window.showInputBox({
    prompt: "Environment variable name for .env",
    value: getUniqueEnvKey(suggestedKey, envContent),
    validateInput: (val) =>
      /^[A-Z_][A-Z0-9_]*$/.test(val)
        ? null
        : "Use uppercase letters, digits, and underscores (e.g. OPENAI_API).",
  });
  if (!chosenKey) return;

  appendEnvLine(envPath, `${chosenKey}=${secretValue}`);

  const exampleContent = fs.existsSync(examplePath)
    ? fs.readFileSync(examplePath, "utf8")
    : "";
  if (!new RegExp(`^\\s*${chosenKey}\\s*=`, "m").test(exampleContent)) {
    appendEnvLine(examplePath, `${chosenKey}=`);
  }

  const replacementBuilder = ENV_REPLACEMENTS[document.languageId];
  const replacement = replacementBuilder
    ? replacementBuilder(chosenKey)
    : `process.env.${chosenKey}`;

  const edit = new vscode.WorkspaceEdit();
  edit.replace(uri, getReplacementRange(document, range), replacement);
  await vscode.workspace.applyEdit(edit);
  if (onDone) await onDone(document, folder);
}

async function ignoreLine(uri, lineNumber, onDone) {
  let targetUri = uri;
  let targetLine = lineNumber;

  if (!targetUri || typeof targetLine !== "number") {
    const editor = vscode.window.activeTextEditor;
    if (!editor) return;
    targetUri = editor.document.uri;
    targetLine = editor.selection.active.line;
  }

  const document = await vscode.workspace.openTextDocument(targetUri);
  const line = document.lineAt(targetLine);
  if (line.text.includes("kryptenv-ignore")) return;

  const updated = `${line.text.trimEnd()} ${getIgnoreComment(document.languageId)}`;
  const edit = new vscode.WorkspaceEdit();
  edit.replace(targetUri, line.range, updated);
  await vscode.workspace.applyEdit(edit);
  if (onDone) onDone(document);
}

class KryptENVQuickFix {
  provideCodeActions(document, _range, context) {
    const actions = [];
    for (const diagnostic of context.diagnostics) {
      if (diagnostic.source !== DIAGNOSTIC_SOURCE) continue;
      const suggestedKey =
        typeof diagnostic.code === "string" ? diagnostic.code : "SECRET_KEY";

      const moveAction = new vscode.CodeAction(
        "Move secret to .env",
        vscode.CodeActionKind.QuickFix
      );
      moveAction.diagnostics = [diagnostic];
      moveAction.isPreferred = true;
      moveAction.command = {
        command: "kryptenv.moveToEnv",
        title: "Move secret to .env",
        arguments: [document.uri, diagnostic.range, suggestedKey],
      };
      actions.push(moveAction);

      const ignoreAction = new vscode.CodeAction(
        "Ignore this line (kryptenv-ignore)",
        vscode.CodeActionKind.QuickFix
      );
      ignoreAction.diagnostics = [diagnostic];
      ignoreAction.command = {
        command: "kryptenv.ignoreLine",
        title: "Ignore this line",
        arguments: [document.uri, diagnostic.range.start.line],
      };
      actions.push(ignoreAction);
    }
    return actions;
  }
}

module.exports = {
  DIAGNOSTIC_SOURCE,
  KryptENVQuickFix,
  moveToEnv,
  ignoreLine,
};