"use strict";

const fs = require("fs");
const path = require("path");
const vscode = require("vscode");
const { createStatusBar, updateStatusBar } = require("./src/statusBar");
const { scanText } = require("./src/scanner");
const { checkGitignore, protectAIignores } = require("./src/gitignoreCheck");
const { installPreCommitHook } = require("./src/hook");
const { createPrivacyMode } = require("./src/privacyMode");
const {
  DIAGNOSTIC_SOURCE,
  KryptENVQuickFix,
  moveToEnv,
  ignoreLine,
} = require("./src/quickFix");

const MAX_SCAN_BYTES = 1024 * 1024;
const DEBOUNCE_MS = 300;
const DEFAULT_IGNORE_PATHS = ["node_modules", ".git", "dist", "build"];

let diagnosticCollection;
let statusBarItem;
let lastInvalidPatternsKey = "";
const debounceTimers = new Map();

function getConfig() {
  return vscode.workspace.getConfiguration("kryptenv");
}

function getScannerOptions() {
  const config = getConfig();
  return {
    entropyThreshold: config.get("entropyThreshold", 3.8),
    customPatterns: vscode.workspace.isTrusted
      ? config.get("customPatterns", [])
      : [],
  };
}

function getHookConfig() {
  return {
    ...getScannerOptions(),
    ignorePaths: getConfig().get("ignorePaths", DEFAULT_IGNORE_PATHS),
  };
}

function isEnvFile(filePath) {
  const base = path.basename(filePath);
  return base === ".env" || base.startsWith(".env.");
}

function buildExcludeGlob(ignorePaths) {
  const list =
    Array.isArray(ignorePaths) && ignorePaths.length > 0
      ? ignorePaths
      : DEFAULT_IGNORE_PATHS;
  const parts = [];
  for (const raw of list) {
    const clean = String(raw).trim().replace(/^\/+|\/+$/g, "");
    if (!clean) continue;
    if (clean.includes("*") || clean.includes("?")) parts.push(clean);
    else parts.push(`**/${clean}`, `**/${clean}/**`);
  }
  if (parts.length === 0) return undefined;
  return parts.length === 1 ? parts[0] : `{${parts.join(",")}}`;
}

function refreshStatusBar() {
  if (!diagnosticCollection || !statusBarItem) return;
  let errors = 0;
  let warnings = 0;

  diagnosticCollection.forEach((_uri, list) => {
    for (const d of list) {
      if (d.severity === vscode.DiagnosticSeverity.Error) errors++;
      else if (d.severity === vscode.DiagnosticSeverity.Warning) warnings++;
    }
  });

  updateStatusBar(statusBarItem, errors, warnings);
}

function findingToDiagnostic(finding) {
  const range = new vscode.Range(
    finding.line,
    finding.column,
    finding.endLine,
    finding.endColumn
  );
  const severity =
    finding.severity === "warning"
      ? vscode.DiagnosticSeverity.Warning
      : vscode.DiagnosticSeverity.Error;
  const diagnostic = new vscode.Diagnostic(
    range,
    `Potential secret detected (${finding.label}). Suggested key: ${finding.defaultKey}`,
    severity
  );
  diagnostic.source = DIAGNOSTIC_SOURCE;
  diagnostic.code = finding.defaultKey;
  return diagnostic;
}

function warnInvalidPatterns(invalidPatterns) {
  if (!invalidPatterns || invalidPatterns.length === 0) {
    lastInvalidPatternsKey = "";
    return;
  }
  const key = invalidPatterns.join("|");
  if (key === lastInvalidPatternsKey) return;
  lastInvalidPatternsKey = key;
  vscode.window.showWarningMessage(
    `KryptENV: Ignored invalid regex in kryptenv.customPatterns: ${invalidPatterns.join(", ")}`
  );
}

function scanDocument(document) {
  if (!document || document.uri.scheme !== "file") return;
  if (isEnvFile(document.uri.fsPath)) {
    diagnosticCollection.delete(document.uri);
    refreshStatusBar();
    return;
  }
  const { findings, invalidPatterns } = scanText(
    document.getText(),
    getScannerOptions()
  );
  warnInvalidPatterns(invalidPatterns);
  diagnosticCollection.set(document.uri, findings.map(findingToDiagnostic));
  refreshStatusBar();
}

function scheduleDocumentScan(document) {
  if (!document || document.uri.scheme !== "file") return;
  const key = document.uri.toString();
  if (debounceTimers.has(key)) clearTimeout(debounceTimers.get(key));
  debounceTimers.set(
    key,
    setTimeout(() => {
      debounceTimers.delete(key);
      scanDocument(document);
    }, DEBOUNCE_MS)
  );
}

async function scanWorkspace() {
  const excludeGlob = buildExcludeGlob(
    getConfig().get("ignorePaths", DEFAULT_IGNORE_PATHS)
  );
  const options = getScannerOptions();

  await vscode.window.withProgress(
    {
      location: vscode.ProgressLocation.Notification,
      title: "KryptENV: Scanning workspace...",
      cancellable: true,
    },
    async (progress, token) => {
      const files = await vscode.workspace.findFiles(
        "**/*",
        excludeGlob,
        undefined,
        token
      );
      if (token.isCancellationRequested) return;

      diagnosticCollection.clear();
      const total = files.length || 1;
      for (let i = 0; i < files.length; i++) {
        if (token.isCancellationRequested) break;
        const uri = files[i];
        progress.report({
          increment: 100 / total,
          message: `${i + 1}/${files.length}`,
        });
        if (isEnvFile(uri.fsPath)) continue;

        let stat;
        try {
          stat = fs.statSync(uri.fsPath);
        } catch {
          continue;
        }
        if (!stat.isFile() || stat.size > MAX_SCAN_BYTES) continue;

        let buf;
        try {
          buf = fs.readFileSync(uri.fsPath);
        } catch {
          continue;
        }
        if (buf.subarray(0, 512).includes(0)) continue;

        const { findings, invalidPatterns } = scanText(
          buf.toString("utf8"),
          options
        );
        warnInvalidPatterns(invalidPatterns);
        if (findings.length > 0) {
          diagnosticCollection.set(uri, findings.map(findingToDiagnostic));
        }
      }
      refreshStatusBar();
    }
  );
}

function activate(context) {
  diagnosticCollection = vscode.languages.createDiagnosticCollection(DIAGNOSTIC_SOURCE);
  statusBarItem = createStatusBar("kryptenv.scanWorkspace");
  const privacyMode = createPrivacyMode(context);

  context.subscriptions.push(
    diagnosticCollection,
    statusBarItem,
    {
      dispose: () => {
        for (const timer of debounceTimers.values()) clearTimeout(timer);
        debounceTimers.clear();
      },
    },
    vscode.languages.registerCodeActionsProvider(
      { scheme: "file" },
      new KryptENVQuickFix(),
      { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }
    ),
    vscode.commands.registerCommand("kryptenv.scanFile", () => {
      if (vscode.window.activeTextEditor) {
        scanDocument(vscode.window.activeTextEditor.document);
      }
    }),
    vscode.commands.registerCommand("kryptenv.scanWorkspace", scanWorkspace),
    vscode.commands.registerCommand("kryptenv.installHook", () =>
      installPreCommitHook(context, getHookConfig)
    ),
    vscode.commands.registerCommand("kryptenv.moveToEnv", (uri, range, key) =>
      moveToEnv(uri, range, key, async (doc, folder) => {
        await checkGitignore(folder);
        scanDocument(doc);
      })
    ),
    vscode.commands.registerCommand("kryptenv.ignoreLine", (uri, line) =>
      ignoreLine(uri, line, scanDocument)
    ),
    vscode.commands.registerCommand("kryptenv.togglePrivacyMode", () => {
      privacyMode.toggle();
    }),
    vscode.commands.registerCommand("kryptenv.protectAiIgnores", () => {
      protectAiIgnores();
    }),
    vscode.workspace.onDidOpenTextDocument(scanDocument),
    vscode.workspace.onDidChangeTextDocument((event) => {
      scheduleDocumentScan(event.document);
    }),
    vscode.workspace.onDidSaveTextDocument((document) => {
      if (getConfig().get("scanOnSave", true)) {
        scanDocument(document);
        const folder = vscode.workspace.getWorkspaceFolder(document.uri);
        if (folder) checkGitignore(folder);
      }
    }),
    vscode.workspace.onDidCloseTextDocument((document) => {
      const key = document.uri.toString();
      if (debounceTimers.has(key)) {
        clearTimeout(debounceTimers.get(key));
        debounceTimers.delete(key);
      }
      diagnosticCollection.delete(document.uri);
      refreshStatusBar();
    }),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("kryptenv")) {
        lastInvalidPatternsKey = "";
        vscode.workspace.textDocuments.forEach(scanDocument);
      }
    }),
    vscode.workspace.onDidGrantWorkspaceTrust(() => {
      lastInvalidPatternsKey = "";
      vscode.workspace.textDocuments.forEach(scanDocument);
    })
  );

  vscode.workspace.textDocuments.forEach(scanDocument);
  checkGitignore();
}

function deactivate() {
  for (const timer of debounceTimers.values()) clearTimeout(timer);
  debounceTimers.clear();
}

module.exports = { activate, deactivate, scanDocument };