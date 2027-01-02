"use strict";

const fs = require("fs");
const path = require("path");

const EXAMPLE_ENV_FILES = new Set([
  ".env.example",
  ".env.sample",
  ".env.template",
  ".env.dist",
  ".env.defaults",
]);

const AI_IGNORE_TARGETS = [
  {
    id: ".cursorignore",
    label: "Cursor (.cursorignore)",
    type: "ignore",
    file: ".cursorignore",
    detectPaths: [".cursorignore", ".cursor", ".cursorrules"],
  },
  {
    id: ".geminiignore",
    label: "Gemini CLI (.geminiignore)",
    type: "ignore",
    file: ".geminiignore",
    detectPaths: [".geminiignore", ".gemini"],
  },
  {
    id: ".aiexclude",
    label: "Gemini Code Assist (.aiexclude)",
    type: "ignore",
    file: ".aiexclude",
    detectPaths: [".aiexclude"],
  },
  {
    id: ".aiignore",
    label: "AI Ignore (.aiignore)",
    type: "ignore",
    file: ".aiignore",
    detectPaths: [".aiignore"],
  },
  {
    id: ".clineignore",
    label: "Cline (.clineignore)",
    type: "ignore",
    file: ".clineignore",
    detectPaths: [".clineignore", ".clinerules"],
  },
  {
    id: ".codeiumignore",
    label: "Windsurf / Codeium (.codeiumignore)",
    type: "ignore",
    file: ".codeiumignore",
    detectPaths: [".codeiumignore", ".windsurfrules"],
  },
  {
    id: ".claude/settings.json",
    label: "Claude Code (.claude/settings.json)",
    type: "claude-json",
    file: path.join(".claude", "settings.json"),
    detectPaths: [".claude", "CLAUDE.md"],
  },
];

const CLAUDE_BASE_PATTERNS = new Set([
  "Read(.env)",
  "Read(./.env)",
  "Read(**/.env)",
  "Read(.env*)",
  "Read(**/.env*)",
]);

const CLAUDE_VARIANT_PATTERNS = new Set([
  "Read(.env.*)",
  "Read(./.env.*)",
  "Read(**/.env.*)",
  "Read(.env*)",
  "Read(**/.env*)",
]);

const warnedKeys = new Set();

function getVscode() {
  return require("vscode");
}

function hasEnvFiles(root) {
  const files = [];
  let hasBaseEnv = false;
  let hasVariantEnv = false;

  let entries;
  try {
    entries = fs.readdirSync(root, { withFileTypes: true });
  } catch {
    return { hasBaseEnv, hasVariantEnv, files };
  }

  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const lower = entry.name.toLowerCase();
    if (lower === ".env") {
      hasBaseEnv = true;
      files.push(entry.name);
    } else if (lower.startsWith(".env.") && !EXAMPLE_ENV_FILES.has(lower)) {
      hasVariantEnv = true;
      files.push(entry.name);
    }
  }

  return { hasBaseEnv, hasVariantEnv, files };
}

function parseIgnoreLines(content) {
  return String(content || "")
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+#.*$/, "").trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("!"));
}

function getIgnoreFlags(content) {
  const lines = parseIgnoreLines(content);
  const coversBase = lines.some((l) => /^(?:\*\*\/|\/)?\*?\.env\*?$/.test(l));
  const coversVariant = lines.some((l) =>
    /^(?:\*\*\/|\/)?\*?\.env(?:\.\*|\*)$/.test(l)
  );
  return { lines, coversBase, coversVariant };
}

function hasIgnoreCoverage(content, envState) {
  const { lines, coversBase, coversVariant } = getIgnoreFlags(content);
  const files =
    envState && Array.isArray(envState.files) && envState.files.length > 0
      ? envState.files
      : [".env"];

  for (const file of files) {
    const lower = file.toLowerCase();
    if (lower === ".env") {
      if (!coversBase) return false;
    } else {
      const explicit = lines.some(
        (l) => l === file || l === `/${file}` || l === `**/${file}`
      );
      if (!coversVariant && !explicit) return false;
    }
  }

  return true;
}

function patchIgnoreFile(filePath) {
  let content = "";
  if (fs.existsSync(filePath)) {
    content = fs.readFileSync(filePath, "utf8");
  }

  const { coversBase, coversVariant } = getIgnoreFlags(content);
  const toAdd = [];
  if (!coversBase) toAdd.push(".env");
  if (!coversVariant) toAdd.push(".env.*");

  if (toAdd.length === 0) {
    return { updated: false, added: [] };
  }

  const prefix = content.length > 0 && !content.endsWith("\n") ? "\n" : "";
  fs.writeFileSync(filePath, `${content}${prefix}${toAdd.join("\n")}\n`, "utf8");
  return { updated: true, added: toAdd };
}

function hasClaudeDenyCoverage(rawContent) {
  if (!rawContent || !rawContent.trim()) return false;
  let parsed;
  try {
    parsed = JSON.parse(rawContent);
  } catch {
    return false;
  }

  const deny = parsed && parsed.permissions && parsed.permissions.deny;
  if (!Array.isArray(deny)) return false;

  const entries = new Set(deny.map((item) => String(item).trim()));
  const coversBase = [...CLAUDE_BASE_PATTERNS].some((p) => entries.has(p));
  const coversVariant = [...CLAUDE_VARIANT_PATTERNS].some((p) => entries.has(p));
  return coversBase && coversVariant;
}

function patchClaudeSettings(filePath) {
  let data = {};
  if (fs.existsSync(filePath)) {
    const raw = fs.readFileSync(filePath, "utf8").trim();
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        return {
          updated: false,
          error: "Invalid JSON in .claude/settings.json (skipped to prevent data loss).",
        };
      }
      if (!data || typeof data !== "object" || Array.isArray(data)) {
        return {
          updated: false,
          error: ".claude/settings.json must contain a JSON object.",
        };
      }
    }
  }

  if (!data.permissions || typeof data.permissions !== "object" || Array.isArray(data.permissions)) {
    data.permissions = {};
  }
  if (!Array.isArray(data.permissions.deny)) {
    data.permissions.deny = [];
  }

  const existing = new Set(data.permissions.deny.map((item) => String(item).trim()));
  const added = [];
  if (![...CLAUDE_BASE_PATTERNS].some((p) => existing.has(p))) {
    data.permissions.deny.push("Read(.env)");
    added.push("Read(.env)");
  }
  if (![...CLAUDE_VARIANT_PATTERNS].some((p) => existing.has(p))) {
    data.permissions.deny.push("Read(.env.*)");
    added.push("Read(.env.*)");
  }

  if (added.length === 0) {
    return { updated: false, added: [] };
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  return { updated: true, added };
}

function patchTarget(root, target) {
  const fullPath = path.join(root, target.file);
  if (target.type === "claude-json") {
    return patchClaudeSettings(fullPath);
  }
  return patchIgnoreFile(fullPath);
}

function isTargetDetected(root, target) {
  return target.detectPaths.some((rel) => fs.existsSync(path.join(root, rel)));
}

function findUnprotectedTargets(root, options = {}) {
  const includeAiGuards = options.includeAiGuards !== false;
  const envState = hasEnvFiles(root);
  if (envState.files.length === 0) return [];

  const unprotected = [];

  // 1. Always check .gitignore
  const gitignorePath = path.join(root, ".gitignore");
  const gitignoreContent = fs.existsSync(gitignorePath)
    ? fs.readFileSync(gitignorePath, "utf8")
    : "";
  if (!hasIgnoreCoverage(gitignoreContent, envState)) {
    unprotected.push({
      id: ".gitignore",
      label: "Git (.gitignore)",
      type: "ignore",
      file: ".gitignore",
    });
  }

  // 2. Check only AI tools detected in this workspace
  if (includeAiGuards) {
    for (const target of AI_IGNORE_TARGETS) {
      if (!isTargetDetected(root, target)) continue;
      const fullPath = path.join(root, target.file);
      const raw = fs.existsSync(fullPath) ? fs.readFileSync(fullPath, "utf8") : "";

      const covered =
        target.type === "claude-json"
          ? hasClaudeDenyCoverage(raw)
          : hasIgnoreCoverage(raw, envState);

      if (!covered) {
        unprotected.push(target);
      }
    }
  }

  return unprotected;
}

async function checkGitignore(targetFolder) {
  const vscode = getVscode();
  const includeAiGuards = vscode.workspace
    .getConfiguration("kryptenv")
    .get("aiIgnoreGuard", true);
  const folders = targetFolder
    ? [targetFolder]
    : vscode.workspace.workspaceFolders || [];

  for (const folder of folders) {
    const root = folder.uri.fsPath;
    const unprotected = findUnprotectedTargets(root, { includeAiGuards });

    // Clear warning state for anything now protected
    const activeIds = new Set(unprotected.map((t) => t.id));
    for (const key of [...warnedKeys]) {
      if (key.startsWith(`${root}::`)) {
        const id = key.slice(root.length + 2);
        if (!activeIds.has(id)) warnedKeys.delete(key);
      }
    }

    const toWarn = unprotected.filter((t) => !warnedKeys.has(`${root}::${t.id}`));
    if (toWarn.length === 0) continue;

    for (const t of toWarn) warnedKeys.add(`${root}::${t.id}`);

    const names = toWarn.map((t) => t.id).join(", ");
    const actionLabel =
      toWarn.length === 1 ? `Add to ${toWarn[0].id}` : "Protect All";

    const choice = await vscode.window.showWarningMessage(
      `KryptENV: .env is not ignored in ${names} (${folder.name})!`,
      actionLabel
    );

    if (choice === actionLabel) {
      const errors = [];
      const updated = [];
      for (const target of toWarn) {
        const res = patchTarget(root, target);
        if (res.error) {
          errors.push(res.error);
        } else {
          warnedKeys.delete(`${root}::${target.id}`);
          if (res.updated) updated.push(target.id);
        }
      }

      if (updated.length > 0) {
        vscode.window.showInformationMessage(
          `KryptENV: Protected .env in ${updated.join(", ")}.`
        );
      }
      if (errors.length > 0) {
        vscode.window.showWarningMessage(`KryptENV: ${errors.join(" ")}`);
      }
    }
  }
}

async function protectAiIgnores() {
  const vscode = getVscode();
  const folders = vscode.workspace.workspaceFolders || [];
  if (folders.length === 0) {
    vscode.window.showWarningMessage("KryptENV: Open a workspace folder first.");
    return;
  }

  let folder = folders[0];
  if (folders.length > 1) {
    const pickedFolder = await vscode.window.showQuickPick(
      folders.map((f) => ({ label: f.name, description: f.uri.fsPath, folder: f })),
      { placeHolder: "Select workspace folder to protect" }
    );
    if (!pickedFolder) return;
    folder = pickedFolder.folder;
  }

  const root = folder.uri.fsPath;
  const picks = await vscode.window.showQuickPick(
    AI_IGNORE_TARGETS.map((t) => ({
      label: t.label,
      description: isTargetDetected(root, t) ? "detected" : "create",
      picked: isTargetDetected(root, t),
      target: t,
    })),
    {
      canPickMany: true,
      placeHolder: "Select AI tool configs to block from reading .env files",
    }
  );

  if (!picks || picks.length === 0) return;

  const updated = [];
  const alreadyCovered = [];
  const errors = [];

  for (const pick of picks) {
    const res = patchTarget(root, pick.target);
    if (res.error) {
      errors.push(res.error);
    } else if (res.updated) {
      warnedKeys.delete(`${root}::${pick.target.id}`);
      updated.push(pick.target.id);
    } else {
      alreadyCovered.push(pick.target.id);
    }
  }

  if (updated.length > 0) {
    vscode.window.showInformationMessage(
      `KryptENV: Protected .env in ${updated.join(", ")}.`
    );
  } else if (alreadyCovered.length > 0 && errors.length === 0) {
    vscode.window.showInformationMessage(
      `KryptENV: .env already protected in ${alreadyCovered.join(", ")}.`
    );
  }
  if (errors.length > 0) {
    vscode.window.showWarningMessage(`KryptENV: ${errors.join(" ")}`);
  }
}

module.exports = {
  AI_IGNORE_TARGETS,
  hasEnvFiles,
  hasIgnoreCoverage,
  patchIgnoreFile,
  hasClaudeDenyCoverage,
  patchClaudeSettings,
  findUnprotectedTargets,
  checkGitignore,
  protectAiIgnores,
};